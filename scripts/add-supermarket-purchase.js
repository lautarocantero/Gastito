#!/usr/bin/env node
'use strict'

/**
 * Agrega al vault 1 compra de supermercado con tarjeta de crédito (9600 ARS hoy, múltiples items).
 * Corré en TU terminal con la app cerrada. Backup en vault.dat.bak.purchases.
 *
 *   node scripts/add-supermarket-purchase.js --dry-run
 *   node scripts/add-supermarket-purchase.js
 */

const { readFile, writeFile, copyFile, rename } = require('fs/promises')
const { existsSync } = require('fs')
const { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes, randomUUID } = require('crypto')
const os = require('os')
const path = require('path')
const readline = require('readline')

const DRY_RUN = process.argv.includes('--dry-run')
const VAULT_PATH =
  process.env.VAULT_PATH || path.join(os.homedir(), '.config', 'mi-hogar', 'vault.dat')
const BACKUP_PATH = `${VAULT_PATH}.bak.purchases`
const TEMP_PATH = `${VAULT_PATH}.tmp.purchases`

const PBKDF2_ITERATIONS = 600_000
const KEY_LENGTH_BYTES = 32
const IV_LENGTH_BYTES = 12

const TODAY = new Date().toISOString().slice(0, 10)
const PURCHASES = [
  {
    amount: 9600,
    currency: 'ARS',
    date: TODAY,
    note: 'Supermercado - compra con múltiples items: 2 Monster (2 x 2700 = 5400), bolsa (100), papel higiénico (4100)',
    categoryHint: 'super'
  }
]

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

function ask(q) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(q, (a) => {
      rl.close()
      resolve(a.trim())
    })
  })
}

function findCategory(vault, hint) {
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return vault.categories.find((c) => hint && c.kind === 'EXPENSE' && norm(c.name).includes(hint))
}

function readEnvPassword() {
  if (process.env.VAULT_PASSWORD) return process.env.VAULT_PASSWORD
  try {
    const line = require('fs').readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
      .split('\n').find((l) => l.startsWith('VAULT_PASSWORD='))
    return line ? line.slice('VAULT_PASSWORD='.length).trim() : ''
  } catch {
    return ''
  }
}

async function main() {
  if (!existsSync(VAULT_PATH)) {
    console.error(`No encontré el vault en ${VAULT_PATH}.`)
    process.exit(1)
  }
  const password = readEnvPassword() || (await promptHidden('Contraseña del vault: '))
  const envelope = JSON.parse(await readFile(VAULT_PATH, 'utf8'))
  const key = deriveKey(password, Buffer.from(envelope.salt, 'base64'), envelope.iterations || PBKDF2_ITERATIONS)
  let vault
  try {
    vault = JSON.parse(decryptVault(envelope, key))
  } catch {
    console.error('Contraseña incorrecta o archivo dañado.')
    process.exit(1)
  }

  console.log('\nCuentas:')
  vault.accounts.forEach((a, i) => console.log(`  ${i + 1}. ${a.name} (${a.type})`))
  const account = vault.accounts[Number(await ask('Cuenta (tarjeta de crédito de la cuenta en pesos, número): ')) - 1]
  if (!account) {
    console.error('Cuenta inválida.')
    process.exit(1)
  }
  const owner = account.ownerType
    ? { ownerType: account.ownerType, ...(account.ownerId ? { ownerId: account.ownerId } : {}) }
    : { ownerType: 'HOUSEHOLD' }

  const expenseCats = vault.categories.filter((c) => c.kind === 'EXPENSE')
  const movements = []
  for (const p of PURCHASES) {
    let cat = findCategory(vault, p.categoryHint)
    if (!cat) {
      console.log(`\nNo encontré categoría para "${p.note}". Gastos:`)
      expenseCats.forEach((c, i) => console.log(`  ${i + 1}. ${c.name}`))
      cat = expenseCats[Number(await ask('Categoría (número): ')) - 1]
    }
    movements.push({
      id: randomUUID(),
      type: 'EXPENSE',
      amount: p.amount,
      currency: p.currency,
      date: p.date,
      accountId: account.id,
      ...(cat ? { categoryId: cat.id } : {}),
      ...owner,
      note: p.note
    })
    console.log(`+ ${p.date}  ${p.note}  ${p.amount} ${p.currency}  [${cat ? cat.name : 'sin categoría'}]  ${account.name}`)
  }

  if (DRY_RUN) return console.log('\n--dry-run: no se escribió nada.')
  vault.movements = vault.movements || []
  vault.movements.push(...movements)
  const newEnvelope = encryptVault(JSON.stringify(vault), key, Buffer.from(envelope.salt, 'base64'))
  await copyFile(VAULT_PATH, BACKUP_PATH)
  await writeFile(TEMP_PATH, JSON.stringify(newEnvelope), 'utf8')
  await rename(TEMP_PATH, VAULT_PATH)
  console.log(`\nListo. Backup en ${BACKUP_PATH}`)
}

main().catch((err) => {
  console.error('Error:', err.message)
  process.exit(1)
})
