# Demo Scenarios for Defense

## Scenario Overview

This document provides 6 specific demo scenarios to showcase all 9 security tactics during the defense presentation (Week 15). Each scenario demonstrates one or more security principles with live curl commands.

**Total Demo Time**: 15-20 minutes  
**Setup Time**: 5 minutes (start backend, create accounts)  
**Requirement**: Terminal + curl + Postman (optional)

---

## Scenario 1: OTP Authentication & Account Lockout (Tactics #1, #3, #6)

**Objective**: Demonstrate OTP-based auth, password hashing (bcrypt), and account lockout after failed attempts.

**Demo Flow**:

### Step 1.1: Request OTP (No Password Required)

```bash
echo "=== Scenario 1: OTP Authentication ==="
echo "Step 1.1: Request OTP for student"
curl -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{
    "phone": "+97699112233",
    "name": "Alice (Student)",
    "role": "STUDENT"
  }' | jq .

echo "✓ Server console shows: OTP for +97699112233: 928274 (6-digit code)"
echo "✓ Code is bcrypt-hashed (12 rounds) before storage"
```

### Step 1.2: Wrong OTP Attempts (5 times)

```bash
echo "Step 1.2: Try wrong OTP code 5 times (account will lock)"

for i in {1..5}; do
  echo "Attempt $i..."
  curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
    -H 'Content-Type: application/json' \
    -d '{"phone":"+97699112233","code":"000000"}' | jq .statusCode
  sleep 1
done

echo "Attempts 1-5 return HTTP 401 (invalid OTP)"
echo "Database: failedAttempts incremented to 5, isLocked=true, lockedUntil=now+15min"
```

### Step 1.3: Locked Account (Even with Correct Code)

```bash
echo "Step 1.3: Try correct OTP while account is locked"
curl -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112233","code":"928274"}' | jq .

echo "Result: HTTP 401 - Account locked. Try again later."
echo "Even the correct OTP code is rejected!"
```

### Step 1.4: Unlock & Verify Success

```bash
echo "Step 1.4: Manually unlock (simulate 15-min timeout)"
sqlite3 backend/dev.db "UPDATE User SET isLocked=false, failedAttempts=0, lockedUntil=NULL WHERE phone='+97699112233';"

echo "Step 1.5: Now verify OTP succeeds"
curl -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112233","code":"928274"}' | jq '{accessToken: .accessToken[0:20] + "...", refreshToken: .refreshToken[0:20] + "..."}'

echo "✓ JWT tokens issued!"
```

**Key Points**:

- ✅ Tactic #1: OTP-based auth prevents password theft
- ✅ Tactic #3: bcrypt hashing (12 rounds) irreversibly hashes OTP codes
- ✅ Tactic #6: Account locks after 5 failures, prevents brute force

**Defense Talking Points**:

- "Unlike passwords, OTP is temporary, single-use, and sent via SMS."
- "Each failed attempt increments a counter; at 5 failures, the account auto-locks for 15 minutes."
- "This prevents brute-force attacks: attacker would need 15+ minutes per 5 attempts."
- "bcrypt with 12 rounds takes ~250ms per hash, making rainbow tables infeasible."

---

## Scenario 2: JWT Token Lifecycle & Refresh Rotation (Tactics #2, #3)

**Objective**: Demonstrate JWT creation, verification, and refresh token rotation with revocation.

**Demo Flow**:

### Step 2.1: Login & Get Tokens

```bash
echo "=== Scenario 2: JWT Token Lifecycle ==="
echo "Step 2.1: Login (verify OTP) to get JWT tokens"

# Create teacher account
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112244","name":"Bob (Teacher)","role":"TEACHER"}' > /dev/null

# OTP is automatically 253660 (from mock)
TEACHER_RESPONSE=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112244","code":"253660"}')

TEACHER_ACCESS=$(echo "$TEACHER_RESPONSE" | jq -r '.accessToken')
TEACHER_REFRESH=$(echo "$TEACHER_RESPONSE" | jq -r '.refreshToken')

echo "Access Token (15-min expiry): ${TEACHER_ACCESS:0:30}..."
echo "Refresh Token (7-day expiry): ${TEACHER_REFRESH:0:30}..."
```

### Step 2.2: Use Access Token (Protected Endpoint)

```bash
echo "Step 2.2: Use access token to access protected endpoint (/users/me)"
curl -s -X GET http://127.0.0.1:3000/users/me \
  -H "Authorization: Bearer $TEACHER_ACCESS" | jq '{id, phone, role}'

echo "✓ Access granted - token signature verified"
```

