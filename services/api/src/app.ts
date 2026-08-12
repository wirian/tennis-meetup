import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';

import type { AuthenticationService } from './auth/authentication-service.js';
import { AuthenticationUnavailableError, InvalidAccessTokenError } from './auth/errors.js';
import type { ApplicationUser } from './auth/user-repository.js';
import type {
  AuthorizationAction,
  AuthorizationContext,
  AuthorizationResourceType,
} from './authorization/authorization-service.js';
import { ForbiddenActionError, ResourceNotVisibleError } from './authorization/errors.js';
import type { RuntimeEnvironment } from './config/server-config.js';
import {
  AgeRestrictedError,
  EligibilityAlreadyRecordedError,
  type EligibilityService,
} from './eligibility/eligibility-service.js';
import { LocationNotSupportedError } from './location/errors.js';
import {
  readAreaSearchInput,
  readLocationPreferenceInput,
  readLocationResolutionInput,
} from './location/location-input.js';
import type { LocationService } from './location/location-service.js';
import { CORRELATION_ID_HEADER, resolveCorrelationId } from './observability/correlation-id.js';
import {
  createJsonLogger,
  type SafeLogger,
  type SafeRequestLogRecord,
} from './observability/safe-logger.js';
import { readPlayerProfileInput } from './profile/profile-input.js';
import { toOwnPlayerProfileView } from './profile/profile-projection.js';
import type { ProfileService } from './profile/profile-service.js';
import { RequestValidationError, type FieldError } from './validation/request-validation.js';

export interface AppOptions {
  authentication: AuthenticationService;
  checkReadiness: () => Promise<void>;
  eligibility: EligibilityService;
  environment: RuntimeEnvironment;
  logger?: SafeLogger;
  locations: LocationService;
  profiles: ProfileService;
}

interface ProblemDetails {
  code: string;
  correlationId: string;
  fieldErrors?: FieldError[];
  message: string;
  status: number;
  title: string;
  type: string;
}

const requestStartTimes = new WeakMap<FastifyRequest, bigint>();
const authenticatedUsers = new WeakMap<FastifyRequest, ApplicationUser>();

