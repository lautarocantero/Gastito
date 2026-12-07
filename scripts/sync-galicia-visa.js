#!/usr/bin/env node
'use strict'

/**
 * Sincroniza los consumos de la tarjeta Visa 8367 (Galicia) con el resumen
 * abierto que muestra el home banking (cierre 08/10/26, vence 16/10/26),
 * según las capturas de pantalla del 07/10/26.
 *
 * Qué hace:
 *   1. Borra los gastos (EXPENSE) de la cuenta de la tarjeta con fecha
 *      >= 2026-08-27 (no toca pagos de tarjeta ni nada anterior).
 *   2. Carga los consumos de las capturas como gastos (USD con currency USD).
 *   3. Si el total de las capturas no llega a $463.819,48, agrega un renglón
 *      "Consumos sin detalle" por la diferencia (las capturas no mostraban
 *      todo: faltan los consumos entre el 03/09 y el 08/09).
 *   4. Detecta pagos fijos de la misma tarjeta que repiten un consumo del
 *      resumen (mismo monto) y te pregunta si los borra.
 *   5. Deja usedAmount = 463819.48 y bankName = "Banco Galicia" en la cuenta.
 *
 * Corré esto en TU terminal (la contraseña del vault se pide acá y no sale
 * de tu máquina). Hace backup en vault.dat.bak.galicia antes de escribir.
 *
 * Uso:
 *   node scripts/sync-galicia-visa.js --dry-run
 *   node scripts/sync-galicia-visa.js
 *   node scripts/sync-galicia-visa.js --account "Tarjeta Credito Visa"
 */

const { readFile, writeFile, copyFile, rename } = require('fs/promises')
const { existsSync } = require('fs')
const { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes, randomUUID } = require('crypto')
const os = require('os')
const path = require('path')
const readline = require('readline')

const DRY_RUN = process.argv.includes('--dry-run')
const accountArgIndex = process.argv.indexOf('--account')
const ACCOUNT_NAME =
  accountArgIndex >= 0 ? process.argv[accountArgIndex + 1] : 'Tarjeta Credito Visa'

const VAULT_PATH =
  process.env.VAULT_PATH || path.join(os.homedir(), '.config', 'mi-hogar', 'vault.dat')
const BACKUP_PATH = `${VAULT_PATH}.bak.galicia`
const TEMP_PATH = `${VAULT_PATH}.tmp.galicia`

const PBKDF2_ITERATIONS = 600_000
const KEY_LENGTH_BYTES = 32
const IV_LENGTH_BYTES = 12

const REPLACE_FROM_DATE = '2026-08-27'
const STATEMENT_TOTAL_ARS = 463819.48
const BANK_NAME = 'Banco Galicia'
const GAP_DATE = '2026-09-05'

const PURCHASES = [
  ['2026-08-27', 'MERPAGO*FENGZHUCHEN', 9700],
  ['2026-08-28', 'ALEJANDRO R ESTILISTA', 33000],
  ['2026-08-29', 'MERPAGO*FENGZHUCHEN', 5900],
  ['2026-08-29', 'IL QUOTIDIANO II-IL QUOT', 54400],
  ['2026-08-29', 'LUCCIANOS', 17800],
  ['2026-08-31', 'MERPAGO*WENGXIAODI', 6400],
  ['2026-09-02', 'MERPAGO*FENGZHUCHEN', 9500],
  ['2026-09-09', 'MERPAGO*FENGZHUCHEN', 9300],
  ['2026-09-09', 'DLO*PRIMEVIDEO', 11493.79],
  ['2026-09-09', 'PERSONAL FLOW 100229496421001', 46641.96],
  ['2026-09-10', 'GOOGLE *YouTube Super', 0.07, 'USD'],
  ['2026-09-10', 'GOOGLE *YouTube Super', 0.07, 'USD'],
  ['2026-09-10', 'MERPAGO*FENGZHUCHEN', 12400],
  ['2026-09-11', 'MERPAGO*FENGZHUCHEN', 5500],
  ['2026-09-13', 'CINEPOLIS MERLO', 12000],
  ['2026-09-13', 'CINEPOLIS MERLO', 33100],
  ['2026-09-13', 'BURGER KING PADUA', 57600],
  ['2026-09-14', 'ANTHROPIC* CLAUD', 20, 'USD'],
  ['2026-09-24', 'OSDEPYM 0062965491335', 39825.23]
].map(([date, note, amount, currency]) => ({ date, note, amount, currency: currency || 'ARS' }))

