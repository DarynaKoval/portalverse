import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { AuthService } from "./auth.service";

@Injectable()
export class BasicAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) { }

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization;

    if (
      typeof authorization !== "string" ||
      !authorization.startsWith("Basic ")
    ) {
      throw new UnauthorizedException();
    }

    let decoded: string;

    try {
      decoded = Buffer.from(authorization.slice(6), "base64").toString("utf8");
    } catch {
      throw new UnauthorizedException();
    }

    const separator = decoded.indexOf(":");

    if (separator < 1) throw new UnauthorizedException();

    const name = decoded.slice(0, separator);
    const password = decoded.slice(separator + 1);
    const user = await this.authService.verifyCredentials(name, password);

    if (!user) throw new UnauthorizedException();

    request.user = user;

    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    if (!request.user?.isAdmin)
      throw new ForbiddenException("Administrator access required");

    return true;
  }
}
