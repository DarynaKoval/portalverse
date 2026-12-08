import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { BasicAuthGuard, AdminGuard } from "./auth.guard";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [AuthService, BasicAuthGuard, AdminGuard],
  exports: [AuthService, BasicAuthGuard, AdminGuard],
})
export class AuthModule { }
