import "reflect-metadata";
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  Module,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AuthController, MockSms } from "./auth";
import { CartController } from "./cart";
import { OrdersController } from "./orders";
import { MockSettlement } from "./payments";
import { MenuController } from "./menu";
import { Database } from "./database";

@Catch()
class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse();
    if (error instanceof HttpException) {
      const body = error.getResponse();
      return res.status(error.getStatus()).json(
        typeof body === "object" && "code" in body
          ? body
          : {
              code: error.getStatus() === 400 ? "INVALID_INPUT" : "HTTP_ERROR",
            },
      );
    }
    Logger.error(error instanceof Error ? error.name : "Service error");
    res.status(503).json({ code: "SERVICE_UNAVAILABLE" });
  }
}
@Module({
  controllers: [AuthController, MenuController, CartController, OrdersController],
  providers: [Database, MockSms, MockSettlement],
})
class AppModule {}

async function bootstrap() {
  if (process.env.NODE_ENV === "production")
    throw new Error(
      "Development SMS mock requires a non-production environment",
    );
  const origin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3001";
  const app = await NestFactory.create(AppModule);
  app.use(
    ["/auth","/cart","/purchases","/orders"],
    (req: { headers: { origin?: string } }, res: any, next: () => void) => {
      res.setHeader("Cache-Control", "no-store");
      if (req.headers.origin && req.headers.origin !== origin)
        return res.status(403).json({ code: "ORIGIN_FORBIDDEN" });
      next();
    },
  );
  app.enableCors({
    origin,
    credentials: true,
    exposedHeaders: ["Retry-After"],
  });
  app.useGlobalFilters(new ApiErrors());
  app.enableShutdownHooks();
  await app.listen(
    Number(process.env.PORT ?? 3000),
    process.env.LISTEN_HOST ?? "127.0.0.1",
  );
}
bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
