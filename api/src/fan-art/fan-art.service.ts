import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FanArtService {
  constructor(private readonly prismaService: PrismaService) { }

  public async create(userId: number, name: string, art: Buffer) {
    return await this.prismaService.fanArt.create({
      data: {
        name,
        art: new Uint8Array(art),
        userId,
      },
      select: {
        id: true,
        name: true,
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  public async findAll() {
    return await this.prismaService.fanArt.findMany({
      select: {
        id: true,
        name: true,
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  public async findImage(id: number) {
    const fanArt = await this.prismaService.fanArt.findUnique({
      where: { id },
      select: { art: true },
    });

    if (!fanArt) {
      throw new NotFoundException("Fan art not found");
    }

    return fanArt.art;
  }

  public async remove(id: number, userId: number) {
    const result = await this.prismaService.fanArt.deleteMany({
      where: {
        id,
        userId,
      },
    });

    if (!result.count) {
      throw new NotFoundException("Fan art not found");
    }

    return { message: "Fan art deleted" };
  }
}
