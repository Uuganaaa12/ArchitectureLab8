import { Injectable, Logger } from '@nestjs/common';

let admin: any = null;

function tryInitFirebase() {
  if (admin) return admin;
  try {
    // lazy-load firebase-admin
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const firebaseAdmin = require('firebase-admin');

    const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const keyJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    if (keyJson) {
      const cred = JSON.parse(keyJson);
      firebaseAdmin.initializeApp({ credential: firebaseAdmin.credential.cert(cred) });
      admin = firebaseAdmin;
      return admin;
    }

    if (keyPath) {
      const serviceAccount = require(keyPath);
      firebaseAdmin.initializeApp({ credential: firebaseAdmin.credential.cert(serviceAccount) });
      admin = firebaseAdmin;
      return admin;
    }
  } catch (e) {
    // ignore; will fallback to console logging
  }
  return null;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  private getFirebase() {
    if (admin) return admin;
    return tryInitFirebase();
  }

  async notifyTargets(
    targets: Array<{ id?: string; phone?: string; fcmToken?: string }>,
    title: string,
    body: string,
  ) {
    const fb = this.getFirebase();
    const results: Array<{ target: string; status: string; error?: any }> = [];

    for (const target of targets) {
      const idOrPhone = target.id || target.phone || 'unknown';
      // Prefer FCM token if available
      if (fb && target.fcmToken) {
        try {
          // send message
          await fb.messaging().send({
            token: target.fcmToken,
            notification: { title, body },
            data: { sos: 'true' },
          });
          results.push({ target: idOrPhone, status: 'fcm_sent' });
          continue;
        } catch (err) {
          results.push({ target: idOrPhone, status: 'fcm_error', error: String(err) });
          this.logger.warn(`FCM error for ${idOrPhone}: ${err}`);
        }
      }

      // Fallback: Twilio SMS if configured
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && target.phone) {
        try {
          // lazy-require twilio
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
          await twilio.messages.create({ to: target.phone, from: process.env.TWILIO_PHONE_NUMBER, body: `${title}: ${body}` });
          results.push({ target: idOrPhone, status: 'sms_sent' });
          continue;
        } catch (err) {
          results.push({ target: idOrPhone, status: 'sms_error', error: String(err) });
          this.logger.warn(`Twilio error for ${idOrPhone}: ${err}`);
        }
      }

      // Final fallback: console log
      this.logger.log(`[NOTIFY] ${idOrPhone} :: ${title} :: ${body}`);
      results.push({ target: idOrPhone, status: 'console_logged' });
    }

    return { results, count: results.length };
  }
}
