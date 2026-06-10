import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { join } from "path";
import * as express from "express";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const port = process.env.PORT || 3001;

  // Only enable CORS in development (separate servers). In production, frontend is served from same origin.
  if (process.env.NODE_ENV !== "production") {
    const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
    app.enableCors({
      origin: corsOrigin,
      methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
      credentials: true,
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Serve static files only in production (in dev, frontend runs on port 3000)
  if (process.env.NODE_ENV === "production") {
    const publicPath = join(__dirname, "..", "..", "public");
    app.use(express.static(publicPath, { redirect: false }));

    // SPA fallback: serve index.html for all non-API routes that don't match a static file
    app.use((req: any, res: any, next: any) => {
      if (req.url.startsWith("/api")) {
        return next();
      }
      res.sendFile(join(publicPath, "index.html"));
    });
  }

  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap();