// ---------------------------------------------------------------------------
// Crypto (misma implementación que electron/main/crypto/*.ts)
// ---------------------------------------------------------------------------

function deriveKey(householdKey, salt, iterations) {
  return pbkdf2Sync(householdKey, salt, iterations, KEY_LENGTH_BYTES, 'sha256')
}

function encryptVault(plainJson, key, salt) {
  const iv = randomBytes(IV_LENGTH_BYTES)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plainJson, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return {
    v: 1,
    kdf: 'pbkdf2',
    iterations: PBKDF2_ITERATIONS,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: ciphertext.toString('base64')
  }
}

function decryptVault(envelope, key) {
  const iv = Buffer.from(envelope.iv, 'base64')
  const authTag = Buffer.from(envelope.authTag, 'base64')
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64')
  const decipher = createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(authTag)
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return plain.toString('utf8')
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

function promptHidden(promptText) {
  return new Promise((resolve) => {
    process.stdout.write(promptText)
    const stdin = process.stdin
    stdin.resume()
    stdin.setEncoding('utf8')
    const wasRaw = stdin.isRaw
    if (stdin.setRawMode) stdin.setRawMode(true)
    let input = ''
    let done = false
    const onData = (chunk) => {
      const chars = chunk.toString()
      for (let i = 0; i < chars.length; i++) {
        const char = chars[i]
        if (done) return
        if (char === '\n' || char === '\r' || char === '') {
          done = true
          cleanup()
          const rest = chars.slice(i + 1)
          if (rest) stdin.unshift(rest)
          process.stdout.write('\n')
          resolve(input)
          return
        }
        if (char === '') {
          cleanup()
          process.stdout.write('\n')
          process.exit(1)
        }
        if (char === '' || char === '\b') {
          if (input.length > 0) {
            input = input.slice(0, -1)
            process.stdout.write('\b \b')
          }
          continue
        }
        input += char
        process.stdout.write('*')
      }
    }
    function cleanup() {
      stdin.removeListener('data', onData)
      if (stdin.setRawMode) stdin.setRawMode(wasRaw)
      stdin.pause()
    }
    stdin.on('data', onData)
  })
}

function promptConfirm(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(promptText, (answer) => {
      rl.close()
      resolve(answer.trim().toLowerCase() === 's' || answer.trim().toLowerCase() === 'si')
    })
  })
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function round2(value) {
  return Math.round(value * 100) / 100
}

function pickOwner(vault, account) {
  if (account.ownerType) {
    return {
      ownerType: account.ownerType,
      ...(account.ownerId ? { ownerId: account.ownerId } : {})
    }
  }
  return { ownerType: 'HOUSEHOLD' }
}

