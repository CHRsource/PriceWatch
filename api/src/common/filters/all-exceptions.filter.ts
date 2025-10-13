import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Response } from "express";
import { ErrorCode } from "../enums";
import { ApiErrorResponse } from "../dto/error.dto";

/**
 * Глобальный фильтр исключений
 * Преобразует все ошибки в единый формат согласно спецификации API
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorResponse: ApiErrorResponse;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (
        typeof exceptionResponse === "object" &&
        "message" in exceptionResponse
      ) {
        errorResponse = this.mapHttpException(status, exceptionResponse as any);
      } else {
        errorResponse = this.mapHttpException(status, {
          message: exception.message,
        });
      }
    } else if (exception instanceof Error) {
      errorResponse = {
        code: ErrorCode.SERVER_ERROR,
        message: exception.message || "Internal server error",
      };
    } else {
      errorResponse = {
        code: ErrorCode.SERVER_ERROR,
        message: "Unknown error occurred",
      };
    }

    response.status(status).json({
      error: errorResponse,
    });
  }

  /**
   * Маппинг HTTP статусов в коды ошибок
   */
  private mapHttpException(
    status: number,
    exceptionResponse: any,
  ): ApiErrorResponse {
    let code: ErrorCode;

    switch (status) {
      case HttpStatus.BAD_REQUEST:
        code = ErrorCode.BAD_REQUEST;
        break;
      case HttpStatus.UNAUTHORIZED:
        code = ErrorCode.UNAUTHORIZED;
        break;
      case HttpStatus.FORBIDDEN:
        code = ErrorCode.FORBIDDEN;
        break;
      case HttpStatus.NOT_FOUND:
        code = ErrorCode.NOT_FOUND;
        break;
      case HttpStatus.CONFLICT:
        code = ErrorCode.CONFLICT;
        break;
      case HttpStatus.TOO_MANY_REQUESTS:
        code = ErrorCode.RATE_LIMITED;
        break;
      default:
        code = ErrorCode.SERVER_ERROR;
    }

    return {
      code,
      message: exceptionResponse.message || "An error occurred",
      details: exceptionResponse.details,
    };
  }
}
