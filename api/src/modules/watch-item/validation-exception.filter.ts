import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
} from "@nestjs/common";
import { Response } from "express";

@Catch(BadRequestException)
export class ValidationExceptionFilter implements ExceptionFilter {
  catch(exception: BadRequestException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    response.status(status).json({
      statusCode: status,
      message: "Validation failed",
      errors: this.formatErrors(exceptionResponse),
      timestamp: new Date().toISOString(),
    });
  }

  private formatErrors(exceptionResponse: any) {
    if (
      typeof exceptionResponse === "object" &&
      "message" in exceptionResponse
    ) {
      if (Array.isArray(exceptionResponse.message)) {
        return exceptionResponse.message;
      }
      return [exceptionResponse.message];
    }
    return [exceptionResponse];
  }
}
