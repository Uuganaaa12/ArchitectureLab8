# Deployment Guide

## Development Environment

### Quick Setup

```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run start
```

**Database**: Local SQLite (`dev.db`)  
**Server**: `http://127.0.0.1:3000`  
**Auto-reload**: Yes (ts-node-dev)

---

## Production Deployment

### Step 1: Database Migration (PostgreSQL)

Update `backend/prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Connection string format:

```
postgresql://username:password@host:port/database
```

Example (AWS RDS):

```
postgresql://admin:MyPassword123@sos-db.c123xyz.us-east-1.rds.amazonaws.com:5432/sos_prod
```

Run migrations on production database:

```bash
npx prisma migrate deploy
```

### Step 2: Secrets Management

**Option A: AWS Secrets Manager (Recommended)**

1. Create secret in AWS Secrets Manager:

```bash
aws secretsmanager create-secret --name sos/prod/jwt-secret \
  --secret-string "your-super-secret-key-here"

aws secretsmanager create-secret --name sos/prod/jwt-refresh-secret \
  --secret-string "your-super-secret-refresh-key-here"
```

2. Update `.env` (or environment variables in Lambda/ECS):

```
DATABASE_URL=postgresql://...
JWT_SECRET={{aws:sos/prod/jwt-secret}}
JWT_REFRESH_SECRET={{aws:sos/prod/jwt-refresh-secret}}
CORS_WHITELIST=https://app.example.com,https://admin.example.com
PORT=3000
```

3. Use AWS SDK to fetch secrets at runtime:

```typescript
// backend/src/config/secrets.ts
import { SecretsManager } from 'aws-sdk';

const sm = new SecretsManager();

export async function getSecret(name: string): Promise<string> {
  const response = await sm.getSecretValue({ SecretId: name }).promise();
  return response.SecretString || '';
}

// In main.ts
const jwtSecret = await getSecret('sos/prod/jwt-secret');
```

**Option B: Azure Key Vault**

1. Create secrets in Key Vault:

```bash
az keyvault secret set --vault-name sos-kv \
  --name jwt-secret --value "your-secret-key"
```

2. Use Azure Identity SDK:

```typescript
import { SecretClient } from '@azure/keyvault-secrets';
import { DefaultAzureCredential } from '@azure/identity';

const credential = new DefaultAzureCredential();
const client = new SecretClient('https://sos-kv.vault.azure.net/', credential);
const secret = await client.getSecret('jwt-secret');
```

**Option C: HashiCorp Vault**

```bash
vault kv put secret/sos/prod jwt_secret=your-secret-key
vault kv put secret/sos/prod jwt_refresh_secret=your-refresh-secret
```

### Step 3: Firebase FCM Integration (Push Notifications)

Replace console.log with real push notifications:

**Install Firebase Admin SDK:**

```bash
npm install firebase-admin
```

**Update notifications service:**

```typescript
// backend/src/notifications/notifications.service.ts
import * as admin from 'firebase-admin';

@Injectable()
export class NotificationsService {
  constructor() {
    const serviceAccount = require('/path/to/firebase-key.json');
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }

  async notifyResponder(
    phone: string,
    fcmToken: string,
    sos: SosRequest,
  ): Promise<void> {
    try {
      await admin.messaging().send({
        token: fcmToken,
        notification: {
          title: 'SOS Emergency',
          body: `Incident at ${sos.lat}, ${sos.lng}`,
        },
        data: {
          sosId: sos.id,
          lat: sos.lat.toString(),
          lng: sos.lng.toString(),
          message: sos.message || 'SOS received',
        },
      });
      console.log(`[FCM] Notification sent to ${phone}`);
    } catch (error) {
      console.error('[FCM] Error sending notification:', error);
      // Fallback: SMS via Twilio
      await this.sendSms(phone, `SOS at ${sos.lat}, ${sos.lng}`);
    }
  }

  private async sendSms(phone: string, message: string): Promise<void> {
    // Twilio integration
    const twilio = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN,
    );
    await twilio.messages.create({
      to: phone,
      from: process.env.TWILIO_PHONE_NUMBER,
      body: message,
    });
  }
}
```

**Env vars:**

```
FIREBASE_KEY_PATH=/path/to/firebase-key.json
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Step 4: Compile & Build

