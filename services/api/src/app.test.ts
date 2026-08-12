import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildApp, getAuthenticatedUser, getAuthorizationContext } from './app.js';
import { AuthenticationUnavailableError, InvalidAccessTokenError } from './auth/errors.js';
import type { AuthenticationService } from './auth/authentication-service.js';
import { createAuthorizationAudit } from './authorization/authorization-audit.js';
import { ResourceNotVisibleError } from './authorization/errors.js';
import { createAuthorizationService } from './authorization/authorization-service.js';
import { AgeRestrictedError, type EligibilityService } from './eligibility/eligibility-service.js';
import { LocationNotSupportedError } from './location/errors.js';
import type { LocationService } from './location/location-service.js';
import type {
  SafeAuthorizationLogRecord,
  SafeLogger,
  SafeRequestLogRecord,
} from './observability/safe-logger.js';
import type { ProfileService } from './profile/profile-service.js';
import type { PlayerProfile } from './profile/types.js';

const apps: ReturnType<typeof buildApp>[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map(async (app) => app.close()));
});

describe('API operational baseline', () => {
  it('returns a privacy-safe liveness response', async () => {
    const app = createApp();
    const response = await app.inject({ method: 'GET', url: '/health/live' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    expect(response.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('returns ready only when the database check succeeds', async () => {
    const checkReadiness = vi.fn().mockResolvedValue(undefined);
    const app = createApp({ checkReadiness });
    const response = await app.inject({ method: 'GET', url: '/health/ready' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ checks: { database: 'available' }, status: 'ok' });
    expect(checkReadiness).toHaveBeenCalledOnce();
  });

  it('returns a privacy-safe unavailable response when the database check fails', async () => {
    const checkReadiness = vi.fn().mockRejectedValue(new Error('postgresql://user:secret@host/db'));
    const app = createApp({ checkReadiness });
    const response = await app.inject({ method: 'GET', url: '/health/ready' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      checks: { database: 'unavailable' },
      status: 'unavailable',
    });
    expect(response.body).not.toContain('secret');
  });

  it('accepts a safe client correlation ID and returns it', async () => {
    const app = createApp();
    const response = await app.inject({
      headers: { 'x-correlation-id': 'client-request_123' },
      method: 'GET',
      url: '/health/live',
    });

    expect(response.headers['x-correlation-id']).toBe('client-request_123');
  });

  it('replaces an unsafe client correlation ID', async () => {
    const app = createApp();
    const response = await app.inject({
      headers: { 'x-correlation-id': 'x'.repeat(101) },
      method: 'GET',
      url: '/health/live',
    });

    expect(response.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(response.headers['x-correlation-id']).not.toBe('x'.repeat(101));
  });

  it('returns safe Problem Details for an unexpected error', async () => {
    const logger = createMemoryLogger();
    const app = createApp({ logger });
    app.get('/test/unexpected-error', async () => {
      throw new Error('provider token secret-token-value');
    });

    const response = await app.inject({
      headers: { 'x-correlation-id': 'corr_error' },
      method: 'GET',
      url: '/test/unexpected-error',
    });

    expect(response.statusCode).toBe(500);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.headers['x-correlation-id']).toBe('corr_error');
    expect(response.json()).toEqual({
      code: 'INTERNAL_SERVER_ERROR',
      correlationId: 'corr_error',
      message: 'The request could not be completed. Please try again.',
      status: 500,
      title: 'Internal Server Error',
      type: 'about:blank',
    });
    expect(response.body).not.toContain('secret-token-value');
    expect(JSON.stringify(logger.records)).not.toContain('secret-token-value');
  });

  it('logs request metadata without sensitive request data', async () => {
    const logger = createMemoryLogger();
    const app = createApp({ logger });
    app.post('/test/redaction', async (_request, reply) => reply.code(204).send());

    const sensitiveValues = [
      'Bearer access-token-value',
      '+64 21 555 0101',
      'https://wa.me/64215550101',
      '-36.848461,174.763336',
      'raw-provider-payload-value',
    ];

    const response = await app.inject({
      headers: {
        authorization: sensitiveValues[0],
        'x-correlation-id': 'corr_redaction',
      },
      method: 'POST',
      payload: {
        coordinates: sensitiveValues[3],
        phoneNumber: sensitiveValues[1],
        providerPayload: sensitiveValues[4],
        whatsappUrl: sensitiveValues[2],
      },
      url: '/test/redaction?latitude=-36.848461&longitude=174.763336',
    });

    expect(response.statusCode).toBe(204);

    const completed = logger.records.find(
      (record): record is SafeRequestLogRecord => record.event === 'request.completed',
    );
    expect(completed).toMatchObject({
      correlationId: 'corr_redaction',
      environment: 'test',
      route: '/test/redaction',
      status: 204,
    });
    expect(completed?.latencyMs).toBeGreaterThanOrEqual(0);

    const serializedLogs = JSON.stringify(logger.records);
    for (const value of sensitiveValues) {
      expect(serializedLogs).not.toContain(value);
    }
  });

  it('rejects missing and malformed bearer credentials on every API route', async () => {
    const authentication = createAuthentication();
    const app = createApp({ authentication });

    const missing = await app.inject({ method: 'GET', url: '/api/v1/me' });
    const malformed = await app.inject({
      headers: { authorization: 'Basic credentials' },
      method: 'GET',
      url: '/api/v1/hit-requests',
    });

    expect(missing.statusCode).toBe(401);
    expect(missing.headers['www-authenticate']).toBe('Bearer');
    expect(missing.json()).toMatchObject({
      code: 'AUTHENTICATION_REQUIRED',
      correlationId: expect.any(String),
      status: 401,
    });
    expect(malformed.statusCode).toBe(401);
    expect(authentication.authenticate).not.toHaveBeenCalled();
  });

  it('resolves GET /me from the authenticated subject and ignores client ownership IDs', async () => {
    const authentication = createAuthentication();
    const app = createApp({ authentication });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'GET',
      url: '/api/v1/me?userId=usr_attacker_supplied',
    });

    expect(response.statusCode).toBe(200);
    expect(authentication.authenticate).toHaveBeenCalledWith('valid-access-token');
    expect(response.json()).toEqual({
      createdAt: '2026-08-11T00:00:00.000Z',
      eligibilityStatus: 'REQUIRED',
      id: 'usr_0123456789abcdef0123456789abcdef',
    });
  });

  it('records an eligible self-attestation for the authenticated user', async () => {
    const eligibility = createEligibility();
    const app = createApp({ eligibility });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'idempotency-key': 'eligibility-attempt-001',
      },
      method: 'POST',
      payload: { adultConfirmed: true, method: 'SELF_ATTESTATION' },
      url: '/api/v1/me/eligibility',
    });

    expect(response.statusCode).toBe(200);
    expect(eligibility.recordDecision).toHaveBeenCalledWith(
      'usr_0123456789abcdef0123456789abcdef',
      { adultConfirmed: true, method: 'SELF_ATTESTATION' },
    );
    expect(response.json()).toEqual({
      method: 'SELF_ATTESTATION',
      recordedAt: '2026-08-11T01:00:00.000Z',
      status: 'ELIGIBLE',
    });
  });

  it('loads the authenticated eligible user profile with privacy-safe empty later sections', async () => {
    const profiles = createProfiles();
    const app = createApp({ authentication: createAuthentication('ELIGIBLE'), profiles });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'x-correlation-id': 'corr_profile_read',
      },
      method: 'GET',
      url: '/api/v1/me/profile?userId=usr_attacker_supplied',
    });

    expect(response.statusCode).toBe(200);
    expect(profiles.getOwnProfile).toHaveBeenCalledWith({
      action: 'PROFILE_READ',
      actorUserId: 'usr_0123456789abcdef0123456789abcdef',
      correlationId: 'corr_profile_read',
      resourceType: 'PROFILE',
    });
    expect(response.json()).toEqual({
      areaLabel: null,
      availabilityWindows: [],
      displayName: 'Alex',
      id: 'prf_0123456789abcdef0123456789abcdef',
      location: null,
      preferredCourtIds: [],
      preferredCourts: [],
      skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
      updatedAt: '2026-08-12T01:00:00.000Z',
      utr: 4.2,
    });
    expect(response.body).not.toMatch(/userId|externalSubject|contact|latitude|longitude/i);
  });

  it('returns a privacy-safe not-found response before the first profile save', async () => {
    const profiles = createProfiles();
    profiles.getOwnProfile.mockRejectedValue(new ResourceNotVisibleError());
    const app = createApp({ authentication: createAuthentication('ELIGIBLE'), profiles });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'GET',
      url: '/api/v1/me/profile',
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'RESOURCE_NOT_FOUND', status: 404 });
    expect(response.body).not.toMatch(/profile|user/i);
  });

  it.each([
    ['REQUIRED', 'ELIGIBILITY_REQUIRED'],
    ['RESTRICTED', 'AGE_RESTRICTED'],
  ] as const)('blocks a %s user from profile reads and writes', async (status, code) => {
    const profiles = createProfiles();
    const app = createApp({ authentication: createAuthentication(status), profiles });
    const headers = { authorization: 'Bearer valid-access-token' };
    const read = await app.inject({ headers, method: 'GET', url: '/api/v1/me/profile' });
    const write = await app.inject({
      headers,
      method: 'PUT',
      payload: {
        displayName: 'Alex',
        skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
      },
      url: '/api/v1/me/profile',
    });

    expect(read.statusCode).toBe(403);
    expect(write.statusCode).toBe(403);
    expect(read.json()).toMatchObject({ code });
    expect(write.json()).toMatchObject({ code });
    expect(profiles.getOwnProfile).not.toHaveBeenCalled();
    expect(profiles.replaceOwnProfile).not.toHaveBeenCalled();
  });

  it('creates or replaces only the authenticated user core profile', async () => {
    const profiles = createProfiles();
    const app = createApp({ authentication: createAuthentication('ELIGIBLE'), profiles });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'x-correlation-id': 'corr_profile_update',
      },
      method: 'PUT',
      payload: {
        displayName: '  Casey  ',
        skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
        utr: null,
      },
      url: '/api/v1/me/profile?userId=usr_attacker_supplied',
    });

    expect(response.statusCode).toBe(200);
    expect(profiles.replaceOwnProfile).toHaveBeenCalledWith(
      {
        action: 'PROFILE_UPDATE',
        actorUserId: 'usr_0123456789abcdef0123456789abcdef',
        correlationId: 'corr_profile_update',
        resourceType: 'PROFILE',
      },
      {
        displayName: 'Casey',
        skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
        utr: null,
      },
    );
  });

  it.each([
    [
      { displayName: '', skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' } },
      'displayName',
    ],
    [{ displayName: 'Alex', skill: { scale: 'SELF_REPORTED_V1', value: 'EXPERT' } }, 'skill.value'],
    [
      {
        displayName: 'Alex',
        skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
        utr: 16.501,
      },
      'utr',
    ],
  ])(
    'returns field errors without partially updating an invalid profile',
    async (payload, field) => {
      const profiles = createProfiles();
      const app = createApp({ authentication: createAuthentication('ELIGIBLE'), profiles });
      const response = await app.inject({
        headers: { authorization: 'Bearer valid-access-token' },
        method: 'PUT',
        payload,
        url: '/api/v1/me/profile',
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({
        code: 'VALIDATION_FAILED',
        fieldErrors: expect.arrayContaining([expect.objectContaining({ field })]),
      });
      expect(profiles.replaceOwnProfile).not.toHaveBeenCalled();
    },
  );

  it('rejects contact and location fields without echoing their private values', async () => {
    const profiles = createProfiles();
    const app = createApp({ authentication: createAuthentication('ELIGIBLE'), profiles });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'PUT',
      payload: {
        contactNumber: '+64 21 555 0101',
        displayName: 'Alex',
        exactLocation: '-36.848461,174.763336',
        skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
      },
      url: '/api/v1/me/profile',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      fieldErrors: expect.arrayContaining([
        expect.objectContaining({ field: 'contactNumber' }),
        expect.objectContaining({ field: 'exactLocation' }),
      ]),
    });
    expect(response.body).not.toMatch(/\+64 21 555 0101|-36\.848461/);
    expect(profiles.replaceOwnProfile).not.toHaveBeenCalled();
  });

  it('searches only the curated area catalogue with validated pagination', async () => {
    const locations = createLocations();
    const app = createApp({
      authentication: createAuthentication('ELIGIBLE'),
      locations,
    });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'GET',
      url: '/api/v1/locations/areas?query=park&limit=5',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      items: [{ id: 'area_albert-park', label: 'Albert Park' }],
      nextCursor: null,
    });
    expect(locations.searchAreas).toHaveBeenCalledWith({
      afterId: null,
      limit: 5,
      query: 'park',
    });
  });

  it('resolves transient coordinates to an approved area without echoing or logging them', async () => {
    const logger = createMemoryLogger();
    const locations = createLocations();
    const app = createApp({
      authentication: createAuthentication('ELIGIBLE'),
      locations,
      logger,
    });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'x-correlation-id': 'corr_location_resolve',
      },
      method: 'POST',
      payload: { latitude: -37.845076, longitude: 144.960792 },
      url: '/api/v1/locations/resolve',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: 'area_albert-park', label: 'Albert Park' });
    expect(locations.resolveArea).toHaveBeenCalledWith({
      latitude: -37.845076,
      longitude: 144.960792,
    });
    expect(response.body).not.toMatch(/-37\.845076|144\.960792|latitude|longitude/);
    expect(JSON.stringify(logger.records)).not.toMatch(/-37\.845076|144\.960792/);
  });

  it('returns a recoverable unsupported-area response for manual fallback', async () => {
    const locations = createLocations();
    locations.resolveArea.mockRejectedValue(new LocationNotSupportedError());
    const app = createApp({
      authentication: createAuthentication('ELIGIBLE'),
      locations,
    });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'POST',
      payload: { latitude: -38.1499, longitude: 144.3617 },
      url: '/api/v1/locations/resolve',
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code: 'LOCATION_NOT_SUPPORTED', status: 422 });
    expect(response.body).not.toMatch(/-38\.1499|144\.3617/);
  });

  it('saves only the authenticated profile area and an approved radius', async () => {
    const locations = createLocations();
    const app = createApp({
      authentication: createAuthentication('ELIGIBLE'),
      locations,
    });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'PUT',
      payload: { areaId: 'area_hawthorn', radiusKm: 15 },
      url: '/api/v1/me/profile/location?userId=usr_attacker_supplied',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      areaId: 'area_hawthorn',
      areaLabel: 'Hawthorn',
      radiusKm: 15,
    });
    expect(locations.replaceOwnPreference).toHaveBeenCalledWith(
      {
        action: 'PROFILE_UPDATE',
        actorUserId: 'usr_0123456789abcdef0123456789abcdef',
        correlationId: expect.any(String),
        resourceType: 'PROFILE',
      },
      { areaId: 'area_hawthorn', radiusKm: 15 },
    );
  });

  it('rejects an invalid radius before location persistence', async () => {
    const locations = createLocations();
    const app = createApp({
      authentication: createAuthentication('ELIGIBLE'),
      locations,
    });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'PUT',
      payload: { areaId: 'area_hawthorn', radiusKm: 20 },
      url: '/api/v1/me/profile/location',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fieldErrors: [expect.objectContaining({ field: 'radiusKm' })],
    });
    expect(locations.replaceOwnPreference).not.toHaveBeenCalled();
  });

  it('rejects incomplete eligibility without recording a decision', async () => {
    const eligibility = createEligibility();
    const app = createApp({ eligibility });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'idempotency-key': 'eligibility-attempt-002',
      },
      method: 'POST',
      payload: { method: 'SELF_ATTESTATION' },
      url: '/api/v1/me/eligibility',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fieldErrors: [
        {
          code: 'REQUIRED',
          field: 'adultConfirmed',
        },
      ],
    });
    expect(eligibility.recordDecision).not.toHaveBeenCalled();
  });

  it('requires an idempotency key for eligibility submissions', async () => {
    const eligibility = createEligibility();
    const app = createApp({ eligibility });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'POST',
      payload: { adultConfirmed: true, method: 'SELF_ATTESTATION' },
      url: '/api/v1/me/eligibility',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fieldErrors: [{ field: 'Idempotency-Key' }],
    });
    expect(eligibility.recordDecision).not.toHaveBeenCalled();
  });

  it('rejects extra eligibility evidence instead of accepting sensitive data', async () => {
    const eligibility = createEligibility();
    const app = createApp({ eligibility });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'idempotency-key': 'eligibility-attempt-003',
      },
      method: 'POST',
      payload: {
        adultConfirmed: true,
        dateOfBirth: '2000-01-01',
        method: 'SELF_ATTESTATION',
      },
      url: '/api/v1/me/eligibility',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body).not.toContain('2000-01-01');
    expect(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fieldErrors: [{ field: 'dateOfBirth' }],
    });
    expect(eligibility.recordDecision).not.toHaveBeenCalled();
  });

  it('blocks an under-18 submission with the policy error', async () => {
    const app = createApp({
      eligibility: {
        recordDecision: vi.fn().mockRejectedValue(new AgeRestrictedError()),
      },
    });
    const response = await app.inject({
      headers: {
        authorization: 'Bearer valid-access-token',
        'idempotency-key': 'eligibility-attempt-004',
      },
      method: 'POST',
      payload: { adultConfirmed: false, method: 'SELF_ATTESTATION' },
      url: '/api/v1/me/eligibility',
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ code: 'AGE_RESTRICTED', status: 403 });
  });

  it('blocks matching routes until eligibility is confirmed', async () => {
    const app = createApp();
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'GET',
      url: '/api/v1/hit-requests',
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({
      code: 'ELIGIBILITY_REQUIRED',
      status: 403,
    });
  });

  it('keeps a restricted user out of matching routes', async () => {
    const app = createApp({ authentication: createAuthentication('RESTRICTED') });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'GET',
      url: '/api/v1/hit-requests',
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ code: 'AGE_RESTRICTED', status: 403 });
  });

  it('allows eligible users through to normal route authorization and resolution', async () => {
    const app = createApp({ authentication: createAuthentication('ELIGIBLE') });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'GET',
      url: '/api/v1/future-matching-route',
    });

    expect(response.statusCode).toBe(404);
  });

  it('returns the same privacy-safe 404 for a missing or foreign resource', async () => {
    const logger = createMemoryLogger();
    const authorization = createAuthorizationService(
      createAuthorizationAudit({ environment: 'test', logger }),
    );
    const app = createApp({ authentication: createAuthentication('ELIGIBLE'), logger });
    app.get<{ Params: { resourceId: string } }>(
      '/api/v1/test-owned/:resourceId',
      async (request) => {
        return authorization.authorizeOwnedResource(
          getAuthorizationContext(request, 'REQUEST_EDIT', 'HIT_REQUEST'),
          request.params.resourceId,
          async (resourceId) =>
            resourceId === 'hr_missing'
              ? null
              : {
                  ownerUserId: 'usr_fedcba9876543210fedcba9876543210',
                  resource: { id: resourceId },
                },
        );
      },
    );

    const headers = { authorization: 'Bearer valid-access-token' };
    const missing = await app.inject({
      headers,
      method: 'GET',
      url: '/api/v1/test-owned/hr_missing',
    });
    const foreign = await app.inject({
      headers,
      method: 'GET',
      url: '/api/v1/test-owned/hr_foreign',
    });

    expect(missing.statusCode).toBe(404);
    expect(foreign.statusCode).toBe(404);
    expect(missing.json()).toMatchObject({ code: 'RESOURCE_NOT_FOUND', status: 404 });
    expect(foreign.json()).toMatchObject({ code: 'RESOURCE_NOT_FOUND', status: 404 });
    expect(missing.body).toBe(
      foreign.body.replace(foreign.json().correlationId, missing.json().correlationId),
    );
    expect(missing.body).not.toContain('hr_missing');
    expect(foreign.body).not.toContain('hr_foreign');

    const denials = logger.records.filter(
      (record): record is SafeAuthorizationLogRecord => record.event === 'authorization.denied',
    );
    expect(denials).toHaveLength(2);
    expect(denials.map((record) => record.reason)).toEqual(['RESOURCE_MISSING', 'NOT_OWNER']);
    expect(JSON.stringify(denials)).not.toMatch(/hr_missing|hr_foreign|ownerUserId/);
  });

  it('returns a safe 403 for an authenticated but forbidden action', async () => {
    const logger = createMemoryLogger();
    const authorization = createAuthorizationService(
      createAuthorizationAudit({ environment: 'test', logger }),
    );
    const app = createApp({ authentication: createAuthentication('ELIGIBLE'), logger });
    app.post('/api/v1/test-self-interest', async (request) => {
      const actor = getAuthenticatedUser(request);
      authorization.authorizeDifferentUser(
        getAuthorizationContext(request, 'INTEREST_CREATE', 'HIT_REQUEST'),
        actor.id,
      );
      return { status: 'unexpected' };
    });

    const response = await app.inject({
      headers: { authorization: 'Bearer valid-access-token' },
      method: 'POST',
      url: '/api/v1/test-self-interest',
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(response.body).not.toContain('usr_0123456789abcdef0123456789abcdef');
  });

  it('returns a safe 401 for invalid or expired tokens', async () => {
    const app = createApp({
      authentication: {
        authenticate: vi.fn().mockRejectedValue(new InvalidAccessTokenError()),
      },
    });
    const response = await app.inject({
      headers: { authorization: 'Bearer expired-token-value' },
      method: 'GET',
      url: '/api/v1/me',
    });

    expect(response.statusCode).toBe(401);
    expect(response.body).not.toContain('expired-token-value');
    expect(response.json()).toMatchObject({
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Sign in to continue.',
    });
  });

  it('fails closed with a safe 503 when authentication is unavailable', async () => {
    const app = createApp({
      authentication: {
        authenticate: vi.fn().mockRejectedValue(new AuthenticationUnavailableError()),
      },
    });
    const response = await app.inject({
      headers: { authorization: 'Bearer valid-looking-token' },
      method: 'GET',
      url: '/api/v1/me',
    });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      code: 'AUTHENTICATION_UNAVAILABLE',
      status: 503,
    });
  });

  it('protects future API routes by default before route resolution', async () => {
    const app = createApp();
    const response = await app.inject({ method: 'GET', url: '/api/v1/safety/reports' });

    expect(response.statusCode).toBe(401);
  });
});

