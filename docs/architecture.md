# SOS Emergency Component Architecture

## System Overview

The SOS Emergency Component is part of a violence-detection system. It enables students in areas without camera coverage to send emergency requests, which are routed to nearby security personnel and teachers via push notifications.

### Actors

- **Student:** Sends SOS request with GPS location
- **Security Guard / Teacher:** Receives notification, responds to incident, marks as resolved
- **Admin:** Audits all actions for accountability

### Core Flow

1. **Student OTP + Auth** → JWT tokens
2. **Student Location Sync** → Backend stores current GPS
3. **Student SOS Trigger** → 1km radius search for responders → push notifications (console in dev)
4. **Guard Response** → Status changes PENDING → RESPONDING → RESOLVED
5. **Audit Trail** → All mutations logged to database

## Architecture Layers

```
┌────────────────┐
│   Browser      │  (Postman for demo)
│   Mobile App   │  (Flutter - future)
└────────┬───────┘
         │ HTTPS/REST
         ▼
┌──────────────────────────────────────────────┐
│        NestJS Application (Port 3000)         │
├──────────────────────────────────────────────┤
│  ▸ helmet() - XSS/clickjacking headers       │
│  ▸ CORS whitelist - origin control           │
│  ▸ ValidationPipe - DTO whitelist mode       │
│  ▸ ThrottlerGuard - global rate limiting     │
│  ▸ AuditInterceptor - mutation logging       │
├──────────────────────────────────────────────┤
│  Modules:                                     │
│  ▸ AuthModule - OTP, JWT, refresh            │
│  ▸ UsersModule - profile, location, FCM      │
│  ▸ SosModule - trigger, respond, resolve     │
│  ▸ AuditModule - audit logs, admin endpoint  │
├──────────────────────────────────────────────┤
│  Services:                                    │
│  ▸ OtpService - 6-digit code, bcrypt hash    │
│  ▸ AuthService - JWT issuing, refresh rotate │
│  ▸ SosService - haversine geo, status flow   │
│  ▸ AuditService - log storage & retrieval    │
│  ▸ NotificationsService - FCM/console stub   │
└────────┬───────────────────────────────────┬─┘
         │ Prisma ORM                        │
         ▼                                   ▼
    ┌─────────────────┐        ┌──────────────────────┐
    │   SQLite Dev    │        │   PostgreSQL Prod    │
    │    (dev.db)     │        │   (Docker Compose)   │
    └─────────────────┘        └──────────────────────┘

       Tables: User, OtpCode, RefreshToken, SosRequest, AuditLog
```

## Security Model

### Token Flow

```
1. Student: POST /auth/request-otp {phone}
   → Backend: Generate 6-digit OTP, hash with bcrypt, store in DB, console.log for demo

2. Student: POST /auth/verify-otp {phone, code}
   → Backend: bcrypt.compare(code, stored_hash)
   → If match: issue JWT tokens, revoke OTP record
   → On error (5 times): set user.isLocked=true, user.lockedUntil=now+15min

3. Student: Bearer token → protected endpoint
   → JwtAuthGuard: verify token signature + exp
   → RolesGuard: check user.role against @Roles() decorator
   → Proceed to handler or return 403

4. Student: POST /auth/refresh {refreshToken}
   → Backend: bcrypt.compare(token, token_hash)
   → If match: update old token to revoked=true, issue new pair
   → Any holder of old token gets 401 (revoked)

5. Student: POST /auth/logout {refreshToken}
   → Backend: revoke this specific refresh token
   → Previous access tokens still valid until exp; new refresh needed
```

### Geographic Logic

```
SOS trigger at (47.9200, 106.9200):

1. Query all users with role IN [TEACHER, SECURITY_GUARD, ADMIN]
   AND lastLat IS NOT NULL AND lastLng IS NOT NULL

2. For each user, calculate haversine(
     centerLat=47.9200, centerLng=106.9200,
     userLat=user.lastLat, userLng=user.lastLng
   )

3. Filter distance <= 1km

4. Sort by distance ascending

5. Notify top 5 nearest responders
   → Console: "[NOTIFY] +97699112244 :: SOS Emergency :: SOS <id> at 47.92,106.92 :: <msg>"
   → Future: Firebase FCM push to fcmToken

6. Store in SosRequest table with:
   - status: PENDING (awaiting first responder)
   - responderId: null (no one responding yet)
   - nearbyTargets: [{ id, phone, distance }] (for audit)
```

