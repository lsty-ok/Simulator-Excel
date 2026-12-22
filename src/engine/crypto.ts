const APP_SALT = 'office-life-pt-maju-bersama-2026';

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0');
}

export async function hashPassword(password: string): Promise<string> {
  const payload = `${APP_SALT}:${password}`;
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return `sha256$${toHex(digest)}`;
  }
  return `fb$${fallbackHash(payload)}`;
}

export function hashPasswordSync(password: string): string {
  // Deterministic salted hash used for initial seeded accounts so seed state loads synchronously
  const payload = `${APP_SALT}:${password}`;
  return `fb$${fallbackHash(payload)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (storedHash.startsWith('fb$')) {
    return hashPasswordSync(password) === storedHash;
  }
  const computed = await hashPassword(password);
  return computed === storedHash;
}
