import { Module, OnModuleInit, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./entities/user.entity";
import { UserRepository } from './repositories/user.repository';
import { UserService } from "./user.service";
import { UserController } from "./user.controller";
import { RefreshToken } from "@modules/auth/entities/refresh-token.entity";
import { AuthModule } from "@modules/auth/auth.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([User, RefreshToken]),
    forwardRef(() => AuthModule),
  ],
  controllers: [UserController],
  providers: [UserService, UserRepository],
  exports: [TypeOrmModule, UserService, UserRepository],
})

export class UserModule implements OnModuleInit {
  constructor(private readonly userRepo: UserRepository) {}

  async onModuleInit() {
    await this.userRepo.seedDefault();
  }
}
