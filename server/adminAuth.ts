import crypto from 'crypto';
import type express from 'express';
import type { AdminSessionInfo } from '../src/types.js';

export const ADMIN_COOKIE_NAME = 'sathi_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

// Ephemeral fallback CSPRNG secret if ADMIN_SESSION_SECRET is not set in env.
// Never uses a static hardcoded string.
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

const revokedTokenIds = new Set<string>();
const failedLoginBuckets = new Map<string, { count: number; resetAt: number }>();

export interface StoredAdminAccount {
  email: string;
  passwordHash: string;
  createdAt: string;
}

let storedAdminProvider: (() => StoredAdminAccount | null) | null = null;

export function registerStoredAdminProvider(provider: () => StoredAdminAccount | null): void {
  storedAdminProvider = provider;
}

export interface AuthenticatedAdminRequest extends express.Request {
  adminUser?: {
    email: string;
    role: 'admin';
    jti: string;
  };
}

interface AdminSessionPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}

export function hashAdminPasswordScrypt(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, Buffer.from(salt, 'hex'), 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyAdminPasswordHash(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.trim().split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (salt.length === 0 || expected.length === 0) return false;
  const derived = crypto.scryptSync(plainPassword, salt, expected.length);
  return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
}

function resolveEnvAdminCredentials(): {
  email: string | null;
  passwordPlain: string | null;
  passwordHash: string | null;
} {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  const passwordPlain = process.env.ADMIN_PASSWORD?.trim() || null;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim() || null;
  return { email, passwordPlain, passwordHash };
}

function resolveActiveAdminSource(): {
  configured: boolean;
  setupRequired: boolean;
  missingVars: string[];
  adminEmail: string | null;
  source: 'env' | 'db' | 'none';
  storedAccount: StoredAdminAccount | null;
} {
  const envCreds = resolveEnvAdminCredentials();
  if (envCreds.email && (envCreds.passwordPlain || envCreds.passwordHash)) {
    return {
      configured: true,
      setupRequired: false,
      missingVars: [],
      adminEmail: envCreds.email,
      source: 'env',
      storedAccount: null,
    };
  }

  const stored = storedAdminProvider ? storedAdminProvider() : null;
  if (stored && stored.email && stored.passwordHash) {
    return {
      configured: true,
      setupRequired: false,
      missingVars: [],
      adminEmail: stored.email.trim().toLowerCase(),
      source: 'db',
      storedAccount: stored,
    };
  }

  const missingVars: string[] = [];
  if (!envCreds.email) missingVars.push('ADMIN_EMAIL');
  if (!envCreds.passwordPlain && !envCreds.passwordHash) missingVars.push('ADMIN_PASSWORD');

  return {
    configured: false,
    setupRequired: true,
    missingVars,
    adminEmail: null,
    source: 'none',
    storedAccount: null,
  };
}

export function getConfiguredAdminEmail(): string | null {
  return resolveActiveAdminSource().adminEmail;
}

export function getAdminConfigStatus(): {
  configured: boolean;
  setupRequired: boolean;
  missingVars: string[];
  adminEmail: string | null;
} {
  const resolved = resolveActiveAdminSource();
  return {
    configured: resolved.configured,
    setupRequired: resolved.setupRequired,
    missingVars: resolved.missingVars,
    adminEmail: resolved.adminEmail,
  };
}

function constantTimeCompareStrings(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function verifyPasswordAgainstSource(
  plainPassword: string,
  resolved: ReturnType<typeof resolveActiveAdminSource>
): boolean {
  if (resolved.source === 'env') {
    const envCreds = resolveEnvAdminCredentials();
    if (envCreds.passwordHash) {
      return verifyAdminPasswordHash(plainPassword, envCreds.passwordHash);
    }
    if (!envCreds.passwordPlain) return false;
    const runtimeSalt = crypto.createHash('sha256').update(getSessionSecret()).digest();
    const actualDigest = crypto.scryptSync(plainPassword, runtimeSalt, 32);
    const expectedDigest = crypto.scryptSync(envCreds.passwordPlain, runtimeSalt, 32);
    return crypto.timingSafeEqual(actualDigest, expectedDigest);
  }

  if (resolved.source === 'db' && resolved.storedAccount) {
    return verifyAdminPasswordHash(plainPassword, resolved.storedAccount.passwordHash);
  }

  return false;
}

export function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string
): { ok: boolean; reason?: string; email?: string; setupRequired?: boolean } {
  const resolved = resolveActiveAdminSource();
  if (!resolved.configured || !resolved.adminEmail) {
    return {
      ok: false,
      setupRequired: true,
      reason: 'অ্যাডমিন অ্যাকাউন্ট এখনো সেট করা হয়নি। প্রথমে অ্যাডমিন সেটআপ সম্পন্ন করুন অথবা ADMIN_EMAIL ও ADMIN_PASSWORD সেট করুন।',
    };
  }

  const normalizedInputEmail = emailInput.trim().toLowerCase();
  if (!normalizedInputEmail || !passwordInput) {
    return { ok: false, reason: 'ভুল ইমেইল / পাসওয়ার্ড' };
  }

  const emailMatches = constantTimeCompareStrings(normalizedInputEmail, resolved.adminEmail);
  const passwordMatches = verifyPasswordAgainstSource(passwordInput, resolved);

  if (!emailMatches || !passwordMatches) {
    return { ok: false, reason: 'ভুল ইমেইল / পাসওয়ার্ড' };
  }

  return { ok: true, email: resolved.adminEmail };
}

function signPayload(payload: AdminSessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): AdminSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');

  if (!constantTimeCompareStrings(sig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as AdminSessionPayload;

    if (
      payload.role !== 'admin' ||
      typeof payload.sub !== 'string' ||
      typeof payload.exp !== 'number' ||
      typeof payload.jti !== 'string'
    ) {
      return null;
    }

    if (Date.now() > payload.exp) {
      return null;
    }

    if (revokedTokenIds.has(payload.jti)) {
      return null;
    }

    const configuredEmail = getConfiguredAdminEmail();
    if (!configuredEmail || !constantTimeCompareStrings(payload.sub.toLowerCase(), configuredEmail)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const bucket = failedLoginBuckets.get(ip);
  if (!bucket) return { allowed: true };
  if (now > bucket.resetAt) {
    failedLoginBuckets.delete(ip);
    return { allowed: true };
  }
  if (bucket.count >= MAX_LOGIN_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

export function recordFailedLoginAttempt(ip: string): void {
  const now = Date.now();
  const bucket = failedLoginBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    failedLoginBuckets.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    bucket.count += 1;
  }
}

export function resetLoginRateLimit(ip: string): void {
  failedLoginBuckets.delete(ip);
}

function isHttpsRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  return typeof proto === 'string' && proto.toLowerCase().includes('https');
}

function extractAdminToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  return cookies[ADMIN_COOKIE_NAME] || null;
}

export function issueAdminSessionCookie(
  req: express.Request,
  res: express.Response,
  email: string
): string {
  const now = Date.now();
  const payload: AdminSessionPayload = {
    sub: email.toLowerCase(),
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const token = signPayload(payload);
  const https = isHttpsRequest(req);
  const cookieAttrs = https
    ? 'HttpOnly; SameSite=None; Secure; Partitioned'
    : 'HttpOnly; SameSite=Lax';
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; ${cookieAttrs}; Max-Age=${maxAgeSec}`
  );
  return token;
}

export function clearAdminSessionCookie(req: express.Request, res: express.Response): void {
  const token = extractAdminToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload?.jti) {
      revokedTokenIds.add(payload.jti);
    }
  }
  const https = isHttpsRequest(req);
  const cookieAttrs = https
    ? 'HttpOnly; SameSite=None; Secure; Partitioned'
    : 'HttpOnly; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE_NAME}=; Path=/; ${cookieAttrs}; Max-Age=0`
  );
}

export function getAdminSessionFromRequest(req: express.Request): AdminSessionInfo {
  const config = getAdminConfigStatus();
  const token = extractAdminToken(req);
  if (!token) {
    return {
      authenticated: false,
      role: 'user',
      email: null,
      configured: config.configured,
      setupRequired: config.setupRequired,
      missingVars: config.missingVars,
    };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return {
      authenticated: false,
      role: 'user',
      email: null,
      configured: config.configured,
      setupRequired: config.setupRequired,
      missingVars: config.missingVars,
    };
  }

  return {
    authenticated: true,
    role: 'admin',
    email: payload.sub,
    configured: config.configured,
    setupRequired: config.setupRequired,
    missingVars: config.missingVars,
  };
}

export function requireAdmin(
  req: AuthenticatedAdminRequest,
  res: express.Response,
  next: express.NextFunction
): void {
  const token = extractAdminToken(req);
  if (!token) {
    res.status(401).json({
      error: 'অ্যাডমিন অনুমোদন প্রয়োজন। সাধারণ ব্যবহারকারী এই তথ্য দেখতে পারবেন না।',
      code: 'ADMIN_AUTH_REQUIRED',
    });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({
      error: 'অ্যাডমিন সেশন মেয়াদোত্তীর্ণ বা অবৈধ। অনুগ্রহ করে পুনরায় লগইন করুন।',
      code: 'ADMIN_SESSION_INVALID',
    });
    return;
  }

  if (payload.role !== 'admin') {
    res.status(403).json({
      error: 'প্রবেশাধিকার নিষিদ্ধ (৪০৩)। শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট অনুমোদিত।',
      code: 'ADMIN_ROLE_REQUIRED',
    });
    return;
  }

  req.adminUser = {
    email: payload.sub,
    role: 'admin',
    jti: payload.jti,
  };
  next();
}
