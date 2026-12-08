import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Put,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { IncomingMessage, ServerResponse } from "node:http";
import { BasicAuthGuard } from "../auth/auth.guard";
import { getImageMimeType } from "../fan-art/utils/get-mime-type";
import { ProfileService } from "./profile.service";
import { UpdateNameDto } from "./entity";
import { parseAvatar } from "./parse-avatar";

type AuthRequest = IncomingMessage & { user: { id: number } };

// The password is taken from the Basic header of the current request,
// so after renaming we can give the client a new token with the new name.
function passwordFromHeader(request: IncomingMessage): string {
  const header = String(request.headers.authorization ?? "");
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  return decoded.slice(decoded.indexOf(":") + 1);
}

@Controller()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) { }

  @Get("profile")
  @UseGuards(BasicAuthGuard)
  public getProfile(@Req() request: AuthRequest) {
    return this.profileService.getProfile(request.user.id);
  }

  @Patch("profile/name")
  @UseGuards(BasicAuthGuard)
  public async rename(@Req() request: AuthRequest, @Body() data: UpdateNameDto) {
    const user = await this.profileService.rename(request.user.id, data.name);
    const token = Buffer.from(
      `${user.name}:${passwordFromHeader(request)}`,
    ).toString("base64");

    return { message: "Name updated", token, user };
  }

  @Put("profile/avatar")
  @UseGuards(BasicAuthGuard)
  public async setAvatar(@Req() request: AuthRequest) {
    const avatar = await parseAvatar(request);
    getImageMimeType(avatar); // rejects anything that is not PNG, JPEG or WebP
    return this.profileService.setAvatar(request.user.id, avatar);
  }

  @Delete("profile/avatar")
  @UseGuards(BasicAuthGuard)
  public removeAvatar(@Req() request: AuthRequest) {
    return this.profileService.removeAvatar(request.user.id);
  }

  @Get("users/:id/avatar")
  public async getAvatar(
    @Param("id", ParseIntPipe) id: number,
    @Res() response: ServerResponse,
  ) {
    const avatar = Buffer.from(await this.profileService.findAvatar(id));
    response.setHeader("Content-Type", getImageMimeType(avatar));
    response.setHeader("Cache-Control", "no-cache");
    response.end(avatar);
  }
}
