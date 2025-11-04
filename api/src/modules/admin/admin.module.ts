import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminRepository } from './repositories';
import { AdminGuard } from './admin.guard';
import { Domain, Audit } from './entities';

@Module({
  imports: [TypeOrmModule.forFeature([Domain, Audit])],
  controllers: [AdminController],
  providers: [AdminService, AdminRepository, AdminGuard],
  exports: [AdminService],
})
export class AdminModule implements OnModuleInit {
  constructor(private readonly repo: AdminRepository) {}

  async onModuleInit() {
    await this.repo.seedDefault();
    // лог в консоль для удобства
    console.log('[AdminModule] seedDefault executed');
  }
}