export function buildApp(options: AppOptions): FastifyInstance {
  const logger = options.logger ?? createJsonLogger('info');
  const app = Fastify({
    disableRequestLogging: true,
    genReqId: (request) => resolveCorrelationId(request.headers['x-correlation-id']),
    logger: false,
  });

  app.addHook('onRequest', async (request, reply) => {
    requestStartTimes.set(request, process.hrtime.bigint());
    reply.header(CORRELATION_ID_HEADER, request.id);
  });

  app.addHook('onResponse', async (request, reply) => {
    writeLogSafely(logger, 'info', {
      correlationId: request.id,
      environment: options.environment,
      event: 'request.completed',
      latencyMs: readLatencyMs(request),
      route: readRoute(request),
      status: reply.statusCode,
    });
    authenticatedUsers.delete(request);
    requestStartTimes.delete(request);
  });

  app.addHook('preHandler', async (request, reply) => {
    if (!isProtectedApiRequest(request)) {
      return;
    }

    try {
      const accessToken = readBearerToken(request.headers.authorization);
      const user = await options.authentication.authenticate(accessToken);
      authenticatedUsers.set(request, user);

      if (requiresEligibility(request) && user.eligibilityStatus !== 'ELIGIBLE') {
        const restricted = user.eligibilityStatus === 'RESTRICTED';
        sendProblem(reply, {
          code: restricted ? 'AGE_RESTRICTED' : 'ELIGIBILITY_REQUIRED',
          correlationId: request.id,
          message: restricted
            ? 'Tennis Meetup MVP is only available to people aged 18 or older.'
            : 'Confirm that you are 18 or older to continue.',
          status: 403,
          title: 'Forbidden',
          type: 'about:blank',
        });
        return reply;
      }
    } catch (error) {
      if (error instanceof AuthenticationUnavailableError) {
        sendProblem(reply, {
          code: 'AUTHENTICATION_UNAVAILABLE',
          correlationId: request.id,
          message: 'Account access is temporarily unavailable. Please try again.',
          status: 503,
          title: 'Service Unavailable',
          type: 'about:blank',
        });
        return reply;
      }

      if (!(error instanceof InvalidAccessTokenError)) {
        throw error;
      }

      reply.header('WWW-Authenticate', 'Bearer');
      sendProblem(reply, {
        code: 'AUTHENTICATION_REQUIRED',
        correlationId: request.id,
        message: 'Sign in to continue.',
        status: 401,
        title: 'Unauthorized',
        type: 'about:blank',
      });
      return reply;
    }
  });

  app.get('/health/live', async () => ({ status: 'ok' }));

  app.get('/health/ready', async (_request, reply) => {
    try {
      await options.checkReadiness();
      return { checks: { database: 'available' }, status: 'ok' };
    } catch {
      reply.code(503);
      return { checks: { database: 'unavailable' }, status: 'unavailable' };
    }
  });

  app.get('/api/v1/me', async (request) => {
    const user = getAuthenticatedUser(request);

    return {
      createdAt: user.createdAt.toISOString(),
      eligibilityStatus: user.eligibilityStatus,
      id: user.id,
    };
  });

  app.post<{ Body: unknown }>('/api/v1/me/eligibility', async (request) => {
    const user = getAuthenticatedUser(request);

    readIdempotencyKey(request.headers['idempotency-key']);
    const submission = readEligibilitySubmission(request.body);
    const decision = await options.eligibility.recordDecision(user.id, submission);

    return {
      method: decision.method,
      recordedAt: decision.recordedAt.toISOString(),
      status: decision.status,
    };
  });

  app.get('/api/v1/me/profile', async (request) => {
    const profile = await options.profiles.getOwnProfile(
      getAuthorizationContext(request, 'PROFILE_READ', 'PROFILE'),
    );
    const location = await options.locations.getOwnPreference(
      getAuthorizationContext(request, 'PROFILE_READ', 'PROFILE'),
    );

    return toOwnPlayerProfileView(profile, location);
  });

  app.put<{ Body: unknown }>('/api/v1/me/profile', async (request) => {
    const input = readPlayerProfileInput(request.body);
    const profile = await options.profiles.replaceOwnProfile(
      getAuthorizationContext(request, 'PROFILE_UPDATE', 'PROFILE'),
      input,
    );

    return toOwnPlayerProfileView(profile);
  });

  app.put<{ Body: unknown }>('/api/v1/me/profile/location', async (request) => {
    const input = readLocationPreferenceInput(request.body);
    return options.locations.replaceOwnPreference(
      getAuthorizationContext(request, 'PROFILE_UPDATE', 'PROFILE'),
      input,
    );
  });

  app.get('/api/v1/locations/areas', async (request) => {
    return options.locations.searchAreas(readAreaSearchInput(request.query));
  });

  app.post<{ Body: unknown }>('/api/v1/locations/resolve', async (request) => {
    return options.locations.resolveArea(readLocationResolutionInput(request.body));
  });

  app.setErrorHandler((error, request, reply) => {
    const knownProblem = toKnownProblem(error, request.id);

    if (knownProblem) {
      sendProblem(reply, knownProblem);
      return;
    }

    const status = 500;

    writeLogSafely(logger, 'error', {
      correlationId: request.id,
      environment: options.environment,
      event: 'request.unexpected_error',
      latencyMs: readLatencyMs(request),
      route: readRoute(request),
      status,
    });

    const problem: ProblemDetails = {
      code: 'INTERNAL_SERVER_ERROR',
      correlationId: request.id,
      message: 'The request could not be completed. Please try again.',
      status,
      title: 'Internal Server Error',
      type: 'about:blank',
    };

    sendProblem(reply, problem);
  });

  return app;
}

function isProtectedApiRequest(request: FastifyRequest): boolean {
  const path = request.raw.url?.split('?', 1)[0] ?? '';
  return path === '/api/v1' || path.startsWith('/api/v1/');
}

export function getAuthenticatedUser(request: FastifyRequest): ApplicationUser {
  const user = authenticatedUsers.get(request);

  if (!user) {
    throw new InvalidAccessTokenError();
  }

  return user;
}

export function getAuthorizationContext(
  request: FastifyRequest,
  action: AuthorizationAction,
  resourceType: AuthorizationResourceType,
): AuthorizationContext {
  return {
    action,
    actorUserId: getAuthenticatedUser(request).id,
    correlationId: request.id,
    resourceType,
  };
}

function requiresEligibility(request: FastifyRequest): boolean {
  const path = request.raw.url?.split('?', 1)[0] ?? '';
  return path.startsWith('/api/v1/') && path !== '/api/v1/me' && path !== '/api/v1/me/eligibility';
}

function readBearerToken(value: string | undefined): string {
  if (!value) {
    throw new InvalidAccessTokenError();
  }

  const match = /^Bearer ([^\s]+)$/.exec(value);

  if (!match?.[1]) {
    throw new InvalidAccessTokenError();
  }

  return match[1];
}

