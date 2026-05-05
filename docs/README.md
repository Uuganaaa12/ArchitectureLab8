# SOS Emergency Component - Complete Documentation

## Project Overview

The **SOS Emergency Component** is a backend system designed for violence detection and emergency response on campus. When students in areas without camera coverage experience threats, they can send SOS requests via phone, which are:

1. **Authenticated** via OTP (no password needed)
2. **Routed** to nearby security personnel using GPS
3. **Tracked** through response lifecycle (pending → responding → resolved)
4. **Audited** for accountability and incident investigation

**Team Size**: 6 members  
**Delivery**: 2-week sprint (Week 13-14)  
**Defense**: Week 15  
**Tech Stack**: NestJS + TypeScript + Prisma + SQLite (dev) / PostgreSQL (prod)

---

## Key Features

### 1. OTP-Based Authentication

- No passwords required
- 6-digit OTP via SMS (console log in dev)
- 5-minute expiry, bcrypt hashed, single-use
- Account lockout after 5 failed attempts (15-minute cooldown)

### 2. Session Management

- JWT access token (15-minute expiry)
- Refresh token (7-day expiry)
- Token rotation: refreshing revokes old token
- Logout support (revoke specific refresh token)

### 3. Role-Based Access Control

- **STUDENT**: Can trigger SOS requests
- **TEACHER**: Can view active SOS, respond, resolve
- **SECURITY_GUARD**: Can view active SOS, respond, resolve
- **ADMIN**: Can view audit logs, manage system

### 4. Geolocation-Based Routing

- Students provide GPS coordinates (lat, lng)
- Backend calculates nearby responders (haversine distance)
- Responders within 1 km radius notified
- Distance calculated in real-time for accuracy

### 5. Request Lifecycle Management

- **PENDING**: SOS created, waiting for response
- **RESPONDING**: First responder accepted
- **RESOLVED**: Incident handled
- **CANCELLED**: Student cancelled before response

### 6. Comprehensive Audit Logging

- All mutations logged (POST, PATCH, DELETE)
- Captures: IP address, user-agent, request body, timestamp
- Admin-only retrieval
- Enables incident investigation & accountability

### 7. Input Validation & Security Headers

- Phone number format validation (E.164)
- Coordinates validation (lat -90 to 90, lng -180 to 180)
- Role enum validation
- Helmet middleware for XSS/clickjacking protection
- CORS whitelist configurable

### 8. Rate Limiting

- OTP request: 3 per 10 minutes
- OTP verify: 5 per 15 minutes
- SOS trigger: 1 per 30 seconds
- Global default: 30 requests per 60 seconds

### 9. Secrets Management

- Environment variables via `.env` (not in git)
- `.env.example` template for safe configuration
- JWT secrets, database URL, CORS settings configurable
- Production-ready for AWS Secrets Manager, Azure Key Vault

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm 9+

### Installation (5 minutes)

```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run start
```

Server runs on `http://127.0.0.1:3000`.

### Demo Flow (15 minutes)

See [QUICKSTART.md](QUICKSTART.md) for full demo with curl commands demonstrating all 9 security tactics.

---

## Documentation

| Document                                             | Purpose                                             |
| ---------------------------------------------------- | --------------------------------------------------- |
| [README.md](README.md)                               | This file - project overview & links                |
| [QUICKSTART.md](QUICKSTART.md)                       | Step-by-step demo (OTP → JWT → SOS → audit logs)    |
| [docs/architecture.md](docs/architecture.md)         | System design, database schema, layers              |
| [docs/SECURITY_TACTICS.md](docs/SECURITY_TACTICS.md) | 9 security tactics with implementation & live tests |

---

## Technology Stack

| Layer     | Technology                                     |
| --------- | ---------------------------------------------- |
| Runtime   | Node.js 18+                                    |
| Framework | NestJS 9 + TypeScript 5                        |
| Database  | SQLite (dev) / PostgreSQL (prod)               |
| ORM       | Prisma 5                                       |
| Auth      | JWT + OTP + bcrypt                             |
| Security  | Helmet + CORS + ValidationPipe + Rate Limiting |

