import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Req,
  UseGuards,
} from "@nestjs/common";
import { BasicAuthGuard, AdminGuard } from "../auth/auth.guard";
import { AdminService } from "./admin.service";

@Controller("admin")
@UseGuards(BasicAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) { }

  @Get("users")
  public async findUsers() {
    return await this.adminService.findUsers();
  }

  @Get("fanarts")
  public async findFanArts() {
    return await this.adminService.findFanArts();
  }

  @Delete("users/:id")
  public async removeUser(
    @Param("id", ParseIntPipe) id: number,
    @Req() request: { user: { id: number } },
  ) {
    return await this.adminService.removeUser(id, request.user.id);
  }

  @Delete("fanarts/:id")
  public async removeFanArt(@Param("id", ParseIntPipe) id: number) {
    return await this.adminService.removeFanArt(id);
  }
}