```bash
# Clean build
npm run build

# Output: dist/ directory with compiled JavaScript

# Verify:
ls -la dist/
```

### Step 5: Docker Deployment

**Dockerfile (production build):**

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine
WORKDIR /app
RUN apk add --no-cache dumb-init

COPY --from=builder /app/node_modules ./node_modules
COPY dist ./dist
COPY prisma ./prisma

ENV NODE_ENV=production
EXPOSE 3000

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main.js"]
```

**Build & push to ECR:**

```bash
# Build
docker build -t sos-backend:1.0 .

# Tag for ECR
docker tag sos-backend:1.0 123456789.dkr.ecr.us-east-1.amazonaws.com/sos-backend:1.0

# Push
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/sos-backend:1.0

# Run locally for testing
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=your-secret \
  sos-backend:1.0
```

### Step 6: Deployment Platforms

**AWS Lambda + API Gateway**

```typescript
// handler.ts (Lambda entry point)
import { Handler } from 'aws-lambda';
import { app } from './main';

export const handler: Handler = async (event, context) => {
  return new Promise(resolve => {
    app.listen(3000, () => resolve({ statusCode: 200 }));
  });
};
```

**AWS ECS + Fargate**

```yaml
# ecs-task-definition.json
{
  'family': 'sos-backend',
  'networkMode': 'awsvpc',
  'requiresCompatibilities': ['FARGATE'],
  'cpu': '256',
  'memory': '512',
  'containerDefinitions':
    [
      {
        'name': 'sos-backend',
        'image': '123456789.dkr.ecr.us-east-1.amazonaws.com/sos-backend:1.0',
        'portMappings':
          [{ 'containerPort': 3000, 'hostPort': 3000, 'protocol': 'tcp' }],
        'environment': [{ 'name': 'NODE_ENV', 'value': 'production' }],
        'secrets':
          [
            {
              'name': 'DATABASE_URL',
              'valueFrom': 'arn:aws:secretsmanager:us-east-1:123456789:secret:sos/prod/database-url',
            },
            {
              'name': 'JWT_SECRET',
              'valueFrom': 'arn:aws:secretsmanager:us-east-1:123456789:secret:sos/prod/jwt-secret',
            },
          ],
      },
    ],
}
```

**Deploy to Heroku**

```bash
# Login
heroku login

# Create app
heroku create sos-backend

# Set environment variables
heroku config:set JWT_SECRET=your-secret
heroku config:set DATABASE_URL=postgresql://...

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

**Deploy to Railway**

```bash
# Link project
railway link

# Deploy
railway up

# View logs
railway logs
```

### Step 7: CI/CD Pipeline

**GitHub Actions Example:**

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Install dependencies
        run: |
          cd backend
          npm ci

      - name: Run tests
        run: |
          cd backend
          npm run test

      - name: Build
        run: |
          cd backend
          npm run build

      - name: Deploy to AWS
        run: |
          aws s3 cp dist s3://sos-backend-builds/${{ github.sha }} --recursive
          # Trigger CodeDeploy
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
```

### Step 8: Monitoring & Logging

**CloudWatch (AWS):**

```typescript
import * as winston from 'winston';
import WinstonCloudWatch from 'winston-cloudwatch';

const logger = winston.createLogger({
  transports: [
    new WinstonCloudWatch({
      logGroupName: '/sos-backend/prod',
      logStreamName: new Date().toISOString().split('T')[0],
      awsRegion: 'us-east-1',
    }),
  ],
});
```

**Datadog:**

```typescript
import { trace } from '@datadog/browser-rum';

logger.info('SOS triggered', {
  sosId: sos.id,
  userId: user.id,
  lat: sos.lat,
  lng: sos.lng,
  timestamp: new Date().toISOString(),
});
```

**New Relic:**

```typescript
import newrelic from 'newrelic';

