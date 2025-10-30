// src/modules/extractor/extractor.module.ts
import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ExtractorService } from "./extractor.service";
import { ExtractorController } from "./extractor.controller";
import { LlmClientService } from "./llm-client/llm-client.service";
import { Snapshot } from "./entities/snapshot.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([Snapshot]),
    HttpModule.register({
      timeout: 45000,
      maxRedirects: 5,
    }),
  ],
  controllers: [ExtractorController],
  providers: [ExtractorService, LlmClientService],
  exports: [ExtractorService],
})
export class ExtractorModule {}
