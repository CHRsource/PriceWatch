# API Mismatches: Swagger Spec vs Frontend Handlers

## 🔴 Critical Mismatches

### 1. **Auth - Password Verify Code Endpoint** ✅ RESOLVED

- **Frontend**: ~~`POST /auth/password/verify-code`~~ (removed)
- **Swagger**: ❌ Not defined
- **Impact**: Frontend no longer uses separate verification step
- **Resolution**: Code verification now happens directly in `POST /auth/password/reset` as per spec. Frontend combines code input and password reset in a single form, matching the API specification. Mock handlers updated to return 400 (not 404) for invalid codes.

### 2. **Integrations - Telegram Link Endpoint**

- **Frontend**: `POST /integrations/telegram/link`
- **Swagger**: ❌ Not defined
- **Impact**: Frontend has extra endpoint not in spec
- **Action**: Remove from frontend or add to Swagger spec

### 3. **Health - Ready Endpoint Path** ✅ RESOLVED

- **Frontend**: ~~`GET /ready`~~ → `GET /health/ready`
- **Swagger**: `GET /health/ready`
- **Impact**: Different paths
- **Resolution**: Updated MSW handlers to support `/health`, `/health/ready`, and `/health/metrics` endpoints matching the Swagger spec. Added `healthAPI` methods to api.ts for programmatic health checks.

### 4. **Sources - Response Structure**

- **Frontend**: Returns `{ domains: [...] }`
- **Swagger**: Returns array directly `[...]`
- **Impact**: Response structure mismatch
- **Action**: Update frontend to return array directly

---

## ⚠️ Field Name Mismatches

### 5. **Watch Items - Create/Update Fields**

#### Swagger uses:

- `threshold_mode` (enum: "below", "change_pct", "in_stock")
- `threshold_value` (number)
- `threshold_currency` (string)
- `threshold_percent` (number)
- `check_interval_min` (number, 5-1440)

#### Frontend uses:

- `type` (instead of threshold_mode)
- `threshold` (object containing all threshold data)
- `check_every_minutes` (instead of check_interval_min)
- `save_snapshots` (boolean - not in Swagger)

**Example Frontend Payload:**

```typescript
{
  url: string,
  type: "price" | "availability",
  threshold: {
    mode: "below" | "change_pct",
    value?: number,
    currency?: string,
    percent?: number
  },
  check_every_minutes: number,
  save_snapshots: boolean
}
```

**Example Swagger Payload:**

```json
{
  "url": "string",
  "domain": "string",
  "threshold_mode": "below",
  "threshold_value": 9999.99,
  "threshold_currency": "RUB",
  "threshold_percent": 10,
  "check_interval_min": 60
}
```

### 6. **Watch Items - Missing Domain Field**

- **Swagger**: Requires `domain` field in create request
- **Frontend**: Does not include `domain` field
- **Action**: Add domain extraction or field to frontend

### 7. **Watch Items - Status Field**

- **Swagger**: `status` enum: "active", "paused"
- **Frontend**: Uses same but not explicitly validated
- **Action**: Add validation

---

## 📊 Response Structure Differences

### 8. **Watch Items - GET Response**

- **Frontend**: Returns enriched data with display fields:
  ```typescript
  {
    items: [...],
    total: number
  }
  // Each item includes: productName, currentPrice, previousPrice,
  // currency, inStock, notificationCount
  ```
- **Swagger**: Does not specify response schema for GET /watch-items
- **Action**: Document response schema in Swagger

### 9. **Watch Items - History Aggregation**

- **Frontend**: Supports `agg` query param ("raw", "hour", "day")
- **Swagger**: Does not mention aggregation parameter
- **Action**: Add to Swagger spec or remove from frontend

### 10. **Notifications - Email Confirm Response**

- **Frontend**: Returns 200 with body
- **Swagger**: Returns 204 (no content)
- **Action**: Align status codes

---

## 🟡 Minor Inconsistencies

### 11. **User - DELETE /me Response**

- **Frontend**: Returns 202 (Accepted)
- **Swagger**: Returns 204 (No Content)
- **Action**: Align status codes

### 12. **Watch Items - Check Response**

- **Frontend**: Returns 202 (Accepted)
- **Swagger**: Returns 201 (Created)
- **Action**: 202 is more appropriate for async operations

### 13. **Notifications - Test Response**

- **Frontend**: Returns 202 with null body
- **Swagger**: Returns 202 with message body
  ```json
  {
    "message": "Test notifications queued",
    "channels": ["email"]
  }
  ```
- **Action**: Update frontend to return proper response

---

## 📝 Missing Endpoints in Frontend

### 14. **Jobs Endpoints** (All missing)

- `GET /jobs`
- `GET /jobs/{id}`
- `POST /jobs/{id}/retry`
- `POST /jobs/retry-failed`

### 15. **Admin Endpoints** (All missing)

- `GET /admin/domains`
- `POST /admin/domains/{domain}/disable`
- `GET /admin/queues`
- `POST /admin/sources/{domain}`
- `GET /admin/audit`

### 16. **Watch Items - Snapshots Detail**

- `GET /watch-items/{id}/snapshots/{snapshotId}`

---

## 🔧 Recommended Actions

### Priority 1 (Breaking Changes)

1. ✅ Align watch-items create/update payload structure
2. ✅ Fix sources response structure (remove wrapper object)
3. ✅ Update health/ready endpoint path
4. ✅ Add domain field to watch-items creation

### Priority 2 (API Completeness)

5. ✅ Remove or document `/auth/password/verify-code`
6. ✅ Remove or document `/integrations/telegram/link`
7. ✅ Add Jobs handlers if needed
8. ✅ Add Admin handlers if needed

### Priority 3 (Polish)

9. ✅ Align HTTP status codes
10. ✅ Document response schemas in Swagger
11. ✅ Add aggregation parameter to history endpoint spec
12. ✅ Add save_snapshots field to Swagger if needed

---

## Summary Statistics

- **Critical Mismatches**: 3 (1 resolved)
- **Field Name Mismatches**: 7
- **Response Structure Differences**: 6
- **Missing Frontend Endpoints**: 16
- **Total Issues**: 32 (1 resolved)
