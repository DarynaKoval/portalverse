import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";

import { IncomingMessage, ServerResponse } from "node:http";

import { BasicAuthGuard } from "../auth/auth.guard";
import { FanArtService } from "./fan-art.service";
import { parseFanArt } from "./utils/parse-fan-art";
import { getImageMimeType } from "./utils/get-mime-type";

@Controller("fanarts")
export class FanArtController {
  constructor(private readonly fanArtService: FanArtService) { }

  @Post()
  @UseGuards(BasicAuthGuard)
  public async create(
    @Req()
    request: IncomingMessage & {
      user: { id: number };
    },
  ) {
    const { name, art } = await parseFanArt(request);

    return this.fanArtService.create(request.user.id, name, art);
  }

  @Get()
  public findAll() {
    return this.fanArtService.findAll();
  }

  @Get(":id/image")
  public async findImage(
    @Param("id", ParseIntPipe) id: number,
    @Res() response: ServerResponse,
  ) {
    const art = await this.fanArtService.findImage(id);

    response.setHeader("Content-Type", getImageMimeType(Buffer.from(art)));
    response.setHeader("Cache-Control", "public, max-age=3600");
    response.end(art);
  }

  @Delete(":id")
  @UseGuards(BasicAuthGuard)
  public remove(
    @Param("id", ParseIntPipe) id: number,
    @Req()
    request: IncomingMessage & {
      user: { id: number };
    },
  ) {
    return this.fanArtService.remove(id, request.user.id);
  }
}
