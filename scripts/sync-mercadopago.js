#!/usr/bin/env node
'use strict'

/**
 * Carga la actividad de Mercado Pago (capturas del 19/10/26, 09–14 oct) y el
 * pago mínimo de la tarjeta Visa Galicia. Ajusta saldos como lo hace la app
 * y el pago de tarjeta (CARD_PAYMENT) baja la deuda con Banco Galicia.
 * Omite movimientos que ya existan (misma cuenta, fecha, monto y nota).
 * Corré en TU terminal con la app cerrada. Backup en vault.dat.bak.mp.
 *
 *   node scripts/sync-mercadopago.js --dry-run
 *   node scripts/sync-mercadopago.js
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
const BACKUP_PATH = `${VAULT_PATH}.bak.mp`
const TEMP_PATH = `${VAULT_PATH}.tmp.mp`

const PBKDF2_ITERATIONS = 600_000
const KEY_LENGTH_BYTES = 32
const IV_LENGTH_BYTES = 12

const TODAY = new Date().toISOString().slice(0, 10)
const CARD_MIN_PAYMENT_DEFAULT = 282000

// kind: E = gasto, I = ingreso, T = transferencia a cuenta propia, D = cuota de deuda
const ITEMS = [
  { date: '2026-10-09', kind: 'E', amount: 3500, note: 'Transferencia María Fernanda Silva' },
  { date: '2026-10-09', kind: 'E', amount: 37900, note: 'Blockout Entertainment', hint: 'salida' },
  { date: '2026-10-09', kind: 'E', amount: 8820, note: 'Osdepym', hint: 'salud' },
  { date: '2026-10-09', kind: 'E', amount: 2000, note: 'Transferencia Claudia Isabel Molina' },
  { date: '2026-10-09', kind: 'T', amount: 100000, note: 'Transferencia a cuenta propia' },
  { date: '2026-10-11', kind: 'I', amount: 1.53, currency: 'USD', note: 'Ingreso de dinero por transferencia' },
  { date: '2026-10-12', kind: 'E', amount: 3200, note: 'Transferencia Claudio Tadeo Gutiérrez' },
  { date: '2026-10-13', kind: 'E', amount: 3200, note: 'Transferencia Claudio Tadeo Gutiérrez' },
  { date: '2026-10-13', kind: 'I', amount: 15, note: 'Venta por suscripción - Membresía Standard Stocko', hint: 'venta' },
  { date: '2026-10-13', kind: 'E', amount: 3500, note: 'Transferencia María Fernanda Silva' },
  { date: '2026-10-13', kind: 'D', amount: 1045.16, note: 'Préstamo Personal - cuota' },
  { date: '2026-10-13', kind: 'D', amount: 3370.74, note: 'Créditos de Mercado Pago - cuota' },
  { date: '2026-10-14', kind: 'T', amount: 156934, note: 'Transferencia a cuenta propia' },
  { date: '2026-10-14', kind: 'I', amount: 15, note: 'Venta por suscripción - Membresía Deluxe Stocko', hint: 'venta' }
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
  return vault.categories.find((c) => c.kind === 'EXPENSE' && norm(c.name).includes(hint))
}

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const fmt = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 })

async function pickAccount(vault, label, filter = () => true) {
  const list = vault.accounts.filter(filter)
  list.forEach((a, i) => console.log(`  ${i + 1}. ${a.name} (${a.type}, saldo ${fmt(a.balance)})`))
  const account = list[Number(await ask(`${label} (número): `)) - 1]
  if (!account) {
    console.error('Cuenta inválida.')
    process.exit(1)
  }
  return account
}

async function pickCategory(vault, kind, hint, note) {
  const cats = vault.categories.filter((c) => c.kind === kind)
  const found = hint && cats.find((c) => norm(c.name).includes(hint))
  if (found) return found
  console.log(`\nCategoría para "${note}":`)
  cats.forEach((c, i) => console.log(`  ${i + 1}. ${c.name}`))
  return cats[Number(await ask('Número (enter = sin categoría): ')) - 1]
}

const ownerOf = (a) =>
  a.ownerType
    ? { ownerType: a.ownerType, ...(a.ownerId ? { ownerId: a.ownerId } : {}) }
    : { ownerType: 'HOUSEHOLD' }

async function main() {
  if (!existsSync(VAULT_PATH)) {
    console.error(`No encontré el vault en ${VAULT_PATH}.`)
    process.exit(1)
  }
  const password = await promptHidden('Contraseña del vault: ')
  const envelope = JSON.parse(await readFile(VAULT_PATH, 'utf8'))
  const key = deriveKey(password, Buffer.from(envelope.salt, 'base64'), envelope.iterations || PBKDF2_ITERATIONS)
  let vault
  try {
    vault = JSON.parse(decryptVault(envelope, key))
  } catch {
    console.error('Contraseña incorrecta o archivo dañado.')
    process.exit(1)
  }
  vault.movements = vault.movements || []
  vault.debts = vault.debts || []

  console.log('\nCuentas:')
  const mp = await pickAccount(vault, 'Cuenta Mercado Pago', (a) => a.type !== 'CREDIT_CARD')
  const owner = ownerOf(mp)
  const byId = (id) => vault.accounts.find((a) => a.id === id)
  const exists = (m) =>
    vault.movements.some(
      (x) => x.accountId === m.accountId && x.date === m.date && x.amount === m.amount && x.note === m.note
    )

  const newMovements = []
  const debtPayments = []
  const selfTransferTarget = {}

  for (const item of ITEMS) {
    const base = {
      id: randomUUID(),
      amount: item.amount,
      currency: item.currency || 'ARS',
      date: item.date,
      accountId: mp.id,
      ...owner,
      note: item.note
    }
    let m
    if (item.kind === 'T') {
      console.log(`\nDestino de ${fmt(item.amount)} del ${item.date}:`)
      const to = await pickAccount(vault, 'Cuenta destino', (a) => a.id !== mp.id && a.type !== 'CREDIT_CARD')
      selfTransferTarget[base.id] = to
      m = { ...base, type: 'TRANSFER', toAccountId: to.id }
    } else if (item.kind === 'I') {
      const cat = await pickCategory(vault, 'INCOME', item.hint, item.note)
      m = { ...base, type: 'INCOME', ...(cat ? { categoryId: cat.id } : {}) }
    } else {
      const cat = await pickCategory(vault, 'EXPENSE', item.hint, item.note)
      m = { ...base, type: 'EXPENSE', ...(cat ? { categoryId: cat.id } : {}) }
      if (item.kind === 'D') {
        const active = vault.debts.filter((d) => d.status === 'ACTIVE' && d.direction === 'OWED_BY_HOUSEHOLD')
        if (active.length) {
          console.log(`\n¿A qué deuda corresponde "${item.note}"?`)
          active.forEach((d, i) => console.log(`  ${i + 1}. ${d.name} (${d.counterparty}, saldo ${fmt(d.outstandingBalance)})`))
          const debt = active[Number(await ask('Número (enter = ninguna): ')) - 1]
          if (debt) debtPayments.push({ debt, amount: item.amount })
        }
      }
    }
    if (exists(m)) {
      console.log(`= ya existe: ${item.date} ${item.note} ${item.amount}`)
      continue
    }
    newMovements.push(m)
    console.log(`+ ${m.date}  ${m.type}  ${fmt(m.amount)} ${m.currency}  ${m.note}`)
  }

  // Pago mínimo de la tarjeta
  console.log('\nPago mínimo de tarjeta de crédito:')
  const card = await pickAccount(vault, 'Tarjeta', (a) => a.type === 'CREDIT_CARD')
  console.log(`  usedAmount actual: ${fmt(card.usedAmount || 0)}`)
  const amountAnswer = await ask(`Monto pagado (enter = ${CARD_MIN_PAYMENT_DEFAULT}): `)
  const cardAmount = amountAnswer ? Number(amountAnswer.replace(/\./g, '').replace(',', '.')) : CARD_MIN_PAYMENT_DEFAULT
  const dateAnswer = await ask(`Fecha del pago (enter = ${TODAY}): `)
  console.log('Cuenta desde la que pagaste:')
  const source = await pickAccount(vault, 'Cuenta origen', (a) => a.type !== 'CREDIT_CARD')
  const cardPayment = {
    id: randomUUID(),
    type: 'CARD_PAYMENT',
    amount: cardAmount,
    currency: 'ARS',
    date: dateAnswer || TODAY,
    accountId: card.id,
    toAccountId: source.id,
    ...ownerOf(card),
    note: 'Pago mínimo tarjeta'
  }
  if (!exists(cardPayment)) {
    newMovements.push(cardPayment)
    console.log(`+ ${cardPayment.date}  CARD_PAYMENT  ${fmt(cardAmount)}  ${card.name} <- ${source.name}`)
  }

  // Efectos sobre saldos (igual que movementThunks.applyMovementBalanceEffect)
  for (const m of newMovements) {
    const acc = byId(m.accountId)
    if (m.type === 'CARD_PAYMENT') {
      acc.usedAmount = Math.max((acc.usedAmount || 0) - m.amount, 0)
      byId(m.toAccountId).balance -= m.amount
      continue
    }
    if (m.currency === 'USD') continue // saldo ARS no cambia
    acc.balance += m.type === 'INCOME' ? m.amount : -m.amount
    if (m.type === 'TRANSFER') byId(m.toAccountId).balance += m.amount
  }
  for (const { debt, amount } of debtPayments) {
    debt.outstandingBalance = Math.max(debt.outstandingBalance - amount, 0)
    if (debt.installmentsTotal) debt.installmentsPaid = (debt.installmentsPaid || 0) + 1
    if (debt.outstandingBalance === 0) debt.status = 'PAID_OFF'
  }

  console.log(`\nSaldo calculado ${mp.name}: ${fmt(mp.balance)}`)
  const real = await ask('Saldo real en Mercado Pago (enter = dejar el calculado): ')
  if (real) mp.balance = Number(real.replace(/\./g, '').replace(',', '.'))

  if (DRY_RUN) return console.log('\n--dry-run: no se escribió nada.')
  if (!(await promptConfirm('\n¿Guardar? (s/n): '))) return console.log('Cancelado.')
  vault.movements.push(...newMovements)
  const newEnvelope = encryptVault(JSON.stringify(vault), key, Buffer.from(envelope.salt, 'base64'))
  await copyFile(VAULT_PATH, BACKUP_PATH)
  await writeFile(TEMP_PATH, JSON.stringify(newEnvelope), 'utf8')
  await rename(TEMP_PATH, VAULT_PATH)
  console.log(`Listo. Backup en ${BACKUP_PATH}`)
}

main().catch((err) => {
  console.error('Error:', err.message)
  process.exit(1)
})
