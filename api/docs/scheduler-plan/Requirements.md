# Scheduler Integration — Requirements

## Business Goals

- Provide automatic re-check of active watch items without manual user actions.
- Honour individual `check_interval_min` values per watch item to avoid excessive traffic and rate-limit issues.
- Maintain current worker-based parsing flow without disrupting manual checks.

## Functional Requirements

1. Detect due watch items
   - Include items with `status = 'active'`.
   - Include items where `last_checked_at` is NULL or older than `check_interval_min` minutes.
   - Exclude paused or currently running items.
2. Enqueue scan jobs
   - Use existing `JobService.createScanJob` so Redis queue + worker continue to execute parsing.
   - Set watch item status to `pending` immediately after enqueue to prevent duplicate scheduling.
3. Persist results
   - Re-use existing job completion flow that updates `last_checked_at`, price history, SSE events.
4. Operate continuously
   - Scheduler must run on a predictable cadence (e.g., once per minute) while API instance is alive.
   - Support manual trigger for debugging (e.g., service method callable from CLI/HTTP guard route).

## Non-Functional Requirements

- **Safety**: Single API instance assumption (document in deployment guide).
- **Performance**: Batch scheduling to cap per-cycle count (configurable, default 100 items).
- **Configurability**: Ability to enable/disable scheduler and tune cadence via environment variables.
- **Observability**: Emit logs (processed, enqueued, skipped counts, errors) for monitoring.
- **Resilience**: Log and retry transient DB/queue errors on next interval.

## External Dependencies

- `@nestjs/schedule` for cron/interval decorators.
- PostgreSQL access via TypeORM for watch item queries.
- Redis already present for the job queue.

## Constraints & Assumptions

- Only one API instance should run scheduler (single replica deployment for MVP).
- Database contains composite index on `(status, last_checked_at)` to keep selection efficient (add if missing).
- `check_interval_min` minimum enforced via validation (`>= 5`).
- Scheduler must respect time zones — calculations in UTC (`last_checked_at` stored as timestamp).
- Manual checks remain available and should not be blocked.

## Monitoring & Alerting

- Log counters per run: due items found, jobs enqueued, items skipped, errors.
- Error logging with stack traces for query or enqueue failures.

## Open Questions

- Should paused items resume automatically after manual resume or require immediate scan? (MVP: follow existing logic)