function createApp(
  overrides: Partial<Parameters<typeof buildApp>[0]> = {},
): ReturnType<typeof buildApp> {
  const app = buildApp({
    authentication: createAuthentication(),
    checkReadiness: async () => undefined,
    eligibility: createEligibility(),
    environment: 'test',
    logger: createMemoryLogger(),
    locations: createLocations(),
    profiles: createProfiles(),
    ...overrides,
  });
  apps.push(app);
  return app;
}

function createLocations(): LocationService & {
  getOwnPreference: ReturnType<typeof vi.fn>;
  replaceOwnPreference: ReturnType<typeof vi.fn>;
  resolveArea: ReturnType<typeof vi.fn>;
  searchAreas: ReturnType<typeof vi.fn>;
} {
  return {
    getOwnPreference: vi.fn().mockResolvedValue(null),
    replaceOwnPreference: vi.fn().mockResolvedValue({
      areaId: 'area_hawthorn',
      areaLabel: 'Hawthorn',
      radiusKm: 15,
    }),
    resolveArea: vi.fn().mockResolvedValue({
      id: 'area_albert-park',
      label: 'Albert Park',
    }),
    searchAreas: vi.fn().mockResolvedValue({
      items: [{ id: 'area_albert-park', label: 'Albert Park' }],
      nextCursor: null,
    }),
  };
}

