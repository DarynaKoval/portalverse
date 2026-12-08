import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { BasicAuthGuard } from "../auth/auth.guard";
import { CreateCommentDto, RateEpisodeDto } from "./entity";
import { EpisodesService } from "./episodes.service";

type AuthRequest = { user: { id: number; name: string; isAdmin: boolean } };

@Controller("episodes")
export class EpisodesController {
  constructor(private readonly episodesService: EpisodesService) { }

  // GET /episodes/ratings?ids=1,2,3 -> average stars for a list of episodes
  @Get("ratings")
  public getRatings(@Query("ids") ids = "") {
    if (!/^\d+(,\d+){0,49}$/.test(ids))
      throw new BadRequestException("ids must be 1-50 numbers separated by commas");
    return this.episodesService.getRatings(ids.split(",").map(Number));
  }

  // GET /episodes/5/comments?page=2 -> second portion of comments
  @Get(":id/comments")
  public getComments(
    @Param("id", ParseIntPipe) id: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.episodesService.getComments(id, Math.max(1, page));
  }

  @Post(":id/comments")
  @UseGuards(BasicAuthGuard)
  public addComment(
    @Param("id", ParseIntPipe) id: number,
    @Body() data: CreateCommentDto,
    @Req() request: AuthRequest,
  ) {
    return this.episodesService.addComment(id, request.user.id, data.text);
  }

  @Delete("comments/:commentId")
  @UseGuards(BasicAuthGuard)
  public removeComment(
    @Param("commentId", ParseIntPipe) commentId: number,
    @Req() request: AuthRequest,
  ) {
    return this.episodesService.removeComment(commentId, request.user);
  }

  @Get(":id/rating/me")
  @UseGuards(BasicAuthGuard)
  public getMyRating(@Param("id", ParseIntPipe) id: number, @Req() request: AuthRequest) {
    return this.episodesService.getMyRating(id, request.user.id);
  }

  @Put(":id/rating")
  @UseGuards(BasicAuthGuard)
  public rate(
    @Param("id", ParseIntPipe) id: number,
    @Body() data: RateEpisodeDto,
    @Req() request: AuthRequest,
  ) {
    return this.episodesService.rate(id, request.user.id, data.value);
  }
}
