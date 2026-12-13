import { VaultNotUnlockedError } from './errors'
import type { Bytes } from './vaultCrypto'
import { clearStoredVaultSession, persistVaultSession } from './vaultSessionPersistence'

/**
 * Sesión del vault desbloqueado. Vive en memoria (scope de módulo) y una copia en
 * `sessionStorage` (solo esta pestaña) para sobrevivir a recargas. Se limpia al bloquear, al
 * cerrar sesión o al cerrar la pestaña.
 */
export type VaultSession = {
  userId: string
  aesKey: CryptoKey
  fingerprint: Bytes
  salt: Bytes
  iterations: number
  /** Última versión de la fila `vaults` que conoce este dispositivo (concurrencia optimista). */
  version: number
}

let session: VaultSession | null = null

export function setVaultSession(next: VaultSession): void {
  if (session && session !== next) {
    session.fingerprint.fill(0)
  }
  session = next
  void persistVaultSession(next).then(() => {
    // Si se bloqueó mientras se guardaba, no puede quedar una clave huérfana.
    if (session !== next) clearStoredVaultSession()
  })
}

export function getVaultSession(): VaultSession | null {
  return session
}

export function requireVaultSession(): VaultSession {
  if (!session) {
    throw new VaultNotUnlockedError()
  }
  return session
}

export function clearVaultSession(): void {
  if (session) {
    session.fingerprint.fill(0)
  }
  session = null
  clearStoredVaultSession()
}