@Post('trigger')
async trigger(@Body() dto: TriggerSosDto) {
  return newrelic.startWebTransaction('/sos/trigger', async () => {
    return this.sosService.trigger(user, dto);
  });
}
```

### Step 9: Database Backup

**AWS RDS Automated Backups:**

- Retention: 30 days (configurable)
- Backup window: 03:00-04:00 UTC
- Multi-AZ: Yes (automatic failover)

**Manual Backup:**

```bash
# PostgreSQL
pg_dump -h sos-db.rds.amazonaws.com -U admin -d sos_prod > backup_$(date +%Y%m%d).sql

# Restore
psql -h sos-db.rds.amazonaws.com -U admin -d sos_prod < backup_20240503.sql
```

### Step 10: CORS Configuration

Update `.env` for production domain:

```
CORS_WHITELIST=https://app.example.com,https://admin.example.com,https://mobile.example.com
```

Or set via environment:

```typescript
// main.ts
app.enableCors({
  origin: process.env.CORS_WHITELIST?.split(',') || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

---

## Rollback Plan

If production deployment fails:

1. **Keep previous version tagged in Docker:**

```bash
docker tag sos-backend:1.0 sos-backend:1.0-stable
docker tag sos-backend:0.9 sos-backend:latest-working
```

2. **Revert to previous version:**

```bash
docker run -p 3000:3000 sos-backend:0.9
```

3. **Database rollback:**

```bash
# Prisma keeps migration history
npx prisma migrate resolve --rolled-back 20240503043159_init
```

---

## Performance Optimization

### Database Indexes

Already configured in `prisma/schema.prisma`:

```prisma
@@index([status, createdAt])  // SOS queries
@@index([userId, createdAt])  // Audit queries
```

### Caching

Add Redis for session caching:

```bash
npm install @nestjs/cache-manager cache-manager redis
```

```typescript
// main.ts
import { CacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-redis-store';

app.use(
  CacheModule.register({
    store: redisStore,
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    ttl: 300, // 5 minutes
  }),
);
```

### Rate Limiting with Redis

```typescript
// Already implemented with @nestjs/throttler
// For production scale, use Redis-backed throttler
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

ThrottlerModule.forRoot({
  ttl: 60,
  limit: 10,
  storage: 'redis', // Requires redis store setup
});
```

---

## Monitoring & Alerts

### Health Check Endpoint (Optional)

```typescript
// src/health/health.controller.ts
@Controller('health')
export class HealthController {
  @Get()
  async check() {
    return {
      status: 'ok',
      database: await this.prisma.$queryRaw`SELECT 1`,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  }
}
```

### CloudWatch Alarms

```bash
aws cloudwatch put-metric-alarm \
  --alarm-name sos-backend-5xx-errors \
  --alarm-description "Alert on 5xx errors" \
  --metric-name 5XXError \
  --namespace AWS/ApplicationELB \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold
```

---

## Maintenance

### Database Migrations

```bash
# Create new migration
npx prisma migrate dev --name add_new_field

# Apply to production
npx prisma migrate deploy

# View migration status
npx prisma migrate status
```

### Dependency Updates

```bash
# Check for updates
npm outdated

# Update safely
npm update

# Test before deploying
npm run build
npm run test
```

---

## Rollback to Development

If need to test locally after production deployment:

```bash
# Revert to SQLite
# Update prisma/schema.prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

# Regenerate Prisma client
npx prisma generate

# Start dev server
npm run start
```

---

## Checklist

- [x] PostgreSQL database configured
- [ ] AWS/Azure/HashiCorp secrets manager setup
- [ ] Firebase FCM credentials obtained
- [ ] Docker image built and tested
- [ ] CI/CD pipeline configured
- [ ] Database backups enabled
- [ ] Monitoring/alerting configured
- [ ] CORS whitelist updated for production domain
- [ ] SSL/TLS certificates configured
- [ ] Load testing completed (optional)
- [ ] Security audit completed (optional)

---

## Support

For deployment issues:

1. Check logs: `npm run start` (local) or CloudWatch (AWS)
2. Verify environment variables: `echo $DATABASE_URL`
3. Test database connection: `npx prisma studio`
4. Review Prisma migration status: `npx prisma migrate status`
