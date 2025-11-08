# Scheduler Integration — Tasks (MVP)

## Phase 1: Basic Setup

- [ ] Add `@nestjs/schedule` dependency and install packages.
- [ ] Import `ScheduleModule.forRoot()` in `AppModule`.
- [ ] Create `SchedulerModule` that provides scheduler-specific services and configuration bindings.
- [ ] Add new env variables to `.env.example` (`SCHEDULER_ENABLED`, `SCHEDULER_INTERVAL_MS`, `SCHEDULER_BATCH_LIMIT`).

## Phase 2: Core Implementation

- [ ] Implement `WatchItemSchedulerService` with `@Interval` decorator (60 seconds default).
- [ ] Inject `WatchItemRepository` and `JobService`.
- [ ] Write query to fetch due watch items:
  - `status = 'active'`
  - `last_checked_at IS NULL OR last_checked_at <= NOW() - check_interval_min * INTERVAL '1 minute'`
  - Order by `last_checked_at ASC NULLS FIRST`
  - Limit to `SCHEDULER_BATCH_LIMIT`
- [ ] For each due item:
  - Call `JobService.createScanJob(url, watch_item_id, user_id)`
  - Update watch item `status = 'pending'` immediately after enqueue
- [ ] Guard scheduler execution with `SCHEDULER_ENABLED` config flag.
- [ ] Add try/catch around main loop; log errors and continue.
- [ ] Create SQL migration for composite index: `CREATE INDEX idx_watch_items_scheduler ON watch_items (status, last_checked_at);`

## Phase 3: Testing & Documentation

- [ ] Unit tests:
  - Mock `WatchItemRepository` and `JobService`
  - Test due-item selection logic
  - Test enqueue workflow
  - Test error handling (enqueue failure, DB error)
- [ ] Manual QA in docker-compose:
  - Enable scheduler, observe logs
  - Verify jobs enqueued correctly
  - Verify worker processes jobs
  - Verify status updates and UI reflects changes
  - Verify manual checks still work
- [ ] Update deployment documentation:
  - Note single-instance requirement for MVP
  - Document env variables
  - Document scheduler behavior
- [ ] Add structured logging:
  - Log per run: found count, enqueued count, error count, duration

## Post-MVP Enhancements

Deferred features documented in `Design.md` "Future Enhancements" section:

- Multi-instance support with Redis distributed lock
- Prometheus metrics
- Health/diagnostics endpoints
- Integration/E2E test suites
- Adaptive throttling and priority scheduling
