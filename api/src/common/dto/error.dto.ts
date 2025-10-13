import { ApiProperty } from "@nestjs/swagger";
import { ErrorCode } from "../enums";

/**
 * Детали ошибки
 */
export class ErrorDetails {
  @ApiProperty({ required: false })
  field?: string;

  @ApiProperty({ required: false })
  message?: string;

  [key: string]: any;
}

/**
 * Стандартный формат ошибки API
 */
export class ApiErrorResponse {
  @ApiProperty({
    enum: ErrorCode,
    description: "Код ошибки",
    example: ErrorCode.BAD_REQUEST,
  })
  code: ErrorCode;

  @ApiProperty({
    description: "Человекочитаемое описание ошибки",
    example: "Неверный формат порога",
  })
  message: string;

  @ApiProperty({
    type: ErrorDetails,
    required: false,
    description: "Дополнительные детали ошибки",
  })
  details?: ErrorDetails;
}

/**
 * Обёртка для ошибки
 */
export class ErrorResponse {
  @ApiProperty({ type: ApiErrorResponse })
  error: ApiErrorResponse;
}
