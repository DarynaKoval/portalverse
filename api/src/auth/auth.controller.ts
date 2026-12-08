import { Body, Controller, Post, Get, Req, UseGuards } from "@nestjs/common";
import { LoginReqDto, RegisterReqDto } from "./entity";
import { AuthService } from "./auth.service";
import { BasicAuthGuard } from "./auth.guard";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post("/register")
  public async register(@Body() data: RegisterReqDto) {
    return await this.authService.register(data);
  }

  @Get("/me")
  @UseGuards(BasicAuthGuard)
  public me(
    @Req() request: { user: { id: number; name: string; isAdmin: boolean } },
  ) {
    return request.user;
  }

  @Post("/login")
  public async login(@Body() data: LoginReqDto) {
    return await this.authService.login(data);
  }
}
