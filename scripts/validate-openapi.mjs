import SwaggerParser from '@apidevtools/swagger-parser';
import { resolve } from 'node:path';

const specificationPath = resolve(process.cwd(), 'docs/api/openapi.yaml');

try {
  await SwaggerParser.validate(specificationPath);
  console.log(`OpenAPI contract is valid: ${specificationPath}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'OpenAPI contract validation failed');
  process.exitCode = 1;
}
