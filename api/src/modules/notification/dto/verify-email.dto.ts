import { ApiProperty } from "@nestjs/swagger";
import { IsEmail } from "class-validator";

export class VerifyEmailDto {
  @ApiProperty({
    description: "Email address to verify",
    example: "user@example.com",
  })
  @IsEmail()
  email: string;
}
