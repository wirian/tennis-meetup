import 'dotenv/config';

import { buildApp } from './app.js';
import { createAuthenticationService } from './auth/authentication-service.js';
import { loadAuthConfig } from './auth/config.js';
import { createSupabaseJwtVerifier } from './auth/jwt-verifier.js';
import { PostgresUserRepository } from './auth/user-repository.js';
import { createAuthorizationAudit } from './authorization/authorization-audit.js';
import { createAuthorizationService } from './authorization/authorization-service.js';
import { loadServerConfig } from './config/server-config.js';
import { loadDatabaseConfig } from './database/config.js';
import { createDatabasePool } from './database/pool.js';
import { readPostgisVersion } from './database/postgis.js';
import { PostgresEligibilityRepository } from './eligibility/eligibility-repository.js';
import { createEligibilityService } from './eligibility/eligibility-service.js';
import { PostgresLocationRepository } from './location/location-repository.js';
import { createLocationService } from './location/location-service.js';
import { createJsonLogger } from './observability/safe-logger.js';
import { PostgresProfileRepository } from './profile/profile-repository.js';
import { createProfileService } from './profile/profile-service.js';

async function main(): Promise<void> {
  const serverConfig = loadServerConfig();
  const databaseConfig = loadDatabaseConfig();
  const authConfig = loadAuthConfig();
  const pool = createDatabasePool(databaseConfig);
  const logger = createJsonLogger(serverConfig.logLevel);
  const authentication = createAuthenticationService({
    users: new PostgresUserRepository(pool),
    verifier: createSupabaseJwtVerifier(authConfig),
  });
  const authorization = createAuthorizationService(
    createAuthorizationAudit({ environment: serverConfig.environment, logger }),
  );
  const eligibility = createEligibilityService(new PostgresEligibilityRepository(pool));
  const profileRepository = new PostgresProfileRepository(pool);
  const profiles = createProfileService(profileRepository, authorization);
  const locations = createLocationService(
    new PostgresLocationRepository(pool),
    profileRepository,
    authorization,
  );
  const app = buildApp({
    authentication,
    checkReadiness: async () => {
      await readPostgisVersion(pool);
    },
    eligibility,
    environment: serverConfig.environment,
    logger,
    locations,
    profiles,
  });

  let stopping = false;
  const shutdown = async (): Promise<void> => {
    if (stopping) {
      return;
    }

    stopping = true;
    await app.close();
    await pool.end();
  };

  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());

  try {
    await app.listen({ host: serverConfig.host, port: serverConfig.port });
  } catch {
    process.stderr.write('API failed to start.\n');
    await shutdown();
    process.exitCode = 1;
  }
}

await main();
