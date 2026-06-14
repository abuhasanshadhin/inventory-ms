import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { join } from "path";
import * as express from "express";
import { IoAdapter } from "@nestjs/platform-socket.io";

class CustomIoAdapter extends IoAdapter {
  createIOServer(port: number, options?: any) {
    const server = super.createIOServer(port, {
      ...options,
      cors: {
        origin: ["http://localhost:3000", "http://localhost:3001"],
        credentials: true,
      },
    });
    return server;
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useWebSocketAdapter(new CustomIoAdapter(app));

  const port = process.env.PORT || 3001;

  if (process.env.NODE_ENV !== "production") {
    const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
    app.enableCors({
      origin: [corsOrigin, "http://localhost:3000", "http://localhost:3001"],
      methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
      credentials: true,
    });
  }

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  if (process.env.NODE_ENV === "production") {
    const publicPath = join(__dirname, "..", "..", "public");
    app.use(express.static(publicPath, { redirect: false }));
    app.use((req: any, res: any, next: any) => {
      if (req.url.startsWith("/api")) return next();
      res.sendFile(join(publicPath, "index.html"));
    });
  }

  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap();
