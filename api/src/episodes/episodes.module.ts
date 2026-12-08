import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { AuthModule } from "../auth/auth.module";
import { EpisodesController } from "./episodes.controller";
import { EpisodesService } from "./episodes.service";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [EpisodesController],
  providers: [EpisodesService],
})
export class EpisodesModule { }