function createAuthentication(
  eligibilityStatus: 'ELIGIBLE' | 'REQUIRED' | 'RESTRICTED' = 'REQUIRED',
): AuthenticationService & {
  authenticate: ReturnType<typeof vi.fn>;
} {
  return {
    authenticate: vi.fn().mockResolvedValue({
      createdAt: new Date('2026-08-11T00:00:00.000Z'),
      eligibilityStatus,
      id: 'usr_0123456789abcdef0123456789abcdef',
    }),
  };
}

function createEligibility(): EligibilityService & {
  recordDecision: ReturnType<typeof vi.fn>;
} {
  return {
    recordDecision: vi.fn().mockResolvedValue({
      method: 'SELF_ATTESTATION',
      recordedAt: new Date('2026-08-11T01:00:00.000Z'),
      status: 'ELIGIBLE',
    }),
  };
}

function createProfiles(): ProfileService & {
  getOwnProfile: ReturnType<typeof vi.fn>;
  replaceOwnProfile: ReturnType<typeof vi.fn>;
} {
  const profile = createPlayerProfile();

  return {
    getOwnProfile: vi.fn().mockResolvedValue(profile),
    replaceOwnProfile: vi
      .fn()
      .mockImplementation(
        async (
          _context: Parameters<ProfileService['replaceOwnProfile']>[0],
          input: Parameters<ProfileService['replaceOwnProfile']>[1],
        ) => ({ ...profile, ...input }),
      ),
  };
}

function createPlayerProfile(): PlayerProfile {
  return {
    createdAt: new Date('2026-08-12T00:00:00.000Z'),
    displayName: 'Alex',
    id: 'prf_0123456789abcdef0123456789abcdef',
    skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
    updatedAt: new Date('2026-08-12T01:00:00.000Z'),
    userId: 'usr_0123456789abcdef0123456789abcdef',
    utr: 4.2,
  };
}

function createMemoryLogger(): SafeLogger & {
  records: Array<SafeAuthorizationLogRecord | SafeRequestLogRecord>;
} {
  const records: Array<SafeAuthorizationLogRecord | SafeRequestLogRecord> = [];

  return {
    error: (record) => records.push(record),
    info: (record) => records.push(record),
    records,
  };
}
