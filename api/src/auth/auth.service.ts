import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { PrismaService } from "../prisma/prisma.service";
import { LoginReqDto, RegisterReqDto } from "./entity";

const scrypt = promisify(scryptCallback);

@Injectable()
export class AuthService {
  constructor(private readonly prismaService: PrismaService) { }

  public async register(data: RegisterReqDto) {
    if (data.password !== data.repeatPassword) {
      throw new HttpException("Passwords don't match", HttpStatus.BAD_REQUEST);
    }

    if (data.password.length < 8) {
      throw new HttpException(
        "Password must contain at least 8 characters",
        HttpStatus.BAD_REQUEST,
      );
    }

    const possibleUser = await this.prismaService.user.findUnique({
      where: { name: data.name },
      select: { id: true },
    });

    if (possibleUser) {
      throw new HttpException(
        "User with this name already exists",
        HttpStatus.CONFLICT,
      );
    }

    await this.prismaService.user.create({
      data: {
        name: data.name,
        password: await this.hashPassword(data.password),
      },
    });

    return { message: "User created" };
  }

  public async login(data: LoginReqDto) {
    const user = await this.prismaService.user.findUnique({
      where: { name: data.name },
    });

    if (!user || !(await this.verifyPassword(data.password, user.password))) {
      throw new HttpException(
        "Invalid username or password",
        HttpStatus.UNAUTHORIZED,
      );
    }

    return {
      message: "Login success",
      token: Buffer.from(`${user.name}:${data.password}`).toString("base64"),
      user: {
        id: user.id,
        name: user.name,
        isAdmin: user.isAdmin,
        hasAvatar: user.avatar !== null,
      },
    };
  }

  public async verifyCredentials(name: string, password: string) {
    const user = await this.prismaService.user.findUnique({
      where: { name },
      select: { id: true, name: true, password: true, isAdmin: true },
    });

    if (!user || !(await this.verifyPassword(password, user.password)))
      return null;

    return { id: user.id, name: user.name, isAdmin: user.isAdmin };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const key = (await scrypt(password, salt, 64)) as Buffer;

    return `scrypt$${salt}$${key.toString("hex")}`;
  }

  private async verifyPassword(
    password: string,
    stored: string,
  ): Promise<boolean> {
    const [, salt, expectedHex] = stored.split("$");

    if (!salt || !expectedHex) return false;

    const expected = Buffer.from(expectedHex, "hex");
    const actual = (await scrypt(password, salt, expected.length)) as Buffer;

    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }
}
