import { Injectable } from "@nestjs/common";
import { Observable, Subject } from "rxjs";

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

@Injectable()
export class JobEventsService {
  private readonly events$ = new Subject<JobEvent>();

  getEvents(): Observable<JobEvent> {
    return this.events$.asObservable();
  }

  emitJobStatusUpdate(data: {
    jobId: string;
    watchItemId?: string;
    userId?: string;
    status: "pending" | "running" | "done" | "failed";
    result?: any;
    error?: string;
  }): void {
    this.events$.next({
      type: "job:status",
      ...data,
    });
  }

  emitWatchItemUpdate(data: {
    watchItemId: string;
    status: string;
    lastCheckedAt?: Date;
  }): void {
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
    productName?: string;
  }): void {
    this.events$.next({
      type: "priceHistory:new",
      watchItemId: data.watchItemId,
      data,
    });
  }
}
