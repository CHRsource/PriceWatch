import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  expiresIn: parseInt(process.env.JWT_EXPIRATION, 10) || 3600, // в секундах
  refreshSecret:
    process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production',
  refreshExpiresIn: parseInt(process.env.JWT_REFRESH_EXPIRATION, 10) || 604800, // 7 дней
}));
