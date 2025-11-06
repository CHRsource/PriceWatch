import asyncio
import json
import os
import time

import redis.asyncio as redis

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")


async def process_job(payload):
    # payload is dict with url, localJobId, ...
    # here call your Python extractor function — пример:
    # from extractor import do_extract
    # result = await do_extract(payload['url'])
    # для демонстрации — эмуляция:
    await asyncio.sleep(1)
    return {
        "duration_ms": 1200,
        "data": {"price": "123.45"},
    }


async def run():
    r = redis.from_url(REDIS_URL)
    await r.ping()
    print("connected to redis")
    while True:
        # BRPOP ожидает элемент с таймаутом
        item = await r.blpop("job_queue", timeout=5)
        if not item:
            await asyncio.sleep(0.5)
            continue
        # item = (b'job_queue', b'rjob_...')
        redisJobId = item[1].decode()
        key = f"job:{redisJobId}"
        data = await r.hget(key, "payload")
        payload = json.loads(data) if data else {}
        print("processing", redisJobId, payload)
        try:
            result = await process_job(payload)
            # записываем result, ставим статус и публикуем
            await r.hset(
                key,
                mapping={
                    "result": json.dumps(result),
                    "status": "done",
                    "finished_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                },
            )
            await r.publish(
                "job_events", json.dumps({"redisJobId": redisJobId, "status": "done"})
            )
        except Exception as e:
            await r.hset(key, mapping={"status": "failed", "error": str(e)})
            await r.publish(
                "job_events", json.dumps({"redisJobId": redisJobId, "status": "failed"})
            )


if __name__ == "__main__":
    asyncio.run(run())
