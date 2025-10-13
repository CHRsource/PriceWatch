import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../user/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { PasswordReset } from './entities/password-reset.entity';
import { RegisterDto, LoginDto, RefreshTokenDto, PasswordResetDto } from './dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    @InjectRepository(PasswordReset)
    private readonly passwordResetRepository: Repository<PasswordReset>,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Регистрация нового пользователя
   */
  async register(registerDto: RegisterDto) {
    const { email, password, timezone } = registerDto;

    // Проверка существования пользователя
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    // Хеширование пароля
    const hashedPassword = await bcrypt.hash(password, 10);

    // Создание пользователя с квотами по умолчанию
    const user = this.userRepository.create({
      email,
      password_hash: hashedPassword,
      timezone: timezone || 'Europe/Moscow',
      quotas: {
        max_watch_items: 50,
        max_manual_checks_per_day: 20,
      },
    });

    await this.userRepository.save(user);

    return {
      user_id: user.id,
      email: user.email,
    };
  }

  /**
   * Вход пользователя
   */
  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Поиск пользователя
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    // Проверка пароля
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    // Проверка активности аккаунта
    if (!user.is_active) {
      throw new UnauthorizedException('Аккаунт деактивирован');
    }

    // Генерация токенов
    const tokens = await this.generateTokens(user);

    return tokens;
  }

  /**
   * Обновление access token через refresh token
   */
  async refreshToken(refreshTokenDto: RefreshTokenDto) {
    const { refresh_token } = refreshTokenDto;

    // Поиск refresh token в БД
    const tokenRecord = await this.refreshTokenRepository.findOne({
      where: { token: refresh_token },
      relations: ['user'],
    });

    if (!tokenRecord) {
      throw new UnauthorizedException('Недействительный refresh token');
    }

    // Проверка срока действия
    if (new Date() > tokenRecord.expires_at) {
      throw new UnauthorizedException('Refresh token истек');
    }

    // Проверка отзыва
    if (tokenRecord.is_revoked) {
      throw new UnauthorizedException('Refresh token был отозван');
    }

    // Генерация новых токенов
    const tokens = await this.generateTokens(tokenRecord.user);

    // Отзыв старого refresh token
    tokenRecord.is_revoked = true;
    await this.refreshTokenRepository.save(tokenRecord);

    return tokens;
  }

  /**
   * Выход пользователя (инвалидация токена)
   */
  async logout(userId: string) {
    // Отзыв всех активных refresh токенов пользователя
    await this.refreshTokenRepository.update(
      { user_id: userId, is_revoked: false },
      { is_revoked: true },
    );

    return { message: 'Успешный выход' };
  }

  /**
   * Запрос на сброс пароля
   */
  async requestPasswordReset(email: string) {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      // Не раскрываем информацию о существовании пользователя
      return { message: 'Если email существует, код был отправлен' };
    }

    // Генерация 6-значного кода
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // Срок действия кода - 15 минут
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    // Сохранение кода в БД
    const passwordReset = this.passwordResetRepository.create({
      user_id: user.id,
      code,
      expires_at: expiresAt,
    });

    await this.passwordResetRepository.save(passwordReset);

    // TODO: Отправить код на email
    // await this.emailService.sendPasswordResetCode(email, code);

    console.log(`Password reset code for ${email}: ${code}`);

    return { message: 'Если email существует, код был отправлен' };
  }

  /**
   * Сброс пароля по коду
   */
  async resetPassword(passwordResetDto: PasswordResetDto) {
    const { email, code, new_password } = passwordResetDto;

    // Поиск пользователя
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new BadRequestException('Неверный email или код');
    }

    // Поиск кода сброса
    const resetRecord = await this.passwordResetRepository.findOne({
      where: {
        user_id: user.id,
        code,
        is_used: false,
      },
      order: { created_at: 'DESC' },
    });

    if (!resetRecord) {
      throw new BadRequestException('Неверный email или код');
    }

    // Проверка срока действия
    if (new Date() > resetRecord.expires_at) {
      throw new BadRequestException('Код истек');
    }

    // Хеширование нового пароля
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // Обновление пароля
    user.password_hash = hashedPassword;
    await this.userRepository.save(user);

    // Отметка кода как использованного
    resetRecord.is_used = true;
    await this.passwordResetRepository.save(resetRecord);

    // Отзыв всех refresh токенов пользователя
    await this.refreshTokenRepository.update(
      { user_id: user.id, is_revoked: false },
      { is_revoked: true },
    );

    return { message: 'Пароль успешно изменен' };
  }

  /**
   * Генерация access и refresh токенов
   */
  private async generateTokens(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      is_admin: user.is_admin,
    };

    // Access token (1 час)
    const access_token = this.jwtService.sign(payload, {
      expiresIn: '1h',
    });

    // Refresh token (7 дней)
    const refresh_token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Сохранение refresh token в БД
    const refreshTokenRecord = this.refreshTokenRepository.create({
      token: refresh_token,
      user_id: user.id,
      expires_at: expiresAt,
    });

    await this.refreshTokenRepository.save(refreshTokenRecord);

    return {
      access_token,
      refresh_token,
      token_type: 'Bearer',
      expires_in_seconds: 3600,
    };
  }

  /**
   * Валидация пользователя по ID (для JWT strategy)
   */
  async validateUser(userId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: userId, is_active: true },
    });
  }
}
