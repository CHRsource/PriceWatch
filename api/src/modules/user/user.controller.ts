import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Request,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "@common/guards/jwt-auth.guard";
import { UserService } from "./user.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UserResponseDto } from "./dto/user-response.dto";

@ApiTags("User")
@Controller("me")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ summary: "Получение профиля" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getProfile(@Request() req: any): Promise<UserResponseDto> {
    return this.userService.getProfile(req.user.userId);
  }

  @Patch()
  @ApiOperation({ summary: "Обновление профиля" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateProfile(
    @Request() req: any,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    return this.userService.updateProfile(req.user.userId, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Удаление аккаунта (мягкое)" })
  @ApiResponse({
    status: 204,
    description: "Аккаунт деактивирован (soft delete)",
  })
  async deleteAccount(@Request() req: any): Promise<void> {
    await this.userService.deleteAccount(req.user.userId);
  }
}