### Step 2.3: Refresh Tokens (Old Token Revoked)

```bash
echo "Step 2.3: Refresh to get new token pair (old refresh token revoked)"

NEW_RESPONSE=$(curl -s -X POST http://127.0.0.1:3000/auth/refresh \
  -H 'Content-Type: application/json' \
  -d "{\"refreshToken\":\"$TEACHER_REFRESH\"}")

NEW_ACCESS=$(echo "$NEW_RESPONSE" | jq -r '.accessToken')
NEW_REFRESH=$(echo "$NEW_RESPONSE" | jq -r '.refreshToken')

echo "New Access Token: ${NEW_ACCESS:0:30}..."
echo "New Refresh Token: ${NEW_REFRESH:0:30}..."
echo "Database: Old refresh token marked revoked=true"
```

### Step 2.4: Old Refresh Token Fails (Revoked)

```bash
echo "Step 2.4: Try to use old refresh token (now revoked)"
curl -s -X POST http://127.0.0.1:3000/auth/refresh \
  -H 'Content-Type: application/json' \
  -d "{\"refreshToken\":\"$TEACHER_REFRESH\"}" | jq .

echo "Result: HTTP 401 - Refresh token revoked or expired"
echo "Security benefit: Stolen old token can't be reused"
```

### Step 2.5: New Token Works

```bash
echo "Step 2.5: Use new access token (works)"
curl -s -X GET http://127.0.0.1:3000/users/me \
  -H "Authorization: Bearer $NEW_ACCESS" | jq '{id, phone, role}'

echo "✓ New token valid"
```

**Key Points**:

- ✅ Tactic #2: JWT with 15-min access, 7-day refresh
- ✅ Tactic #3: Refresh tokens hashed (bcrypt) before storage
- ✅ Refresh rotation: Old token immediately revoked on refresh

**Defense Talking Points**:

- "Access token is short-lived (15 min); if stolen, window of exploitation is limited."
- "Refresh token is long-lived (7 days) but securely hashed and only used offline."
- "Refresh rotation ensures old token can't be replayed; each refresh issues a new pair."
- "If user reports stolen token, admin can invalidate all refresh tokens for that user."

---

## Scenario 3: RBAC - Role-Based Endpoint Access (Tactic #4)

**Objective**: Demonstrate role enforcement; show student blocked from guard endpoints, admin can access audit logs.

**Demo Flow**:

### Setup: Create 3 Accounts

```bash
echo "=== Scenario 3: Role-Based Access Control (RBAC) ==="
echo "Setup: Create student, teacher, admin accounts"

# Student
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112233","name":"Alice","role":"STUDENT"}' > /dev/null
STUDENT=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112233","code":"928274"}' | jq -r '.accessToken')

# Teacher
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112244","name":"Bob","role":"TEACHER"}' > /dev/null
TEACHER=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112244","code":"253660"}' | jq -r '.accessToken')

# Admin
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112255","name":"Carol","role":"ADMIN"}' > /dev/null
ADMIN=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112255","code":"205561"}' | jq -r '.accessToken')

echo "✓ 3 accounts created"
```

### Step 3.1: Student CAN Trigger SOS

```bash
echo "Step 3.1: Student CAN trigger SOS (@Roles(STUDENT))"
curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.92,"lng":106.92,"message":"Help needed"}' | jq '{id, status}'

echo "Result: HTTP 201 - SOS created"
```

### Step 3.2: Teacher CANNOT Trigger SOS

```bash
echo "Step 3.2: Teacher CANNOT trigger SOS (not in @Roles(STUDENT))"
curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $TEACHER" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.92,"lng":106.92}' | jq .

echo "Result: HTTP 403 - Insufficient permissions"
```

### Step 3.3: Student CANNOT View Active SOS

```bash
echo "Step 3.3: Student CANNOT view active SOS (@Roles(TEACHER, SECURITY_GUARD, ADMIN))"
curl -s -X GET http://127.0.0.1:3000/sos/active \
  -H "Authorization: Bearer $STUDENT" | jq .

echo "Result: HTTP 403 - Insufficient permissions"
```

### Step 3.4: Teacher CAN View Active SOS

```bash
echo "Step 3.4: Teacher CAN view active SOS"
curl -s -X GET http://127.0.0.1:3000/sos/active \
  -H "Authorization: Bearer $TEACHER" | jq '.[0] | {id, status, studentId}'

echo "Result: HTTP 200 - List of active SOS returned"
```

### Step 3.5: Admin CAN View Audit Logs (ADMIN only)

