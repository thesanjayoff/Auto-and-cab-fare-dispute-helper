/**
 * Local-only AES-GCM encrypted storage vault using Web Crypto API.
 * Uses PBKDF2 key derivation from an optional user PIN/passphrase.
 * No data leaves the device.
 */
const VAULT_STORAGE_KEY = 'kt_encrypted_vault_v1';
const SETTINGS_KEY = 'kt_privacy_settings_v1';

export interface SavedTripRecord {
  id: string;
  createdAtIso: string;
  pickupName: string;
  dropoffName: string;
  vehicleType: string;
  distanceKm: number;
  lowInr: number;
  highInr: number;
  agreedFareInr?: number;
  ruleId: string;
  ruleVersion: string;
  notes?: string;
  /** Optional EXIF-stripped data URLs (meter / plate only, never faces). */
  meterPhotoDataUrl?: string;
  platePhotoDataUrl?: string;
}

export interface PrivacySettings {
  historyEnabled: boolean;
  appLockEnabled: boolean;
}

export function loadPrivacySettings(): PrivacySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { historyEnabled: false, appLockEnabled: false };
    const parsed = JSON.parse(raw) as Partial<PrivacySettings>;
    return {
      historyEnabled: Boolean(parsed.historyEnabled),
      appLockEnabled: Boolean(parsed.appLockEnabled),
    };
  } catch {
    return { historyEnabled: false, appLockEnabled: false };
  }
}

export function savePrivacySettings(settings: PrivacySettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface EncryptedPayload {
  v: 1;
  saltB64: string;
  ivB64: string;
  cipherB64: string;
}

export async function encryptJson(data: unknown, passphrase: string): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const plainBytes = new TextEncoder().encode(JSON.stringify(data));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plainBytes as BufferSource
  );
  return {
    v: 1,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    cipherB64: bytesToBase64(new Uint8Array(cipherBuffer)),
  };
}

export async function decryptJson<T>(payload: EncryptedPayload, passphrase: string): Promise<T> {
  const salt = base64ToBytes(payload.saltB64);
  const iv = base64ToBytes(payload.ivB64);
  const cipher = base64ToBytes(payload.cipherB64);
  const key = await deriveAesKey(passphrase, salt);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipher as BufferSource
  );
  return JSON.parse(new TextDecoder().decode(plainBuffer)) as T;
}

const DEFAULT_DEVICE_SECRET = 'kattanam-local-vault-default-key';

export async function saveTripsToVault(
  trips: SavedTripRecord[],
  passphrase = DEFAULT_DEVICE_SECRET
): Promise<void> {
  const payload = await encryptJson(trips, passphrase);
  localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(payload));
}

export async function loadTripsFromVault(
  passphrase = DEFAULT_DEVICE_SECRET
): Promise<SavedTripRecord[]> {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const payload = JSON.parse(raw) as EncryptedPayload;
    return await decryptJson<SavedTripRecord[]>(payload, passphrase);
  } catch {
    return [];
  }
}

export function exportEncryptedVaultRaw(): string | null {
  return localStorage.getItem(VAULT_STORAGE_KEY);
}

export function wipeAllLocalData(): void {
  localStorage.removeItem(VAULT_STORAGE_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem('kt_saved_places_v1');
  localStorage.removeItem('kt_ai_settings_v1');
}
