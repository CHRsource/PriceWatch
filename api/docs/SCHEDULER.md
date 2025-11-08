# Scheduler Integration - Implementation Guide

## Overview

The scheduler automatically checks active watch items based on their `check_interval_min` setting. It runs inside the API service and reuses the existing Redis-based job queue and Python worker.

## Architecture

```
┌──────────────┐      ┌───────────┐      ┌────────────┐      ┌──────────────┐
│ Scheduler    │ cron │ WatchItem │ SQL  │ JobService │ Redis │ Worker /     │
│ (API)        │ ---> │ Query     │ ---> │ enqueue    │ ---> │ consumer.py   │
└──────────────┘      └───────────┘      └────────────┘      └──────────────┘
                                                    │
                                                    ▼
                                             WatchItem status
                                             Price history, SSE
```

## Components

### WatchItemSchedulerService

Located: `src/modules/scheduler/watch-item-scheduler.service.ts`

**Responsibilities:**

- Runs every 60 seconds (configurable via `SCHEDULER_INTERVAL_MS`)
- Queries database for due watch items
- Creates scan jobs via `JobService`
- Updates watch item status to prevent duplicates
- Logs statistics (found, enqueued, errors, duration)

**Key methods:**

- `scheduleDueWatchItems()` - Main scheduling loop (decorated with `@Interval`)
- `triggerManually()` - Manual trigger for debugging

### SchedulerModule

Located: `src/modules/scheduler/scheduler.module.ts`

**Configuration:**

- Imports `TypeOrmModule.forFeature([WatchItem])`
- Imports `JobModule` for `JobService`
- Provides `WatchItemSchedulerService`

## Configuration

Environment variables (`.env`):

```bash
# Scheduler (для автоматической проверки watch items)
SCHEDULER_ENABLED=true          # Enable/disable scheduler
SCHEDULER_INTERVAL_MS=60000     # Interval in milliseconds (60 seconds)
SCHEDULER_BATCH_LIMIT=100       # Max items per cycle
```

## Database Query

The scheduler selects watch items using this logic:

```sql
SELECT * FROM watch_items 
WHERE status = 'active' 
  AND (
    last_checked_at IS NULL 
    OR last_checked_at <= NOW() - (check_interval_min || ' minutes')::INTERVAL
  )
ORDER BY last_checked_at ASC NULLS FIRST
LIMIT 100;
```

**Optimized by index:**

```sql
CREATE INDEX idx_watch_items_scheduler 
ON watch_items (status, last_checked_at);
```

## Flow

1. **Every minute** (configurable):
   - Scheduler wakes up
   - Fetches batch of due items (max 100)

2. **For each item**:
   - Call `JobService.createScanJob(url, watch_item_id, user_id)`
   - Update watch item: `status = 'pending'`, `last_checked_at = NOW()`

3. **Worker processes job**:
   - Changes status: `pending` → `running` → `active` (or `failed`)
   - Saves price to `price_history`
   - Emits SSE events for UI updates

## Deployment Constraints

⚠️ **Important: Single-instance only (MVP)**

- Only **one API instance** should run the scheduler
- Multiple replicas will cause duplicate job scheduling
- For production with multiple API instances, set `SCHEDULER_ENABLED=false` on all but one

**Future enhancement:** Redis distributed lock for multi-instance support (see Design.md).

## Logging

Structured logs per run:

```
[WatchItemSchedulerService] Scheduler initialized: enabled=true, batchLimit=100
[WatchItemSchedulerService] Found 15 due watch items to check
[WatchItemSchedulerService] Scheduler run completed: found=15, enqueued=15, errors=0, duration=234ms
```

Error logs include stack traces:

```
[WatchItemSchedulerService] Failed to enqueue watch item abc-123: Redis connection failed
  at JobService.createScanJob (...)
  at WatchItemSchedulerService.scheduleDueWatchItems (...)
```

## Testing

### Unit Tests

Located: `src/modules/scheduler/watch-item-scheduler.service.spec.ts`

**Test coverage:**

- Scheduler initialization
- Due item selection
- Job enqueue workflow
- Error handling (Redis, DB failures)
- Batch limit enforcement
- Status update logic

Run tests:

```bash
cd api
npm test -- watch-item-scheduler.service.spec
```

### Manual QA

1. **Start services:**

   ```bash
   docker-compose up -d
   ```

2. **Create watch items with short intervals:**

   ```bash
   curl -X POST http://localhost:3000/api/watch-items \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://example.com/product",
       "domain": "example.com",
       "threshold_mode": "below",
       "check_interval_min": 1
     }'
   ```

3. **Monitor logs:**

   ```bash
   docker-compose logs -f api | grep WatchItemSchedulerService
   ```

4. **Verify:**
   - Jobs appear in Redis
   - Worker processes them
   - `last_checked_at` updates
   - Price history entries created
   - UI reflects changes (SSE events)

## Migration

Apply database index:

```bash
# Local development
docker-compose exec postgres psql -U pricewatch pricewatch < migrations/001_add_scheduler_index.sql

# Production
docker-compose -f docker-compose.prod.yml exec postgres psql -U pricewatch pricewatch < migrations/001_add_scheduler_index.sql
```

## Troubleshooting

### Scheduler not running

Check logs:

```bash
docker-compose logs api | grep "Scheduler initialized"
```

Expected output:

```
[WatchItemSchedulerService] Scheduler initialized: enabled=true, batchLimit=100
```

If not present:

- Verify `SCHEDULER_ENABLED=true` in `.env`
- Restart API: `docker-compose restart api`

### Jobs not created

Check:

1. Are there active watch items due for checking?

   ```sql
   SELECT id, url, status, last_checked_at, check_interval_min 
   FROM watch_items 
   WHERE status = 'active';
   ```

2. Redis connection working?

   ```bash
   docker-compose exec api npm run check:redis
   ```

3. JobService errors in logs?

   ```bash
   docker-compose logs api | grep ERROR
   ```

### Duplicate jobs

Symptoms: Same item checked multiple times per interval

Causes:

- Multiple API instances running with `SCHEDULER_ENABLED=true`
- Database transaction isolation issues

Solution:

- Ensure only one API instance has scheduler enabled
- Check `last_checked_at` is being updated correctly

## Performance Considerations

**Batch size:**

- Default: 100 items per minute
- Adjust via `SCHEDULER_BATCH_LIMIT` based on worker capacity

**Interval:**

- Default: 60 seconds
- Reducing below 30s may cause overlap if batch processing takes too long

**Database load:**

- Composite index keeps query fast (< 10ms for 10k rows)
- Consider adding `EXPLAIN ANALYZE` to validate query plan

**Redis queue:**

- Monitor queue length: avoid overwhelming worker
- Scale workers if backlog grows

## Future Enhancements

See `Design.md` for details:

- Multi-instance support with Redis distributed lock
- Prometheus metrics (`scheduler_runs_total`, `scheduler_items_enqueued`, etc.)
- Health/diagnostics endpoint
- Dynamic priority scheduling
- Adaptive throttling based on worker backlog
- Jitter to spread load

## References

- Requirements: `docs/scheduler-plan/Requirements.md`
- Design: `docs/scheduler-plan/Design.md`
- Tasks: `docs/scheduler-plan/Tasks.md`
- Deployment: `docs/deployment.md` (Scheduler section)
