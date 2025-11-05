import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBody,
} from "@nestjs/swagger";
import { AdminService } from "./admin.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AdminGuard } from "./admin.guard";
import { UpdateSourceDto } from "./dto";

@ApiTags("Admin")
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth("JWT-auth")
@Controller("admin")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("domains")
  @ApiOperation({ summary: "Сводка по доменам" })
  @ApiResponse({ status: 200, description: "Сводка по доменам" })
  async getDomains() {
    return this.adminService.getDomains();
  }

  @Post("domains/:domain/disable")
  @ApiOperation({ summary: "Временная блокировка домена" })
  @ApiResponse({
    status: 200,
    description: "Domain disabled successfully",
    schema: {
      type: "object",
      properties: {
        success: { type: "boolean", example: true },
        message: { type: "string", example: "Domain disabled successfully" },
        domain: { type: "string", example: "shop.example" },
      },
    },
  })
  async disableDomain(@Param("domain") domain: string) {
    await this.adminService.disableDomain(domain, "admin_api");
    return {
      success: true,
      message: "Domain disabled successfully",
      domain,
    };
  }

  @Get("queues")
  @ApiOperation({ summary: "Состояние очередей" })
  @ApiResponse({ status: 200, description: "Состояние очередей" })
  async getQueues() {
    return this.adminService.getQueues();
  }

  @Post("sources/:domain")
  @ApiOperation({ summary: "Обновить правила извлечения" })
  @ApiBody({ type: UpdateSourceDto })
  @ApiResponse({ status: 201, description: "Актуальная конфигурация" })
  async updateSource(
    @Param("domain") domain: string,
    @Body() dto: UpdateSourceDto,
  ) {
    return this.adminService.updateSource(domain, dto, "admin_api");
  }

  @Get("audit")
  @ApiOperation({ summary: "Журнал аудита" })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiResponse({ status: 200, description: "Журнал аудита" })
  async getAudit(@Query("limit") limit?: number) {
    return this.adminService.getAudit(limit ? Number(limit) : undefined);
  }
}
