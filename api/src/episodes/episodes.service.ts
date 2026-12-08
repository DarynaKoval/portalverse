import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export const COMMENTS_PER_PAGE = 5;

const authorSelect = { select: { id: true, name: true, avatar: true } } as const;

type Author = { id: number; name: string; avatar: Uint8Array | null };

function publicAuthor(user: Author) {
  return { id: user.id, name: user.name, hasAvatar: user.avatar !== null };
}

@Injectable()
export class EpisodesService {
  constructor(private readonly prismaService: PrismaService) { }

  // Comments come in pages: the client sends ?page=N and gets the next portion.
  public async getComments(episodeId: number, page: number) {
    const total = await this.prismaService.episodeComment.count({ where: { episodeId } });
    const items = await this.prismaService.episodeComment.findMany({
      where: { episodeId },
      orderBy: { id: "desc" },
      skip: (page - 1) * COMMENTS_PER_PAGE,
      take: COMMENTS_PER_PAGE,
      select: { id: true, text: true, createdAt: true, user: authorSelect },
    });

    return {
      items: items.map((item) => ({ ...item, user: publicAuthor(item.user) })),
      page,
      pages: Math.max(1, Math.ceil(total / COMMENTS_PER_PAGE)),
      total,
    };
  }

  public async addComment(episodeId: number, userId: number, text: string) {
    const comment = await this.prismaService.episodeComment.create({
      data: { episodeId, userId, text: text.trim() },
      select: { id: true, text: true, createdAt: true, user: authorSelect },
    });
    return { ...comment, user: publicAuthor(comment.user) };
  }

  // Authors delete their own comments; administrators can delete any comment.
  public async removeComment(id: number, user: { id: number; isAdmin: boolean }) {
    const comment = await this.prismaService.episodeComment.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!comment) throw new NotFoundException("Comment not found");
    if (comment.userId !== user.id && !user.isAdmin)
      throw new ForbiddenException("You can delete only your own comments");

    await this.prismaService.episodeComment.delete({ where: { id } });
    return { message: "Comment deleted" };
  }

  // Average rating for several episodes at once: { "1": { average, count }, ... }
  public async getRatings(episodeIds: number[]) {
    const groups = await this.prismaService.episodeRating.groupBy({
      by: ["episodeId"],
      where: { episodeId: { in: episodeIds } },
      _avg: { value: true },
      _count: { value: true },
    });

    const result: Record<number, { average: number; count: number }> = {};
    for (const group of groups) {
      result[group.episodeId] = {
        average: Math.round((group._avg.value ?? 0) * 10) / 10,
        count: group._count.value,
      };
    }
    return result;
  }

  public async getMyRating(episodeId: number, userId: number) {
    const rating = await this.prismaService.episodeRating.findUnique({
      where: { userId_episodeId: { userId, episodeId } },
      select: { value: true },
    });
    return { value: rating?.value ?? null };
  }

  public async rate(episodeId: number, userId: number, value: number) {
    await this.prismaService.episodeRating.upsert({
      where: { userId_episodeId: { userId, episodeId } },
      create: { userId, episodeId, value },
      update: { value },
    });
    const summary = await this.getRatings([episodeId]);
    return { value, ...(summary[episodeId] ?? { average: value, count: 1 }) };
  }
}