## Database Schema

### User

```
id: uuid (primary key)
phone: string (unique)
passwordHash: string (bcrypt 12-round, random UUID)
name: string
role: string (STUDENT | TEACHER | SECURITY_GUARD | ADMIN)
fcmToken: string? (mobile push token)
lastLat, lastLng: float? (last known position)
lastLocationAt: datetime?
failedAttempts: int (incremented on failed OTP verify)
isLocked: boolean (true if failedAttempts >= 5)
lockedUntil: datetime? (auto-unlock after 15 min)
createdAt: datetime
```

### OtpCode

```
id: uuid
userId: uuid (foreign key → User.id)
codeHash: string (bcrypt hash of 6-digit code)
expiresAt: datetime (now + 5 min)
used: boolean (set to true after successful verify)
createdAt: datetime
```

### RefreshToken

```
id: uuid
userId: uuid (foreign key → User.id)
tokenHash: string (bcrypt hash of JWT)
expiresAt: datetime (now + 7 days)
revoked: boolean (set true on logout or refresh rotation)
createdAt: datetime
```

### SosRequest

```
id: uuid
studentId: uuid (foreign key → User.id)
lat, lng: float (incident location)
status: string (PENDING | RESPONDING | RESOLVED | CANCELLED)
message: string? (optional incident description)
responderId: uuid? (which guard/teacher is responding)
respondedAt: datetime?
resolvedAt: datetime?
createdAt: datetime
```

### AuditLog

```
id: uuid
userId: uuid? (who made the action; null if auth not yet verified)
action: string (POST /auth/verify-otp, PATCH /users/me/location, etc.)
entity: string? (affected resource, e.g. SosRequest:abc-123)
ip: string? (client IP address)
userAgent: string? (HTTP User-Agent header)
metadata: string (JSON stringified {body, params, ...})
createdAt: datetime
```

## Endpoint Security Matrix

| Endpoint                  | Public | JWT | Role                | Throttle | Audit |
| ------------------------- | ------ | --- | ------------------- | -------- | ----- |
| POST /auth/request-otp    | ✓      | ✗   | Any                 | 3/10min  | ✓     |
| POST /auth/verify-otp     | ✓      | ✗   | Any                 | 5/15min  | ✓     |
| POST /auth/refresh        | ✓      | ✗   | Any                 | Global   | ✓     |
| POST /auth/logout         | ✓      | ✗   | Any                 | Global   | ✓     |
| GET /users/me             | ✗      | ✓   | Any                 | Global   | ✗     |
| PATCH /users/me/location  | ✗      | ✓   | Any                 | Global   | ✓     |
| PATCH /users/me/fcm-token | ✗      | ✓   | Any                 | Global   | ✓     |
| POST /sos/trigger         | ✗      | ✓   | STUDENT             | 1/30sec  | ✓     |
| GET /sos/active           | ✗      | ✓   | GUARD/TEACHER/ADMIN | Global   | ✗     |
| GET /sos/history          | ✗      | ✓   | Any                 | Global   | ✗     |
| PATCH /sos/:id/respond    | ✗      | ✓   | GUARD/TEACHER/ADMIN | Global   | ✓     |
| PATCH /sos/:id/resolve    | ✗      | ✓   | GUARD/TEACHER/ADMIN | Global   | ✓     |
| GET /audit-logs           | ✗      | ✓   | ADMIN               | Global   | ✗     |

**Throttle:** "Global" = 30 reqs/60 sec (default); specific rates override.
**Audit:** ✓ = logged on mutation; ✗ = read-only, not logged.

## Error Handling

### Common HTTP Status Codes

- **200 OK** - Success
- **400 Bad Request** - Validation error (invalid lat/lng, bad phone format, etc.)
- **401 Unauthorized** - Missing/invalid JWT, expired token, OTP verification failed
- **403 Forbidden** - JWT valid but user role doesn't match @Roles() decorator
- **404 Not Found** - Resource not found (SOS ID doesn't exist)
- **429 Too Many Requests** - Rate limit exceeded
- **500 Internal Server Error** - Unexpected error

### Example Error Response

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "lat",
      "message": "Latitude must be a number between -90 and 90"
    }
  ]
}
```