async function main() {
  if (!existsSync(VAULT_PATH)) {
    console.error(`No encontré el vault en ${VAULT_PATH}.`)
    process.exit(1)
  }

  console.log(`Vault: ${VAULT_PATH}${DRY_RUN ? '  (--dry-run, no se escribe nada)' : ''}`)
  const password = await promptHidden('Contraseña del vault: ')

  const envelope = JSON.parse(await readFile(VAULT_PATH, 'utf8'))
  const key = deriveKey(
    password,
    Buffer.from(envelope.salt, 'base64'),
    envelope.iterations || PBKDF2_ITERATIONS
  )

  let vault
  try {
    vault = JSON.parse(decryptVault(envelope, key))
  } catch {
    console.error('Contraseña incorrecta o archivo dañado. No se modificó nada.')
    process.exit(1)
  }
  if (vault.version !== 1) {
    console.error(`Versión de vault inesperada (${vault.version}). Abortando.`)
    process.exit(1)
  }

  const account = vault.accounts.find(
    (a) => a.name.trim().toLowerCase() === ACCOUNT_NAME.trim().toLowerCase()
  )
  if (!account) {
    console.error(
      `No encontré la cuenta "${ACCOUNT_NAME}". Cuentas: ${vault.accounts.map((a) => a.name).join(' | ')}\n` +
        'Pasá el nombre exacto con --account "..."'
    )
    process.exit(1)
  }

  vault.movements = vault.movements || []
  const owner = pickOwner(vault, account)

  const toRemove = vault.movements.filter(
    (m) => m.accountId === account.id && m.type === 'EXPENSE' && m.date >= REPLACE_FROM_DATE
  )
  const arsKnown = round2(
    PURCHASES.filter((p) => p.currency === 'ARS').reduce((sum, p) => sum + p.amount, 0)
  )
  const gap = round2(STATEMENT_TOTAL_ARS - arsKnown)
  const toAdd = [...PURCHASES]
  if (gap > 0) {
    toAdd.push({
      date: GAP_DATE,
      note: 'Consumos sin detalle (faltan en las capturas, 03/09 al 08/09)',
      amount: gap,
      currency: 'ARS'
    })
  }

  const statementArs = toAdd.filter((p) => p.currency === 'ARS').map((p) => p.amount)
  const duplicatePayments = (vault.payments || []).filter(
    (p) =>
      p.accountId === account.id &&
      p.kind !== 'DEPOSIT' &&
      statementArs.some((amount) => Math.abs(amount - p.amount) < 1)
  )
  const otherCardPayments = (vault.payments || []).filter(
    (p) => p.accountId === account.id && !duplicatePayments.includes(p)
  )

  console.log(`\nCuenta: ${account.name} (${account.id})`)
  console.log(`\nGastos existentes que se reemplazan (>= ${REPLACE_FROM_DATE}): ${toRemove.length}`)
  toRemove.forEach((m) => console.log(`  - ${m.date}  ${m.note || '(sin nota)'}  ${m.amount}`))
  console.log(`\nConsumos a cargar: ${toAdd.length}`)
  toAdd.forEach((p) => console.log(`  + ${p.date}  ${p.note}  ${p.amount} ${p.currency}`))
  console.log(`\nTotal ARS resultante: ${round2(statementArs.reduce((a, b) => a + b, 0))}`)
  console.log(
    `\nPagos fijos de la tarjeta que repiten un consumo del resumen: ${duplicatePayments.length}`
  )
  duplicatePayments.forEach((p) =>
    console.log(`  ! ${p.concept}  ${p.amount}  (vence ${p.dueDate})`)
  )
  console.log(`Otros pagos fijos de la tarjeta (se dejan): ${otherCardPayments.length}`)
  otherCardPayments.forEach((p) =>
    console.log(`  · ${p.concept}  ${p.amount}  (vence ${p.dueDate})`)
  )

  if (DRY_RUN) {
    console.log('\n--dry-run: no se escribió nada.')
    return
  }

  if (!(await promptConfirm('\n¿Aplicar los cambios de movimientos y cuenta? (s/N) '))) {
    console.log('Cancelado. No se modificó nada.')
    return
  }
  const removePayments =
    duplicatePayments.length > 0 &&
    (await promptConfirm(
      `¿Borrar los ${duplicatePayments.length} pagos fijos repetidos (marcados con !)? (s/N) `
    ))

  const removeIds = new Set(toRemove.map((m) => m.id))
  vault.movements = vault.movements.filter((m) => !removeIds.has(m.id))
  toAdd.forEach((p) => {
    vault.movements.push({
      id: randomUUID(),
      type: 'EXPENSE',
      amount: p.amount,
      currency: p.currency,
      date: p.date,
      accountId: account.id,
      ...owner,
      note: p.note,
      isImported: true
    })
  })
  if (removePayments) {
    const paymentIds = new Set(duplicatePayments.map((p) => p.id))
    vault.payments = vault.payments.filter((p) => !paymentIds.has(p.id))
  }
  account.usedAmount = STATEMENT_TOTAL_ARS
  account.bankName = account.bankName || BANK_NAME

  const newEnvelope = encryptVault(JSON.stringify(vault), key, Buffer.from(envelope.salt, 'base64'))
  await copyFile(VAULT_PATH, BACKUP_PATH)
  await writeFile(TEMP_PATH, JSON.stringify(newEnvelope), 'utf8')
  await rename(TEMP_PATH, VAULT_PATH)

  console.log(`\nListo. Backup previo en ${BACKUP_PATH}`)
  console.log('Cerrá la app antes de correr esto y abrila de nuevo después.')
}

main().catch((err) => {
  console.error('Error inesperado:', err.message)
  process.exit(1)
})
