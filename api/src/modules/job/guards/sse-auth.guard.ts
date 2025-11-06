import { Injectable, ExecutionContext } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/**
 * SSE Authentication Guard
 *
 * Supports multiple authentication methods for SSE endpoints:
 * 1. Cookie-based auth (RECOMMENDED for production)
 * 2. Query parameter token (fallback for compatibility)
 * 3. Standard Authorization header
 *
 * Priority: Cookie > Query > Header
 */
@Injectable()
export class SseAuthGuard extends AuthGuard("jwt") {
  getRequest(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();

    // Priority 1: Check for token in cookies (RECOMMENDED)
    if (request.cookies?.access_token) {
      request.headers.authorization = `Bearer ${request.cookies.access_token}`;
    }
    // Priority 2: Check for token in query parameter (fallback)
    else if (request.query?.token) {
      request.headers.authorization = `Bearer ${request.query.token}`;
    }
    // Priority 3: Use standard Authorization header (default)
    // Already set, no action needed

    return request;
  }
}
