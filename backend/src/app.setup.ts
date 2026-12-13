import { INestApplication, ValidationPipe } from '@nestjs/common';

// Settings shared by the real server (main.ts) and the e2e tests,
// so the tests run the app exactly like production.
export function setupApp(app: INestApplication) {
  app.enableCors(); // the frontend runs on another address
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );
}
