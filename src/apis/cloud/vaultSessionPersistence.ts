import { base64ToBytes, bytesToBase64 } from './vaultCrypto'
import type { VaultSession } from './vaultSession'

/**
 * La clave del hogar derivada se guarda en `sessionStorage` para que recargar la página no
 * obligue a escribirla de nuevo. `sessionStorage` es solo de esta pestaña: se borra al cerrarla,
 * al bloquear y al cerrar sesión. Nunca se guarda la clave en texto, solo la derivada.
 */
const STORAGE_KEY = 'gastito.vault.session'

export type StoredVaultSession = {
  userId: string
  rawKey: string
  fingerprint: string
  salt: string
  iterations: number
}

export async function persistVaultSession(session: VaultSession): Promise<void> {
  try {
    const rawKey = new Uint8Array(await globalThis.crypto.subtle.exportKey('raw', session.aesKey))
    const stored: StoredVaultSession = {
      userId: session.userId,
      rawKey: bytesToBase64(rawKey),
      fingerprint: bytesToBase64(session.fingerprint),
      salt: bytesToBase64(session.salt),
      iterations: session.iterations
    }
    rawKey.fill(0)
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch {
    // Sin sessionStorage la app sigue funcionando: solo pide la clave al recargar.
  }
}

export function readStoredVaultSession(): StoredVaultSession | null {
  try {
    const parsed = JSON.parse(
      window.sessionStorage.getItem(STORAGE_KEY) ?? 'null'
    ) as StoredVaultSession | null
    if (
      parsed &&
      typeof parsed.userId === 'string' &&
      typeof parsed.rawKey === 'string' &&
      typeof parsed.fingerprint === 'string' &&
      typeof parsed.salt === 'string' &&
      Number.isInteger(parsed.iterations)
    ) {
      return parsed
    }
  } catch {
    // dato dañado: se ignora
  }
  return null
}

export function clearStoredVaultSession(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // nada que borrar
  }
}

export function decodeStoredVaultKey(stored: StoredVaultSession): {
  rawKey: ReturnType<typeof base64ToBytes>
  fingerprint: ReturnType<typeof base64ToBytes>
  salt: ReturnType<typeof base64ToBytes>
} {
  return {
    rawKey: base64ToBytes(stored.rawKey),
    fingerprint: base64ToBytes(stored.fingerprint),
    salt: base64ToBytes(stored.salt)
  }
}
