import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ProfileService {
  constructor(private readonly prismaService: PrismaService) { }

  public async getProfile(userId: number) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        isAdmin: true,
        avatar: true,
        fanArts: { select: { id: true, name: true }, orderBy: { id: "desc" } },
      },
    });

    if (!user) throw new NotFoundException("User not found");

    const { avatar, ...rest } = user;
    return { ...rest, hasAvatar: avatar !== null };
  }

  public async rename(userId: number, name: string) {
    const newName = name.trim();
    const taken = await this.prismaService.user.findUnique({
      where: { name: newName },
      select: { id: true },
    });

    if (taken && taken.id !== userId)
      throw new ConflictException("This name is already taken");

    return await this.prismaService.user.update({
      where: { id: userId },
      data: { name: newName },
      select: { id: true, name: true, isAdmin: true },
    });
  }

  public async setAvatar(userId: number, avatar: Buffer) {
    await this.prismaService.user.update({
      where: { id: userId },
      data: { avatar: new Uint8Array(avatar) },
    });
    return { message: "Avatar updated" };
  }

  public async removeAvatar(userId: number) {
    await this.prismaService.user.update({
      where: { id: userId },
      data: { avatar: null },
    });
    return { message: "Avatar removed" };
  }

  public async findAvatar(userId: number) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { avatar: true },
    });

    if (!user?.avatar) throw new NotFoundException("Avatar not found");
    return user.avatar;
  }
}
