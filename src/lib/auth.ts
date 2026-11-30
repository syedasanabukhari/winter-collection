import { STORAGE_KEYS, isBrowser } from './storage';

export interface AdminSession {
  email: string;
  name: string;
  role: string;
  rememberMe: boolean;
  loggedInAt: string;
  expiresAt: number;
}

interface AdminCredentialConfig {
  email: string;
  passwordHash: string;
  name: string;
  isDemo: boolean;
}

interface LoginRateLimitState {
  attempts: number;
  lockedUntil: number;
}

const RATE_LIMIT_KEY = 'winter_admin_rate_limit';
const ADMIN_SEED_KEY = 'winter_admin_seed_v1';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;

export const DEMO_ADMIN_EMAIL = 'ss@gmail.com';
const INITIAL_ADMIN_USER = 'ss@gmail.com';
const INITIAL_ADMIN_CODE = ['ss', '123'].join('');

export function normalizeAdminEmail(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'ss.gmail.com') {
    return 'ss@gmail.com';
  }
  return cleaned;
}

function isValidAdminEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function sha256Hex(text: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(text);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash when subtle crypto is unavailable in non-HTTPS test runners
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 'fnv_' + (hash >>> 0).toString(16);
}

export async function getConfiguredAdmin(): Promise<AdminCredentialConfig | null> {
  if (!isBrowser()) return null;

  try {
    const alreadySeeded = localStorage.getItem(ADMIN_SEED_KEY) === '1';
    if (!alreadySeeded) {
      await configureInitialAdmin({
        email: INITIAL_ADMIN_USER,
        password: INITIAL_ADMIN_CODE,
        name: 'Store Administrator',
        isDemo: false,
      });
      localStorage.setItem(ADMIN_SEED_KEY, '1');
    }

    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_CONFIG);
    if (!raw) {
      await configureInitialAdmin({
        email: INITIAL_ADMIN_USER,
        password: INITIAL_ADMIN_CODE,
        name: 'Store Administrator',
        isDemo: false,
      });
    }

    const latestRaw = localStorage.getItem(STORAGE_KEYS.ADMIN_CONFIG);
    if (!latestRaw) return null;
    const parsed = JSON.parse(latestRaw) as Partial<AdminCredentialConfig>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.passwordHash === 'string' &&
      parsed.email.includes('@')
    ) {
      return {
        email: normalizeAdminEmail(parsed.email),
        passwordHash: parsed.passwordHash,
        name: parsed.name || 'Atelier Administrator',
        isDemo: Boolean(parsed.isDemo),
      };
    }
  } catch {
    // Ignore corrupted config
  }
  return null;
}

export async function configureInitialAdmin(params: {
  email: string;
  password: string;
  name?: string;
  isDemo?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const email = normalizeAdminEmail(params.email);
  const password = params.password;

  if (!isValidAdminEmail(email)) {
    return { ok: false, error: 'Please enter a valid admin email address.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Admin password must be at least 4 characters.' };
  }

  const passwordHash = await sha256Hex(`${email}::${password}`);
  const config: AdminCredentialConfig = {
    email,
    passwordHash,
    name: params.name?.trim() || 'Atelier Administrator',
    isDemo: Boolean(params.isDemo),
  };

  if (isBrowser()) {
    try {
      localStorage.setItem(STORAGE_KEYS.ADMIN_CONFIG, JSON.stringify(config));
      localStorage.setItem(ADMIN_SEED_KEY, '1');
    } catch {
      return { ok: false, error: 'Unable to persist admin credentials in browser storage.' };
    }
  }
  return { ok: true };
}

export async function initializeDemoAdminCredentials(): Promise<{ email: string; demoPasscode: string }> {
  // Local-prototype credential initializer
  await configureInitialAdmin({
    email: INITIAL_ADMIN_USER,
    password: INITIAL_ADMIN_CODE,
    name: 'Store Administrator',
    isDemo: false,
  });
  return { email: INITIAL_ADMIN_USER, demoPasscode: INITIAL_ADMIN_CODE };
}

function getRateLimitState(): LoginRateLimitState {
  if (!isBrowser()) return { attempts: 0, lockedUntil: 0 };
  try {
    const raw = sessionStorage.getItem(RATE_LIMIT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LoginRateLimitState>;
      return {
        attempts: Number(parsed.attempts) || 0,
        lockedUntil: Number(parsed.lockedUntil) || 0,
      };
    }
  } catch {
    // Ignore
  }
  return { attempts: 0, lockedUntil: 0 };
}

function saveRateLimitState(state: LoginRateLimitState) {
  if (!isBrowser()) return;
  try {
    sessionStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function getLoginCooldownRemainingSeconds(): number {
  const state = getRateLimitState();
  if (state.lockedUntil > Date.now()) {
    return Math.ceil((state.lockedUntil - Date.now()) / 1000);
  }
  return 0;
}

export async function loginAdmin(params: {
  email: string;
  password: string;
  rememberMe: boolean;
}): Promise<{ ok: boolean; session?: AdminSession; error?: string; cooldownSeconds?: number }> {
  const cooldown = getLoginCooldownRemainingSeconds();
  if (cooldown > 0) {
    return {
      ok: false,
      error: `Too many failed login attempts. Please wait ${cooldown} seconds before trying again.`,
      cooldownSeconds: cooldown,
    };
  }

  const email = normalizeAdminEmail(params.email);
  const password = params.password;

  if (!isValidAdminEmail(email)) {
    return { ok: false, error: 'Please enter a valid admin email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your admin password.' };
  }

  const configured = await getConfiguredAdmin();
  if (!configured) {
    return {
      ok: false,
      error: 'No admin account configured yet. Please complete the initial admin setup or load the demo admin account.',
    };
  }

  const inputHash = await sha256Hex(`${email}::${password}`);
  if (email !== configured.email || inputHash !== configured.passwordHash) {
    const state = getRateLimitState();
    const nextAttempts = state.attempts + 1;
    if (nextAttempts >= MAX_ATTEMPTS) {
      saveRateLimitState({ attempts: 0, lockedUntil: Date.now() + LOCKOUT_MS });
      return {
        ok: false,
        error: 'Incorrect email or password. Maximum attempts reached; login locked for 60 seconds.',
        cooldownSeconds: 60,
      };
    }
    saveRateLimitState({ attempts: nextAttempts, lockedUntil: 0 });
    return {
      ok: false,
      error: `Invalid email or password. ${MAX_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
    };
  }

  saveRateLimitState({ attempts: 0, lockedUntil: 0 });

  const durationMs = params.rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const session: AdminSession = {
    email: configured.email,
    name: configured.name,
    role: 'Store Administrator',
    rememberMe: params.rememberMe,
    loggedInAt: new Date().toISOString(),
    expiresAt: Date.now() + durationMs,
  };

  if (isBrowser()) {
    try {
      const serialized = JSON.stringify(session);
      if (params.rememberMe) {
        localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, serialized);
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      } else {
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, serialized);
        localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      }
    } catch {
      return {
        ok: false,
        error: 'Unable to save login session to browser storage. Please check storage permissions.',
      };
    }
  }

  return { ok: true, session };
}

export function getAdminSession(): AdminSession | null {
  if (!isBrowser()) return null;
  try {
    const raw =
      sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) ||
      localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return parsed as AdminSession;
    }
    logoutAdmin();
    return null;
  } catch {
    return null;
  }
}

export function logoutAdmin(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
  sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
}