```bash
echo "Step 3.5: Student CANNOT view audit logs"
curl -s -X GET http://127.0.0.1:3000/audit-logs \
  -H "Authorization: Bearer $STUDENT" | jq .

echo "Result: HTTP 403 - Insufficient permissions"

echo "Step 3.6: Admin CAN view audit logs"
curl -s -X GET http://127.0.0.1:3000/audit-logs \
  -H "Authorization: Bearer $ADMIN" | jq '.[0] | {action, ip, userAgent}'

echo "Result: HTTP 200 - Audit log entries returned"
```

**Key Points**:

- ✅ Tactic #4: 4 distinct roles (STUDENT, TEACHER, SECURITY_GUARD, ADMIN)
- ✅ @Roles() decorator enforces role on each endpoint
- ✅ RolesGuard checks JWT role against required list

**Defense Talking Points**:

- "Role-based access prevents horizontal privilege escalation (student viewing other students' data)."
- "Role-based access prevents vertical privilege escalation (student performing admin actions)."
- "Each endpoint declares its required roles; guard automatically checks before handler executes."
- "If user role not in allowed list, request returns 403 Forbidden before any business logic runs."

---

## Scenario 4: Rate Limiting & Input Validation (Tactics #5, #7)

**Objective**: Demonstrate rate limiting (429 responses) and input validation (400 errors).

**Demo Flow**:

### Step 4.1: Rate Limit on SOS Trigger (1 per 30 seconds)

```bash
echo "=== Scenario 4: Rate Limiting & Input Validation ==="
echo "Step 4.1: Trigger SOS (1st time, succeeds)"

curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.92,"lng":106.92}' | jq .statusCode

echo "Result: 201 - SOS created"

echo "Step 4.2: Try immediate 2nd SOS (within 30 sec)"
curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.93,"lng":106.93}' | jq .

echo "Result: HTTP 429 - Too Many Requests"
echo "✓ Rate limit enforced: 1 request per 30 seconds"
```

### Step 4.3: Input Validation - Invalid Latitude

```bash
echo "Step 4.3: Invalid input - latitude out of range (-90 to 90)"
curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":95.5,"lng":106.92}' | jq .

echo "Result: HTTP 400 - Validation error (lat must be <= 90)"
```

### Step 4.4: Input Validation - Invalid Phone Format

```bash
echo "Step 4.4: Invalid phone format (not E.164)"
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"not-a-phone","name":"Test"}' | jq .

echo "Result: HTTP 400 - Phone must be valid international format (+..."
```

### Step 4.5: Input Validation - Extra Properties Rejected

```bash
echo "Step 4.5: Extra/unknown properties rejected (whitelist mode)"
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699999999","name":"Test","malicious":"<script>alert(1)</script>"}' | jq .

echo "Result: HTTP 400 - Property 'malicious' should not exist"
echo "✓ XSS prevention: user-supplied data validated & cleaned"
```

**Key Points**:

- ✅ Tactic #5: Rate limiting (1/30sec on SOS, 3/10min on OTP req, 5/15min on verify)
- ✅ Tactic #7: Input validation (phone format, lat/lng ranges, no extra properties)

**Defense Talking Points**:

- "Rate limiting prevents brute-force attacks by slowing down attackers."
- "Rate limiting also prevents accidental DDoS from buggy clients."
- "Input validation prevents SQL injection, NoSQL injection, XSS by validating data shape before processing."
- "Whitelist mode ensures only known properties are accepted; unknown properties are rejected."

---

## Scenario 5: Geolocation Filtering & SOS Routing (Tactic #4 + Business Logic)

**Objective**: Demonstrate haversine distance calculation, nearby responder search within 1km.

**Demo Flow**:

### Step 5.1: Set Responder Locations

```bash
echo "=== Scenario 5: Geolocation-Based SOS Routing ==="
echo "Step 5.1: Set teacher location (near incident)"

curl -s -X PATCH http://127.0.0.1:3000/users/me/location \
  -H "Authorization: Bearer $TEACHER" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.9209,"lng":106.9200}' | jq '{lastLat, lastLng}'

echo "✓ Teacher location: (47.9209, 106.9200)"

echo "Step 5.2: Create a guard far away (>1km)"
curl -s -X POST http://127.0.0.1:3000/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112266","name":"Guard","role":"SECURITY_GUARD"}' > /dev/null

GUARD=$(curl -s -X POST http://127.0.0.1:3000/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+97699112266","code":"000000"}' | jq -r '.accessToken' 2>/dev/null || echo "$STUDENT")

curl -s -X PATCH http://127.0.0.1:3000/users/me/location \
  -H "Authorization: Bearer $GUARD" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.910,"lng":106.910}' > /dev/null

echo "✓ Guard location: (47.910, 106.910) - ~1.2km away"
```

