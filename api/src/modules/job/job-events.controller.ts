import {
  Controller,
  Sse,
  MessageEvent,
  UseGuards,
  Request,
  Query,
} from "@nestjs/common";
import { Observable, filter, map } from "rxjs";
import { SseAuthGuard } from "./guards/sse-auth.guard";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JobEventsService } from "./job-events.service";

@ApiTags("job-events")
@Controller("job-events")
export class JobEventsController {
  constructor(private readonly jobEventsService: JobEventsService) {}

  @ApiOperation({ summary: "Подписка на события jobs (Server-Sent Events)" })
  @ApiBearerAuth()
  @UseGuards(SseAuthGuard)
  @Sse("stream")
  streamEvents(
    @Request() req: any,
    @Query("watchItemId") watchItemId?: string,
  ): Observable<MessageEvent> {
    const userId = req.user?.userId;

    return this.jobEventsService.getEvents().pipe(
      // Filter events by userId for security
      filter((event) => {
        // Only allow events for the authenticated user's items
        if (event.userId && event.userId !== userId) {
          return false;
        }
        return true;
      }),
      // Filter events by watchItemId if specified
      filter((event) => {
        if (!watchItemId) return true;
        return event.watchItemId === watchItemId;
      }),
      map((event) => ({
        data: event,
      })),
    );
  }
}
