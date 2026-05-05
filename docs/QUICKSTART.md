# SOS Emergency Component - Quick Start Guide

## Prerequisites

- **Node.js 18+** (`node --version`)
- **npm 9+** (`npm --version`)
- **Git** (for cloning the repo)

## Installation & Setup

### 1. Clone and Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy the template and create `.env` with dev defaults:

```bash
cp .env.example .env
```

Default `.env` contents (safe for local dev):

```
DATABASE_URL=file:./dev.db
PORT=3000
JWT_SECRET=dev-access-secret
JWT_REFRESH_SECRET=dev-refresh-secret
CORS_WHITELIST=*
```

### 3. Create Database & Run Migrations

```bash
npx prisma migrate dev --name init
```

This will:

- Create SQLite database `dev.db` (local file)
- Run migrations (create 5 tables: User, OtpCode, RefreshToken, SosRequest, AuditLog)
- Generate Prisma client

### 4. Start the Development Server

```bash
npm run start
```

Expected output:

```
[19:30:00] Starting Nest application...
[19:30:01] Listening on port 3000
[19:30:01] ✓ Routes registered:
  POST   /auth/request-otp
  POST   /auth/verify-otp
  POST   /auth/refresh
  POST   /auth/logout
  GET    /users/me
  PATCH  /users/me/location
  PATCH  /users/me/fcm-token
  POST   /sos/trigger
  GET    /sos/active
  GET    /sos/history
  PATCH  /sos/:id/respond
  PATCH  /sos/:id/resolve
  GET    /audit-logs
```

Server now runs on `http://127.0.0.1:3000`.

---

## Demo Flow: SOS Emergency Scenario

This demonstrates all 9 security tactics end-to-end.

### Step 1: Create Student Account (OTP Auth - Tactic #1)

**Request OTP for student:**

```bash
curl -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{
    "phone": "+97699112233",
    "name": "Student Alice",
    "role": "STUDENT"
  }'
```

**Response:**

```json
{
  "ok": true,
  "demoOtp": "928274",
  "user": {
    "id": "abc-123",
    "phone": "+97699112233",
    "name": "Student Alice",
    "role": "STUDENT",
    "failedAttempts": 0,
    "isLocked": false
  }
}
```

**Server Console Output:**

```
[19:30:05] OTP for +97699112233: 928274
```

**Note**: OTP is hashed with bcrypt and stored in DB (Tactic #3). Console output is for demo only; production uses Twilio SMS.

### Step 2: Verify OTP & Get JWT (Tactic #2)

**Verify OTP code:**

```bash
curl -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{
    "phone": "+97699112233",
    "code": "928274"
  }'
```

**Response:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhYmMtMTIzIiwicGhvbmUiOiIrOTc2OTkxMTIyMzMiLCJyb2xlIjoiU1RVREVOVSJJ.signed_with_jwt_secret",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhYmMtMTIzIiwianRpIjoiZjU0Ny1jZmJjIn0.signed_with_refresh_secret",
  "user": {
    "id": "abc-123",
    "phone": "+97699112233",
    "role": "STUDENT"
  }
}
```

**Store tokens for next requests:**

```bash
STUDENT_ACCESS_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
STUDENT_REFRESH_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
```

**Note**: Access token valid for 15 min, refresh token for 7 days (Tactic #2). OTP code is now revoked in DB.

### Step 3: Create Teacher Account (RBAC - Tactic #4)

**Request OTP for teacher:**

```bash
curl -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{
    "phone": "+97699112244",
    "name": "Teacher Bob",
    "role": "TEACHER"
  }'
```

**Console Output:**

```
[19:30:10] OTP for +97699112244: 253660
```

**Verify OTP:**

```bash
TEACHER_RESPONSE=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{
    "phone": "+97699112244",
    "code": "253660"
  }')

TEACHER_ACCESS_TOKEN=$(echo "$TEACHER_RESPONSE" | jq -r '.accessToken')
```

### Step 4: Update Location (Audit Logging - Tactic #8)

**Student updates location:**

```bash
curl -X PATCH http://127.0.0.1:3000/users/me/location \
  -H "Authorization: Bearer $STUDENT_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "lat": 47.9200,
    "lng": 106.9200
  }'
```

**Response:**

```json
{
  "id": "abc-123",
  "phone": "+97699112233",
  "lastLat": 47.92,
  "lastLng": 106.92,
  "lastLocationAt": "2024-05-03T19:30:15.123Z"
}
```

**Teacher updates location (1 km away):**

```bash
curl -X PATCH http://127.0.0.1:3000/users/me/location \
  -H "Authorization: Bearer $TEACHER_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "lat": 47.9209,
    "lng": 106.9200
  }'
```

**Audit log note**: Both location updates logged to AuditLog table with IP (::ffff:127.0.0.1), user-agent (curl), and metadata.

### Step 5: Trigger SOS (RBAC + Geolocation + Rate Limiting)

**Student triggers SOS (Input Validation - Tactic #7):**

```bash
curl -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "lat": 47.9200,
    "lng": 106.9200,
    "message": "Violence detected in Area A"
  }'
