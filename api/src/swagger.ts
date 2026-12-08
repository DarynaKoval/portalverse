import type { INestApplication } from "@nestjs/common";
import { Logger } from "@nestjs/common";

// API documentation (Swagger UI) at http://localhost:3000/api-docs
// Needs the package: npm install @nestjs/swagger
// If it is not installed yet, the API still starts, just without the docs page.
export async function setupSwagger(app: INestApplication) {
  const logger = new Logger("Swagger");
  const packageName = "@nestjs/swagger";

  let swagger: any;
  try {
    swagger = await import(packageName);
  } catch {
    logger.warn("Run `npm install @nestjs/swagger` to enable /api-docs");
    return;
  }

  const config = new swagger.DocumentBuilder()
    .setTitle("Portalverse API")
    .setDescription(
      "REST API of the Portalverse fan site: authentication, profiles, fan art, " +
        "episode comments and ratings, administration and a cached proxy to the Rick and Morty API.",
    )
    .setVersion("1.0")
    .addBasicAuth()
    .build();

  const document = swagger.SwaggerModule.createDocument(app, config);
  swagger.SwaggerModule.setup("api-docs", app, document);
  logger.log("API docs: http://localhost:3000/api-docs");
}
