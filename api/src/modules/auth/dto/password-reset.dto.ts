import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString, MinLength } from "class-validator";

export class PasswordResetDto {
  @ApiProperty({
    description: "Email пользователя",
    example: "user@example.com",
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: "Код подтверждения из email",
    example: "123456",
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: "Новый пароль (минимум 8 символов)",
    example: "new_strong_password",
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @IsNotEmpty()
  new_password: string;
}