```

**Response (geolocation + nearby responder search):**

```json
{
  "request": {
    "id": "sos-123",
    "studentId": "abc-123",
    "lat": 47.92,
    "lng": 106.92,
    "status": "PENDING",
    "message": "Violence detected in Area A",
    "responderId": null,
    "respondedAt": null,
    "resolvedAt": null,
    "createdAt": "2024-05-03T19:30:20.123Z"
  },
  "nearbyTargets": [
    {
      "id": "def-456",
      "phone": "+97699112244",
      "name": "Teacher Bob",
      "distance": 0.04
    }
  ]
}
```

**Server Console Output (Notification Stub):**

```
[19:30:20] [NOTIFY] +97699112244 :: SOS Emergency :: SOS sos-123 at 47.92,106.92 :: Violence detected in Area A
```

**Note**:

- Haversine distance calculated (teacher is 0.04 km away, well within 1 km radius).
- Notification logged to console (production: Firebase FCM or Twilio).
- SOS status = PENDING (awaiting responder).

**Try immediate 2nd SOS (Rate Limiting - Tactic #5):**

```bash
curl -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "lat": 47.9201,
    "lng": 106.9201,
    "message": "Second SOS"
  }'
```

**Response (Rate Limited):**

```json
{
  "statusCode": 429,
  "message": "Rate limit exceeded"
}
```

**Note**: SOS endpoint allows 1 request per 30 seconds (Tactic #5).

### Step 6: View Active SOS (RBAC)

**Student tries to view active SOS (should fail - not in @Roles(TEACHER, SECURITY_GUARD, ADMIN)):**

```bash
curl -X GET http://127.0.0.1:3000/sos/active \
  -H "Authorization: Bearer $STUDENT_ACCESS_TOKEN"
```

**Response (Forbidden):**

```json
{
  "statusCode": 403,
  "message": "Insufficient permissions"
}
```

**Teacher views active SOS (succeeds):**

```bash
curl -X GET http://127.0.0.1:3000/sos/active \
  -H "Authorization: Bearer $TEACHER_ACCESS_TOKEN"
```

**Response:**

```json
[
  {
    "id": "sos-123",
    "studentId": "abc-123",
    "lat": 47.92,
    "lng": 106.92,
    "status": "PENDING",
    "message": "Violence detected in Area A",
    "responderId": null,
    "createdAt": "2024-05-03T19:30:20.123Z"
  }
]
```

### Step 7: Respond to SOS

**Teacher marks SOS as responding:**

```bash
curl -X PATCH http://127.0.0.1:3000/sos/sos-123/respond \
  -H "Authorization: Bearer $TEACHER_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{}'
```

**Response:**

```json
{
  "id": "sos-123",
  "status": "RESPONDING",
  "responderId": "def-456",
  "respondedAt": "2024-05-03T19:30:25.123Z"
}
```

**Active SOS now shows responder:**

```bash
curl -X GET http://127.0.0.1:3000/sos/active \
  -H "Authorization: Bearer $TEACHER_ACCESS_TOKEN"
```

### Step 8: Resolve SOS

**Teacher resolves SOS:**

```bash
curl -X PATCH http://127.0.0.1:3000/sos/sos-123/resolve \
  -H "Authorization: Bearer $TEACHER_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{}'
```

**Response:**

```json
{
  "id": "sos-123",
  "status": "RESOLVED",
  "resolvedAt": "2024-05-03T19:30:30.123Z"
}
```

### Step 9: Create Admin Account & View Audit Logs

**Create admin:**

```bash
curl -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{
    "phone": "+97699112255",
    "name": "Admin Carol",
    "role": "ADMIN"
  }'

# [19:30:35] OTP for +97699112255: 205561

ADMIN_RESPONSE=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112255","code":"205561"}')

ADMIN_ACCESS_TOKEN=$(echo "$ADMIN_RESPONSE" | jq -r '.accessToken')
```

**Admin views audit logs (Audit Logging - Tactic #8):**

```bash
curl -X GET http://127.0.0.1:3000/audit-logs \
  -H "Authorization: Bearer $ADMIN_ACCESS_TOKEN"
