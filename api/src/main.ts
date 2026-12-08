import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { setupSwagger } from "./swagger";
import { NestNodeApplication, NodeAdapter } from "@nestjs/platform-node";

async function bootstrap() {
  const app = await NestFactory.create<NestNodeApplication>(
    AppModule,
    new NodeAdapter(),
    { cors: true },
  );

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  await setupSwagger(app);

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
