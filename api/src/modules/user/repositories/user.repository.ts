import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../entities/user.entity";
import * as bcrypt from "bcryptjs";

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  async seedDefault() {
    const email = process.env.ADMIN_EMAIL || "admin@example.com";
    const defaultPassword = process.env.ADMIN_PASSWORD || "admin123";

    // ищем пользователя по email
    let admin = await this.repo.findOne({ where: { email } });

    if (!admin) {
      // если пользователя нет — создаём нового
      const password_hash = await bcrypt.hash(defaultPassword, 10);
      admin = this.repo.create({
        email,
        password_hash,
        is_admin: true,
        is_active: true,
        timezone: "Europe/Moscow",
        name: "Admin",
      });
      await this.repo.save(admin);
      console.log(
        `[UserRepository] Admin created: ${email} / ${defaultPassword}`,
      );
    } else {
      // если пользователь есть, проверяем флаги
      let updated = false;

      if (!admin.is_admin) {
        admin.is_admin = true;
        updated = true;
      }

      if (!admin.is_active) {
        admin.is_active = true;
        updated = true;
      }

      if (updated) {
        await this.repo.save(admin);
        console.log(`[UserRepository] Admin updated to admin: ${email}`);
      } else {
        console.log(
          `[UserRepository] Admin already exists and is correct: ${email}`,
        );
      }
    }
  }
}