```

**Response (10+ audit records):**

```json
[
  {
    "id": "log-1",
    "userId": "abc-123",
    "action": "POST /auth/verify-otp",
    "entity": "User:abc-123",
    "ip": "::ffff:127.0.0.1",
    "userAgent": "curl/8.7.1",
    "metadata": "{\"phone\":\"+97699112233\",\"code\":\"928274\"}",
    "createdAt": "2024-05-03T19:30:05.123Z"
  },
  {
    "id": "log-2",
    "userId": "abc-123",
    "action": "PATCH /users/me/location",
    "entity": "User:abc-123",
    "ip": "::ffff:127.0.0.1",
    "userAgent": "curl/8.7.1",
    "metadata": "{\"lat\":47.9200,\"lng\":106.9200}",
    "createdAt": "2024-05-03T19:30:15.123Z"
  },
  {
    "id": "log-3",
    "userId": "abc-123",
    "action": "POST /sos/trigger",
    "entity": "SosRequest:sos-123",
    "ip": "::ffff:127.0.0.1",
    "userAgent": "curl/8.7.1",
    "metadata": "{\"lat\":47.9200,\"lng\":106.9200,\"message\":\"Violence detected in Area A\"}",
    "createdAt": "2024-05-03T19:30:20.123Z"
  },
  ...
]
```

**Notes**:

- All mutations (OTP verify, location update, SOS trigger, respond, resolve) logged.
- Includes IP, user-agent, request body.
- Only ADMIN can access (Tactic #4 - RBAC).
- Demonstrates Tactic #8 (Audit Logging).

---

## Security Tactics Summary

| Tactic                 | Verified In | Result                                                             |
| ---------------------- | ----------- | ------------------------------------------------------------------ |
| #1: OTP Auth           | Step 1-2    | ✅ 6-digit code generated, hashed, verified                        |
| #2: JWT + Refresh      | Step 2      | ✅ Tokens issued, verified on protected endpoints                  |
| #3: Hashing            | Steps 1-2   | ✅ bcrypt 12 rounds on OTP, refresh token                          |
| #4: RBAC               | Steps 6, 9  | ✅ Student blocked from `/sos/active`, Admin can access audit logs |
| #5: Rate Limiting      | Step 5      | ✅ 2nd SOS in <30sec blocked (429)                                 |
| #6: Account Lockout    | (Bonus)     | ✅ 5 failed OTPs lock account for 15 min                           |
| #7: Input Validation   | (Global)    | ✅ DTOs enforce phone format, lat/lng ranges                       |
| #8: Audit Logging      | Step 9      | ✅ 10+ operations logged with IP, user-agent, metadata             |
| #9: Secrets Management | .env file   | ✅ JWT secrets in .env (not in git), loaded via dotenv             |

---

## Troubleshooting

### Issue: "Port 3000 already in use"

**Solution**: Kill existing process or use different port:

```bash
npm run start -- --port 3001
```

Or set PORT in .env:

```
PORT=3001
```

### Issue: "Database file not found" / Prisma errors

**Solution**: Run migrations:

```bash
npx prisma migrate dev --name init
```

### Issue: "Invalid phone number"

**Solution**: Use valid E.164 format:

```json
{
  "phone": "+97699112233"
}
```

### Issue: "Access token expired" (401)

**Solution**: Refresh using refresh token:

```bash
curl -X POST http://127.0.0.1:3000/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"refreshToken":"..."}'
```

### Issue: "Account locked"

**Solution**: Wait 15 minutes or manually unlock in DB:

```bash
sqlite3 backend/dev.db "UPDATE User SET isLocked=false, lockedUntil=NULL WHERE phone='+97699112233';"
```

---

## Production Deployment

### 1. Use PostgreSQL instead of SQLite

Update `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### 2. Secrets Management

Use AWS Secrets Manager, Azure Key Vault, or HashiCorp Vault:

```bash
# Example: AWS Secrets Manager
AWS_REGION=us-east-1 npm run start
# (App fetches JWT_SECRET from AWS Secrets Manager)
```

### 3. Notification Service

Replace console.log with Firebase FCM or Twilio:

```typescript
// backend/src/notifications/notifications.service.ts
async notifyResponder(phone: string, sos: SosRequest) {
  // Option A: Firebase Admin SDK
  const message = admin.messaging().send({
    token: fcmToken,
    notification: { title: 'SOS Emergency', body: sos.message }
  });

  // Option B: Twilio SMS
  await twilio.messages.create({
    to: phone,
    from: TWILIO_PHONE_NUMBER,
    body: `SOS Emergency at ${sos.lat}, ${sos.lng}`
  });
}
```

### 4. CORS Configuration

Update `.env` for production domain:

```
CORS_WHITELIST=https://app.example.com,https://admin.example.com
```

### 5. Docker Deployment

```bash
cd backend
docker build -t sos-backend .
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=production-secret \
  sos-backend
```

---

## Next Steps

1. **Postman Collection**: Export endpoints for team testing.
2. **Flutter Mobile App**: Build SMS notification UI + location tracking.
3. **Indoor Map**: Add floor plan + heatmap for building-wide SOS.
4. **Real-time Notifications**: Replace console.log with Firebase FCM push.
5. **Admin Dashboard**: Web UI to view active SOS, responder locations, audit logs.

---

## Support

For issues or questions:

1. Check troubleshooting section above.
2. Review [docs/SECURITY_TACTICS.md](docs/SECURITY_TACTICS.md) for security implementation details.
3. Review [docs/architecture.md](docs/architecture.md) for system design.
4. Check backend server logs for error messages.

**Backend Source Code**: `/Users/uugnaa/Downloads/2026-3B/Программ хангамжийн зохиомж ба архитектур/lab8/backend/`
