import { Module } from "@nestjs/common";
import { FanArtController } from "./fan-art.controller";
import { FanArtService } from "./fan-art.service";
import { PrismaModule } from "../prisma/prisma.module";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [FanArtController],
  providers: [FanArtService],
})
export class FanArtModule { }
