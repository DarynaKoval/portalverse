import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from "@nestjs/common";
import { RickAndMortyService } from "./rick-and-morty.service";

type Resource = "character" | "episode" | "location";
const RESOURCES = new Set<Resource>(["character", "episode", "location"]);

@Controller("rick-and-morty")
export class RickAndMortyController {
  constructor(private readonly service: RickAndMortyService) { }

  @Get(":resource")
  public async getPage(
    @Param("resource") resourceParam: string,
    @Query() query: Record<string, string>,
  ) {
    const resource = this.validateResource(resourceParam);
    return this.service.getPage(resource, query);
  }

  // Several records in one request, e.g. /rick-and-morty/character/by-ids/1,2,3
  // (declared before ":resource/:id" so "by-ids" is not parsed as an id)
  @Get(":resource/by-ids/:ids")
  public async getMany(
    @Param("resource") resourceParam: string,
    @Param("ids") idsParam: string,
  ) {
    const resource = this.validateResource(resourceParam);
    if (!/^\d+(,\d+){0,49}$/.test(idsParam))
      throw new BadRequestException("ids must be 1-50 numbers separated by commas");
    return await this.service.getMany(resource, idsParam.split(",").map(Number));
  }

  @Get(":resource/:id")
  public async getOne(
    @Param("resource") resourceParam: string,
    @Param("id", ParseIntPipe) id: number,
  ) {
    const resource = this.validateResource(resourceParam);
    return await this.service.getOne(resource, id);
  }

  private validateResource(value: string): Resource {
    if (!RESOURCES.has(value as Resource))
      throw new BadRequestException("Unsupported Rick and Morty resource");
    return value as Resource;
  }
}
