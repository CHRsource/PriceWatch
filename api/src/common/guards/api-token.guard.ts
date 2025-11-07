import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class ApiTokenGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException("No authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const apiToken = this.configService.get<string>("API_BOT_TOKEN");

    if (!apiToken) {
      throw new UnauthorizedException("API token not configured");
    }

    if (token !== apiToken) {
      throw new UnauthorizedException("Invalid API token");
    }

    return true;
  }
}
