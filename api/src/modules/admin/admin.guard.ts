import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from "@nestjs/common";

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    const headerRole = (req.headers["x-user-role"] || "") as string;

    // accept both shapes
    const isAdminFlag =
      user?.is_admin === true ||
      user?.isAdmin === true ||
      user?.isAdmin === "true";

    if (isAdminFlag) return true;
    if ((headerRole || "").toLowerCase() === "admin") return true;

    throw new ForbiddenException("Admin role required");
  }
}
