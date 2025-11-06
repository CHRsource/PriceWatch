import {
  Controller,
  Sse,
  MessageEvent,
  UseGuards,
  Request,
  Query,
} from "@nestjs/common";
import { Observable, Subject, filter, map } from "rxjs";
import { SseAuthGuard } from "./guards/sse-auth.guard";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

export interface JobEvent {
  type: "job:status" | "watchItem:update" | "priceHistory:new";
  jobId?: string;
  watchItemId?: string;
  userId?: string;
  status?: string;
  result?: any;
  error?: string;
  data?: any;
}

@ApiTags("job-events")
@Controller("job-events")
export class JobEventsController {
  private events$ = new Subject<JobEvent>();

  @ApiOperation({ summary: "Подписка на события jobs (Server-Sent Events)" })
  @ApiBearerAuth()
  @UseGuards(SseAuthGuard)
  @Sse("stream")
  streamEvents(
    @Request() req: any,
    @Query("watchItemId") watchItemId?: string,
  ): Observable<MessageEvent> {
    const userId = req.user?.userId;

    return this.events$.pipe(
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

  // Метод для отправки событий (вызывается из JobService)
  emitJobStatusUpdate(data: {
    jobId: string;
    watchItemId?: string;
    userId?: string;
    status: "pending" | "running" | "done" | "failed";
    result?: any;
    error?: string;
  }) {
    this.events$.next({
      type: "job:status",
      ...data,
    });
  }

  emitWatchItemUpdate(data: {
    watchItemId: string;
    status: string;
    lastCheckedAt?: Date;
  }) {
    this.events$.next({
      type: "watchItem:update",
      watchItemId: data.watchItemId,
      data,
    });
  }

  emitPriceHistoryUpdate(data: {
    watchItemId: string;
    userId?: string;
    price?: number;
    inStock: boolean;
    checkedAt: Date;
  }) {
    this.events$.next({
      type: "priceHistory:new",
      watchItemId: data.watchItemId,
      data,
    });
  }
}