function sendProblem(reply: FastifyReply, problem: ProblemDetails): void {
  void reply.code(problem.status).type('application/problem+json').send(problem);
}

function readIdempotencyKey(value: string | string[] | undefined): string {
  if (typeof value !== 'string' || value.length < 8 || value.length > 200) {
    throw new RequestValidationError([
      {
        code: 'INVALID_LENGTH',
        field: 'Idempotency-Key',
        message: 'Provide an Idempotency-Key between 8 and 200 characters.',
      },
    ]);
  }

  return value;
}

function readEligibilitySubmission(body: unknown): {
  adultConfirmed: boolean;
  method: 'SELF_ATTESTATION';
} {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new RequestValidationError([
      { code: 'INVALID_TYPE', field: 'body', message: 'Provide an eligibility response.' },
    ]);
  }

  const values = body as Record<string, unknown>;
  const fieldErrors: FieldError[] = [];

  if (typeof values.adultConfirmed !== 'boolean') {
    fieldErrors.push({
      code: 'REQUIRED',
      field: 'adultConfirmed',
      message: 'Choose whether you confirm that you are 18 or older.',
    });
  }

  if (values.method !== 'SELF_ATTESTATION') {
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'method',
      message: 'Eligibility must use self-attestation.',
    });
  }

  for (const field of Object.keys(values)) {
    if (field !== 'adultConfirmed' && field !== 'method') {
      fieldErrors.push({
        code: 'UNRECOGNIZED_FIELD',
        field,
        message: 'Remove this field and submit only the eligibility response.',
      });
    }
  }

  if (fieldErrors.length > 0) {
    throw new RequestValidationError(fieldErrors);
  }

  return {
    adultConfirmed: values.adultConfirmed as boolean,
    method: 'SELF_ATTESTATION',
  };
}

function toKnownProblem(error: Error, correlationId: string): ProblemDetails | null {
  if (error instanceof RequestValidationError) {
    return {
      code: 'VALIDATION_FAILED',
      correlationId,
      fieldErrors: error.fieldErrors,
      message: 'Check the highlighted fields and try again.',
      status: 400,
      title: 'Bad Request',
      type: 'about:blank',
    };
  }

  if (error instanceof AgeRestrictedError) {
    return {
      code: 'AGE_RESTRICTED',
      correlationId,
      message: 'Tennis Meetup MVP is only available to people aged 18 or older.',
      status: 403,
      title: 'Forbidden',
      type: 'about:blank',
    };
  }

  if (error instanceof EligibilityAlreadyRecordedError) {
    return {
      code: 'ELIGIBILITY_ALREADY_RECORDED',
      correlationId,
      message: 'A different eligibility response has already been recorded.',
      status: 409,
      title: 'Conflict',
      type: 'about:blank',
    };
  }

  if (error instanceof ForbiddenActionError) {
    return {
      code: 'FORBIDDEN',
      correlationId,
      message: 'You do not have permission to perform this action.',
      status: 403,
      title: 'Forbidden',
      type: 'about:blank',
    };
  }

  if (error instanceof ResourceNotVisibleError) {
    return {
      code: 'RESOURCE_NOT_FOUND',
      correlationId,
      message: 'The requested resource was not found.',
      status: 404,
      title: 'Not Found',
      type: 'about:blank',
    };
  }

  if (error instanceof LocationNotSupportedError) {
    return {
      code: 'LOCATION_NOT_SUPPORTED',
      correlationId,
      message: 'Choose a Melbourne pilot area manually to continue.',
      status: 422,
      title: 'Unprocessable Content',
      type: 'about:blank',
    };
  }

  if ('statusCode' in error && error.statusCode === 400) {
    return {
      code: 'INVALID_REQUEST',
      correlationId,
      message: 'The request body is not valid JSON.',
      status: 400,
      title: 'Bad Request',
      type: 'about:blank',
    };
  }

  return null;
}

function readLatencyMs(request: FastifyRequest): number {
  const start = requestStartTimes.get(request);

  if (start === undefined) {
    return 0;
  }

  return Number(process.hrtime.bigint() - start) / 1_000_000;
}

function readRoute(request: FastifyRequest): string {
  return request.routeOptions.url ?? 'unmatched';
}

function writeLogSafely(
  logger: SafeLogger,
  level: 'error' | 'info',
  record: SafeRequestLogRecord,
): void {
  try {
    logger[level](record);
  } catch {
    // Logging must never alter the API response path.
  }
}
