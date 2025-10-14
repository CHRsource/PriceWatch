import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "./entities/user.entity";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UserResponseDto } from "./dto/user-response.dto";
import { RefreshToken } from "@modules/auth/entities/refresh-token.entity";

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
  ) {}

  async getProfile(userId: string): Promise<UserResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return this.mapToResponse(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (typeof dto.name !== "undefined") {
      user.name = dto.name;
    }
    if (typeof dto.timezone !== "undefined") {
      user.timezone = dto.timezone;
    }

    const saved = await this.userRepository.save(user);
    return this.mapToResponse(saved);
  }

  async deleteAccount(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    // Revoke refresh tokens first
    await this.refreshTokenRepo.delete({ user_id: userId });
    // Soft delete: deactivate account instead of removing row
    user.is_active = false;
    await this.userRepository.save(user);
  }

  private mapToResponse(user: User): UserResponseDto {
    return {
      user_id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name ?? null,
      quotas:
        user.quotas ?? {
          max_watch_items: 50,
          max_manual_checks_per_day: 20,
        },
    };
  }
}


