import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_COOKIE_NAME = 'bta_admin_session';
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;
export const ADMIN_COOKIE_PATH = '/api/admin';

export interface AdminIdentity {
  id_admin: number;
  nama_lengkap: string;
  username: string;
}

interface AdminSession extends AdminIdentity {
  exp: number;
}

export function isAdminSessionConfigured(): boolean {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return Boolean(secret && Buffer.byteLength(secret, 'utf8') >= 32);
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createAdminSessionToken(
  admin: AdminIdentity,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('ADMIN_SESSION_SECRET harus berisi minimal 32 byte.');
  }

  const payload = Buffer.from(
    JSON.stringify({ ...admin, exp: nowSeconds + ADMIN_SESSION_TTL_SECONDS }),
  ).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyAdminSessionToken(
  token: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): AdminIdentity | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) return null;

  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;

  const expectedSignature = Buffer.from(sign(payload, secret));
  const providedSignature = Buffer.from(signature);
  if (
    expectedSignature.length !== providedSignature.length ||
    !timingSafeEqual(expectedSignature, providedSignature)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as Partial<AdminSession>;
    if (
      !Number.isSafeInteger(session.id_admin) ||
      typeof session.nama_lengkap !== 'string' ||
      typeof session.username !== 'string' ||
      !Number.isSafeInteger(session.exp) ||
      (session.exp as number) <= nowSeconds
    ) {
      return null;
    }
    return {
      id_admin: session.id_admin as number,
      nama_lengkap: session.nama_lengkap,
      username: session.username,
    };
  } catch {
    return null;
  }
}

export function readAdminCookie(header: string | undefined): string | null {
  if (!header) return null;
  const prefix = `${ADMIN_COOKIE_NAME}=`;
  const entry = header.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return entry ? entry.slice(prefix.length) : null;
}
