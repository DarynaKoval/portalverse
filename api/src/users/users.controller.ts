import { Controller, Get, NotFoundException, Param, ParseIntPipe } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

// Public profile of any user: name, avatar, fan art, episode comments and ratings.
@Controller("users")
export class UsersController {
  constructor(private readonly prismaService: PrismaService) { }

  @Get(":id")
  public async getUser(@Param("id", ParseIntPipe) id: number) {
    const user = await this.prismaService.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        isAdmin: true,
        avatar: true,
        fanArts: { select: { id: true, name: true }, orderBy: { id: "desc" } },
        comments: {
          select: { id: true, episodeId: true, text: true, createdAt: true },
          orderBy: { id: "desc" },
          take: 20,
        },
        ratings: {
          select: { episodeId: true, value: true },
          orderBy: { episodeId: "asc" },
        },
      },
    });

    if (!user) throw new NotFoundException("User not found");

    const { avatar, ...rest } = user;
    return { ...rest, hasAvatar: avatar !== null };
  }
}