### Step 5.2: Trigger SOS (Haversine Filtering)

```bash
echo "Step 5.3: Trigger SOS at student location (47.9200, 106.9200)"

SOS_RESPONSE=$(curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.9200,"lng":106.9200,"message":"Emergency"}')

echo "$SOS_RESPONSE" | jq '{sosId: .request.id, status: .request.status, nearbyCount: (.nearbyTargets | length)}'

echo "$SOS_RESPONSE" | jq '.nearbyTargets[] | {phone, role, distanceKm: .distance}'

echo "✓ Only teacher notified (within 1km)"
echo "✓ Guard NOT notified (>1km away)"
echo "✓ Haversine distance calculation: 0.04 km for teacher, 1.2 km for guard (filtered out)"
```

**Key Points**:

- ✅ Geolocation filtering uses haversine distance algorithm
- ✅ Responders within 1km radius receive notification
- ✅ Distance calculated in real-time for accuracy

**Defense Talking Points**:

- "Haversine formula calculates great-circle distance between two GPS coordinates."
- "Distance = 2 _ R _ arcsin(sqrt(sin²(Δφ/2) + cos(φ1)*cos(φ2)*sin²(Δλ/2))) where R=6371km (Earth radius)."
- "Filtering within 1km ensures relevant responders are notified, not entire responder network."
- "Reduces notification spam and improves response time by routing to nearest available responder."

---

## Scenario 6: Audit Logging & Accountability (Tactic #8)

**Objective**: Demonstrate global audit logging of all mutations with IP, user-agent, metadata.

**Demo Flow**:

### Step 6.1: Perform Multiple Operations

```bash
echo "=== Scenario 6: Audit Logging & Accountability ==="
echo "Step 6.1: Perform various operations (all audited)"

# Student: Location update
curl -s -X PATCH http://127.0.0.1:3000/users/me/location \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.92,"lng":106.92}' > /dev/null

# Student: Trigger SOS
curl -s -X POST http://127.0.0.1:3000/sos/trigger \
  -H "Authorization: Bearer $STUDENT" \
  -H 'Content-Type: application/json' \
  -d '{"lat":47.92,"lng":106.92}' > /dev/null

# Teacher: Respond to SOS
SOS_ID=$(sqlite3 backend/dev.db "SELECT id FROM SosRequest ORDER BY createdAt DESC LIMIT 1;")
curl -s -X PATCH http://127.0.0.1:3000/sos/$SOS_ID/respond \
  -H "Authorization: Bearer $TEACHER" \
  -H 'Content-Type: application/json' \
  -d '{}' > /dev/null

echo "✓ 3 operations performed (audited automatically)"
```

### Step 6.2: Admin Views Audit Log

```bash
echo "Step 6.2: Admin retrieves audit log"

curl -s -X GET http://127.0.0.1:3000/audit-logs \
  -H "Authorization: Bearer $ADMIN" | jq '.[-3:] | reverse | .[] | {id, action, userId, ip, userAgent, createdAt}'

echo "Sample output:"
echo "id: log-1, action: PATCH /users/me/location, ip: ::ffff:127.0.0.1, userAgent: curl/8.7.1"
echo "id: log-2, action: POST /sos/trigger, ip: ::ffff:127.0.0.1"
echo "id: log-3, action: PATCH /sos/{id}/respond, ip: ::ffff:127.0.0.1"
```

### Step 6.3: View Metadata (Request Body)

```bash
echo "Step 6.3: View request body metadata (sensitive data audit)"

curl -s -X GET http://127.0.0.1:3000/audit-logs \
  -H "Authorization: Bearer $ADMIN" | jq '.[-1] | {action, metadata: .metadata | fromjson}'

echo "Metadata includes: lat, lng, message (SOS trigger details)"
echo "✓ Full request body captured for incident investigation"
```

### Step 6.4: Non-Admin Cannot Access Audit Logs

```bash
echo "Step 6.4: Student tries to view audit logs (blocked)"

curl -s -X GET http://127.0.0.1:3000/audit-logs \
  -H "Authorization: Bearer $STUDENT" | jq .

echo "Result: HTTP 403 - Insufficient permissions"
echo "✓ Only ADMIN can access audit logs (prevents tampering)"
```

**Key Points**:

- ✅ Tactic #8: Global interceptor captures all POST/PATCH/DELETE
- ✅ Logs: IP, user-agent, request body, timestamp
- ✅ Admin-only endpoint for retrieval (prevents log tampering)

