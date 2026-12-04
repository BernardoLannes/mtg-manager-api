import { env } from './config/env';
import { buildApp } from './config/app';

async function bootstrap(): Promise<void> {
  const app = buildApp();

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    console.log(`\n🚀 MTG Manager API is running on http://localhost:${env.PORT}`);
    console.log(
      `📚 Swagger OpenAPI documentation available at http://localhost:${env.PORT}/api/docs\n`,
    );
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

bootstrap();
