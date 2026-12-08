import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ConfigModule } from "@nestjs/config";
import { FanArtModule } from "./fan-art/fan-art.module";
import { RickAndMortyModule } from "./rick-and-morty/rick-and-morty.module";
import { AdminModule } from "./admin/admin.module";
import { ProfileModule } from "./profile/profile.module";
import { EpisodesModule } from "./episodes/episodes.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    FanArtModule,
    RickAndMortyModule,
    AdminModule,
    ProfileModule,
    EpisodesModule,
    UsersModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
    }),
  ],
})
export class AppModule { }