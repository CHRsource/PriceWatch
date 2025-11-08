# Scheduler Integration — Design

## Overview

The scheduler runs inside the API service and periodically inspects `watch_items` to enqueue parsing jobs for due entries. It reuses the existing Redis-based job queue and worker, ensuring all downstream flows (status updates, SSE events, price history) remain untouched.

```text
┌──────────────┐      ┌───────────┐      ┌────────────┐      ┌──────────────┐
│ Scheduler    │ cron │ WatchItem │ SQL  │ JobService │ Redis │ Worker /     │
│ (API)        │ ---> │ Query     │ ---> │ enqueue    │ ---> │ consumer.py   │
└──────────────┘      └───────────┘      └────────────┘      └──────────────┘
                                                    │
                                                    ▼
                                             WatchItem status
                                             Price history, SSE
```

## Modules & Components

- **SchedulerModule** (new) — wraps scheduling services and configuration.
- **WatchItemSchedulerService** — contains cron/interval logic, selects due watch items, enqueues jobs, updates status.
- **JobService** (existing) — unchanged API; used for job creation, listens for worker events.
- **WatchItemService/Repository** — reused for data access via TypeORM.
- **Redis Worker** — existing `worker/src/consumer.py` continues processing queued jobs.

## Data Flow

1. Cron/interval trigger runs every minute (configurable).
2. Fetch batch of watch items meeting due criteria:
   - `status = 'active'`.
   - `last_checked_at IS NULL OR last_checked_at <= NOW() - check_interval_min minutes`.
3. For each item:
   - Call `JobService.createScanJob(url, watch_item_id, user_id)`.
   - Update watch item `status = 'pending'` and `last_checked_at = now()` to avoid duplicate pickup.
4. Worker consumes Redis queue, performs parsing, job completion logic already updates status, `last_checked_at`, price history, SSE.

## Scheduling Strategy

- Default cadence: 60 seconds via `@Cron(CronExpression.EVERY_MINUTE)` or `@Interval(60_000)`.
- Batch size limit (default: 100 items) to avoid large spikes.
- Single-instance deployment ensures no concurrent execution (see Constraints).

## Concurrency Handling

- **Single-instance deployment**: Only one API replica runs scheduler (documented in deployment guide).
- Prevent double scheduling by updating status to `pending` immediately after enqueue.
- TypeORM transaction ensures atomicity of status update and enqueue operation.

## Configuration

- New env variables:
  - `SCHEDULER_ENABLED=true` (default).
  - `SCHEDULER_CRON=*/1 * * * *` or `SCHEDULER_INTERVAL_MS=60000`.
  - `SCHEDULER_BATCH_LIMIT=100`.
- Register in `ConfigModule` and `SchedulerModule` for injection.
- Document defaults in `.env.example` & README.

## Persistence & Indexing

- Create composite index `CREATE INDEX idx_watch_items_scheduler ON watch_items (status, last_checked_at);`.
- Long-running jobs rely on existing job TTL/cleanup via Redis.

## Observability

- Logger: one entry per run summarising counts (found, enqueued, errors).
- Structured log format for easy filtering and analysis.

## Error Handling & Retries

- Wrap scheduling loop in try/catch; log errors, continue next tick.
- For transient DB issues: retry naturally on next interval (60 seconds).
- If job enqueue fails, log error and skip that item (will retry on next run).

## Testing Strategy

- Unit tests: mock repositories/services to confirm due item selection & enqueue sequence.
- Manual QA: run scheduler + worker in docker-compose to validate real flow.

## Future Enhancements (Post-MVP)

- Multi-instance support with Redis-based distributed lock.
- Prometheus metrics integration (`prom-client` counters/gauges).
- Health/diagnostics endpoint exposing scheduler status (last run, backlog).
- Integration and E2E test suites with test containers.
- Dynamic scheduling priority based on `check_interval_min`.
- Adaptive throttling based on worker backlog / external rate limits.
- Jitter/random delay for load spreading.
- Web UI for monitoring scheduler state and manual triggering.
