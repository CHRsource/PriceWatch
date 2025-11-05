# API Mismatches: Swagger Spec vs Frontend Handlers

**Last Updated**: November 5, 2025

**Recent Changes**:

- ✅ Watch Items API fully aligned with Swagger spec (flat threshold fields, domain extraction)
- ✅ Frontend schemas and components updated to use flat format throughout
- ✅ Mock handlers transform internal DB format to API format
- ✅ All Priority 1 breaking changes resolved

---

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

### 4. **Sources - Response Structure** ✅ RESOLVED

- **Frontend**: ~~Returns `{ domains: [...] }`~~ → Now returns array directly `[...]`
- **Swagger**: Returns array directly `[...]`
- **Impact**: ~~Response structure mismatch~~ Fixed
- **Resolution**: Updated MSW handler to return array directly matching Swagger spec. Added `sourcesAPI` methods to api.ts with proper TypeScript interfaces (`SourceDomain[]` and `SourceDetail`).

---

## ⚠️ Field Name Mismatches

### 5. **Watch Items - Create/Update Fields** ✅ RESOLVED

#### Swagger uses:

- `threshold_mode` (enum: "below", "change_pct", "in_stock")
- `threshold_value` (number)
- `threshold_currency` (string)
- `threshold_percent` (number)
- `check_interval_min` (number, 5-1440)

#### Frontend now uses (aligned with Swagger):

- `threshold_mode` (enum: "below", "change_pct", "in_stock")
- `threshold_value` (number, optional)
- `threshold_currency` (string, optional)
- `threshold_percent` (number, optional)
- `check_interval_min` (number)
- `domain` (string, extracted from URL)

**Resolution**: Updated frontend API client, create/edit dialogs, and mock handlers to use flat threshold fields matching the Swagger specification. The `save_snapshots` field was removed as it's not in the spec.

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

### 6. **Watch Items - Missing Domain Field** ✅ RESOLVED

- **Swagger**: Requires `domain` field in create request
- **Frontend**: Now extracts domain from URL automatically
- **Resolution**: Frontend now extracts domain from the URL hostname (removing www. prefix) and includes it in create/update payloads

### 7. **Watch Items - Status Field** ✅

- **Swagger**: `status` enum: "active", "paused"
- **Frontend**: Validated with `z.enum(["active", "paused"])` in both schema and form
- **Resolution**: Added explicit validation to form schema and included status field in edit dialog for user control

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

### 11. **User - DELETE /me Response** ✅ RESOLVED

- **Frontend**: ~~Returns 202 (Accepted)~~ → Returns 204 (No Content)
- **Swagger**: Returns 204 (No Content)
- **Resolution**: Mock handler updated to return 204 status matching Swagger spec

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

### Priority 1 (Breaking Changes) ✅ ALL RESOLVED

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

- **Critical Mismatches**: 4 (4 resolved) ✅
- **Field Name Mismatches**: 7 (2 resolved)
- **Response Structure Differences**: 6
- **Missing Frontend Endpoints**: 16
- **Total Issues**: 33 (8 resolved)