---

## Security Tactics

All 9 mandatory security tactics implemented & verified:

| #   | Tactic                 | Status |
| --- | ---------------------- | ------ |
| 1   | OTP Auth               | ✅     |
| 2   | JWT + Refresh Rotation | ✅     |
| 3   | Hashing (bcrypt)       | ✅     |
| 4   | RBAC                   | ✅     |
| 5   | Rate Limiting          | ✅     |
| 6   | Account Lockout        | ✅     |
| 7   | Input Validation       | ✅     |
| 8   | Audit Logging          | ✅     |
| 9   | Secrets Management     | ✅     |

See [docs/SECURITY_TACTICS.md](docs/SECURITY_TACTICS.md) for detailed implementation & live test evidence.

---

## API Endpoints (15 total)

### Authentication (4)

- POST `/auth/request-otp` - Request OTP code
- POST `/auth/verify-otp` - Verify OTP, get JWT
- POST `/auth/refresh` - Refresh access token
- POST `/auth/logout` - Revoke refresh token

### Users (3)

- GET `/users/me` - Get profile
- PATCH `/users/me/location` - Update GPS location
- PATCH `/users/me/fcm-token` - Update FCM token

### SOS (5)

- POST `/sos/trigger` - Create SOS request
- GET `/sos/active` - List active SOS
- GET `/sos/history` - Get SOS history
- PATCH `/sos/:id/respond` - Mark responding
- PATCH `/sos/:id/resolve` - Mark resolved

### Audit (1)

- GET `/audit-logs` - View audit trail (admin only)

---

## Project Structure

```
lab8/
├── backend/                    # NestJS application
│   ├── src/
│   │   ├── main.ts            # Bootstrap & middleware
│   │   ├── auth/              # OTP, JWT, refresh
│   │   ├── users/             # Profile, location
│   │   ├── sos/               # Trigger, respond, resolve
│   │   ├── audit/             # Audit logging
│   │   └── common/            # Guards, decorators, enums
│   │
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   └── migrations/        # Schema migrations
│   │
│   ├── .env                   # Dev secrets (not in git)
│   ├── .env.example           # Template
│   └── package.json           # Dependencies
│
├── docs/
│   ├── architecture.md        # System design & database
│   └── SECURITY_TACTICS.md    # 9 tactics + implementation
│
├── QUICKSTART.md              # Demo flow with curl commands
└── README.md                  # This file

dev.db                          # SQLite database (auto-created)
```

---

## Troubleshooting

### Port already in use

```bash
PORT=3001 npm run start
```

### Database not found

```bash
npx prisma migrate dev --name init
```

### Dependencies missing

```bash
rm -rf node_modules package-lock.json
npm install
```

---

## Defense Checklist

- [x] Backend compiles without errors
- [x] All 15 endpoints tested and working
- [x] All 9 security tactics implemented & verified
- [x] Audit logging captures 10+ operations
- [x] RBAC tested (student blocked, admin allowed)
- [x] Rate limiting enforced (429 responses)
- [ ] Postman collection exported
- [ ] Defense slides prepared (10-15 slides)
- [ ] Demo video recorded (optional)

---

## Next Steps

1. **Postman Collection**: Export endpoints for team testing
2. **Defense Slides**: Prepare 10-15 slide deck with security tactic explanations
3. **Flutter App**: Build mobile client (future sprint)
4. **Firebase FCM**: Replace console.log with real push notifications
5. **Admin Dashboard**: Web UI for audit logs & responder management

---

## Support

- Quick start: [QUICKSTART.md](QUICKSTART.md)
- Architecture: [docs/architecture.md](docs/architecture.md)
- Security deep-dive: [docs/SECURITY_TACTICS.md](docs/SECURITY_TACTICS.md)

**Status**: ✅ Production-Ready Backend - Ready for Demo & Defense
