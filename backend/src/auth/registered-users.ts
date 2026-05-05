import * as fs from 'fs';
import * as path from 'path';
import { Role } from '../common/app-enums';

const DATA_PATH = path.join(__dirname, '../../data/registered_users.json');
let registry: Array<{ phone: string; role: string }> = [];
try {
  const raw = fs.readFileSync(DATA_PATH, 'utf8');
  registry = JSON.parse(raw);
} catch (e) {
  // ignore - optional file
}

export function normalizePhone(phone: string) {
  const digits = phone.trim().replace(/\D/g, '');
  if (!digits) return phone.trim();
  if (digits.startsWith('976')) return `+${digits}`;
  if (digits.length === 8) return `+976${digits}`;
  return `+${digits}`;
}

export function roleForPhone(phone: string): Role | undefined {
  const normalizedPhone = normalizePhone(phone);
  const entry = registry.find((r) => normalizePhone(r.phone) === normalizedPhone);
  return (entry?.role as Role) ?? undefined;
}
