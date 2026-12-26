import { defineConfig } from '@playwright/test';

const database = process.env.TAGNAV_TEST_JDBC_URL;
if (!database) throw new Error('Set TAGNAV_TEST_JDBC_URL to a disposable PostgreSQL database.');
const schema = 'tagnav_e2e_' + Date.now();
const backend = 'http://127.0.0.1:18088';
const baseURL = 'http://127.0.0.1:3108';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { baseURL, locale: 'en-US', browserName: 'chromium' },
  webServer: [
    {
      command: 'java -jar ../back/target/backend-0.0.1-SNAPSHOT.jar',
      url: backend + '/actuator/health',
      env: {
        APP_CORS_ALLOWED_ORIGINS: baseURL,
        SERVER_ADDRESS: '127.0.0.1', SERVER_PORT: '18088',
        SPRING_CONFIG_NAME: 'application-example',
        SPRING_DATASOURCE_URL: database,
        SPRING_DATASOURCE_USERNAME: 'postgres',
        SPRING_DATASOURCE_PASSWORD: process.env.TAGNAV_TEST_DB_PASSWORD ?? '',
        SPRING_FLYWAY_SCHEMAS: schema,
        SPRING_DATASOURCE_HIKARI_SCHEMA: schema,
        SPRING_DATA_REDIS_HOST: '127.0.0.1', SPRING_DATA_REDIS_PORT: '1',
      },
      timeout: 90000,
    },
    {
      command: 'node e2e/serve.mjs',
      url: baseURL,
      env: { HOSTNAME: '127.0.0.1', PORT: '3108', BACKEND_URL: backend },
    },
  ],
});
