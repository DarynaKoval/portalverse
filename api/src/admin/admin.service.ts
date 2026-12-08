import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(private readonly prismaService: PrismaService) { }

  public async findUsers() {
    return await this.prismaService.user.findMany({
      select: {
        id: true,
        name: true,
        isAdmin: true,
        _count: { select: { fanArts: true } },
      },
      orderBy: { id: "asc" },
    });
  }

  public async findFanArts() {
    return await this.prismaService.fanArt.findMany({
      select: {
        id: true,
        name: true,
        userId: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { id: "desc" },
    });
  }

  public async removeUser(id: number, currentAdminId: number) {
    const user = await this.prismaService.user.findUnique({
      where: { id },
      select: { id: true, name: true, isAdmin: true },
    });

    if (!user) throw new NotFoundException("User not found");
    if (id === currentAdminId || user.isAdmin) {
      throw new NotFoundException("You cannot delete an administrator account");
    }

    await this.prismaService.$transaction([
      this.prismaService.fanArt.deleteMany({ where: { userId: id } }),
      this.prismaService.user.delete({ where: { id } }),
    ]);

    return { message: "User and their fan art deleted" };
  }

  public async removeFanArt(id: number) {
    const result = await this.prismaService.fanArt.deleteMany({
      where: { id },
    });

    if (!result.count) throw new NotFoundException("Fan art not found");

    return { message: "Fan art deleted" };
  }
}