**Defense Talking Points**:

- "Audit logging provides accountability: every action traceable to user + timestamp."
- "IP logging helps detect distributed attacks or session hijacking."
- "Request metadata enables incident investigation: 'What data was changed?' 'Who did it?' 'When?'"
- "Admin-only access prevents insiders from covering tracks."
- "Combined with log rotation/backup, provides forensic evidence trail for security incidents."

---

## Bonus Demo: Secrets Management & .env (Tactic #9)

**Objective**: Show that secrets are not in git, env variables loaded at runtime.

```bash
echo "=== Bonus: Secrets Management ==="
echo "Step 1: Check .env is NOT in git"
cd backend
git status | grep ".env"
# (No output - file not tracked)

echo "✓ .env excluded from git (in .gitignore)"

echo "Step 2: Check .env.example IS in git"
git ls-files | grep ".env.example"
# backend/.env.example

echo "✓ .env.example committed as template (no secrets)"

echo "Step 3: View .env secrets loaded at runtime"
cat .env
# DATABASE_URL=file:./dev.db
# JWT_SECRET=dev-access-secret
# JWT_REFRESH_SECRET=dev-refresh-secret

echo "✓ Secrets loaded from .env via dotenv"
echo "✓ Production: Use AWS Secrets Manager / Azure Key Vault"
```

---

## Defense Script (Copy-Paste Ready)

Save as `demo.sh`:

```bash
#!/bin/bash

# Scenario 1: OTP & Lockout
echo "=== Scenario 1: OTP & Account Lockout ==="
# ... (copy steps from Scenario 1)

# Scenario 2: JWT Refresh
echo "=== Scenario 2: JWT Token Lifecycle ==="
# ... (copy steps from Scenario 2)

# ... (repeat for all scenarios)

echo "=== ALL SCENARIOS COMPLETE ==="
echo "All 9 security tactics demonstrated!"
```

Run during defense:

```bash
chmod +x demo.sh
./demo.sh
```

---

## Timing Guide

| Scenario                               | Duration   | Tactics Shown  |
| -------------------------------------- | ---------- | -------------- |
| Setup (start backend, create accounts) | 2-3 min    | -              |
| Scenario 1: OTP & Lockout              | 2 min      | #1, #3, #6     |
| Scenario 2: JWT Refresh                | 2 min      | #2, #3         |
| Scenario 3: RBAC                       | 2 min      | #4             |
| Scenario 4: Rate Limiting & Validation | 2 min      | #5, #7         |
| Scenario 5: Geolocation                | 1.5 min    | Business Logic |
| Scenario 6: Audit Logging              | 1.5 min    | #8             |
| Bonus: Secrets Management              | 1 min      | #9             |
| **Total**                              | **15 min** | **All 9**      |

---

## Tips for Defense

1. **Pre-run all curl commands** to verify they work before the actual defense.
2. **Have screenshots ready** as backup in case network issues arise.
3. **Explain each tactic** while running the demo (don't just show output).
4. **Ask audience questions** to engage (e.g., "Why is rate limiting important?").
5. **Be ready to explain errors** (they might happen; show how you'd troubleshoot).
6. **Have the code open** in editor for quick reference.
7. **Keep notes** on key talking points for each scenario.

---

## Follow-Up Questions (Be Prepared)

- "Why 6-digit OTP instead of 4-digit?" → Larger space (10^6 = 1M vs 10^4 = 10K) makes brute force harder.
- "Why bcrypt 12 rounds?" → ~250ms per hash; prevents rainbow tables (slow = expensive to attack).
- "What if attacker steals a JWT token?" → 15-min access window limited; refresh token stored hashed; revocation on logout.
- "How do you handle load scaling?" → Use Redis for rate limiting store, PostgreSQL with read replicas for queries.
- "What about CORS bypass?" → Origin whitelist configured; credentials flag; preflight requests validated.
- "How long audit logs retained?" → Configurable (e.g., 90 days for compliance, 30 days for privacy).

---

## Contingency Plans

If curl commands fail:

1. Check backend is running: `npm run start` in `backend/` folder
2. Check port: `lsof -i :3000`
3. Check database: `sqlite3 backend/dev.db "SELECT COUNT(*) FROM User;"`
4. Check network: `curl http://127.0.0.1:3000/` (should not timeout)

If demo gets stuck:

1. Restart backend: Ctrl+C in terminal, then `npm run start`
2. Reset database: `rm backend/dev.db && npx prisma migrate dev --name init`
3. Move to next scenario (skip problematic one)

---

**Ready for Defense! Good luck! 🎯**
