# Importar movimientos a Gastito (script de uso habitual)

Carga movimientos en tu cuenta de la nube desde un JSON, sin abrir la app.
Script: `scripts/import-to-cloud.mjs`. Comando: `npm run importar`.

## Setup (una sola vez)

En `.env` o `.env.local` (ambos en `.gitignore`):

```
GASTITO_EMAIL=tu@mail.com
GASTITO_PASSWORD=...
GASTITO_HOUSEHOLD_KEY=...
```

Lo que falte lo pide en la terminal. Necesita también `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (ya están en `.env`).

## Uso

1. Cerrá la app en el navegador.
2. Escribí los movimientos en `scripts/import-data.json` (en `.gitignore`).
3. Corré en una terminal, dentro del proyecto:

```
npm run importar                              # lee scripts/import-data.json
npm run importar -- ruta/otro.json            # otro archivo
npm run importar -- --dry-run                 # solo muestra qué haría, no guarda
npm run importar -- --yes                     # no pide confirmación
```

Muestra el resumen, pide `s/n` y deja un respaldo `gastito-respaldo-antes-de-importar-*.dat` antes de guardar.
El aviso `DEP0040 punycode` es inofensivo.

## Archivo mínimo

Alcanza con `batch` y `movements`. En `account` / `toAccount` va parte del nombre de una cuenta existente (sin importar mayúsculas ni tildes).

```json
{
  "batch": "2026-12-20",
  "movements": [
    { "key": "cafe", "account": "lemon", "date": "2026-12-20", "amount": 10, "note": "Café" },
    { "key": "sueldo", "account": "lemon", "date": "2026-12-20", "type": "INCOME", "amount": 400, "note": "Sueldo" },
    { "key": "pago-tarjeta", "account": "galicia", "toAccount": "lemon", "type": "CARD_PAYMENT",
      "currency": "ARS", "date": "2026-12-20", "amount": 39250, "note": "Pago tarjeta con 25 USDT" }
  ]
}
```

Tipos (`type`): `EXPENSE` (default), `INCOME`, `TRANSFER` (de `account` a `toAccount`), `CARD_PAYMENT` (`account` = tarjeta, `toAccount` = desde dónde se paga).
Formato completo (cuentas, pagos, deudas, inversiones): `scripts/import-data.example.json`.

## Reglas a recordar

- **Cambiá `batch` y usá `key` distintas en cada archivo.** El id es `import-<batch>-<key>`: mismo batch + key = no se repite. Además omite un movimiento igual (misma cuenta, tipo, monto y fecha) ya cargado a mano.
- **Si el nombre coincide con varias cuentas** (ej. "lemon" con "Lemon USDT" y "Lemon pesos"), corta y lista las candidatas: usá un nombre más específico.
- **Los saldos de cuentas no se tocan**, salvo que declares la cuenta en `accounts` con `"balance": N, "setBalance": true`.
- **Tarjeta:** un `CARD_PAYMENT` baja lo usado de la tarjeta. Va en pesos (`"currency": "ARS"`) para que cancele consumos en pesos; los dólares pagados van en la nota. Cada cuenta tiene una sola moneda: USDT = cuenta en USD, pesos = otra cuenta.
- Los movimientos importados no mueven saldos (se asume que el saldo ya es el real).
- Si otro dispositivo guardó mientras tanto, no guarda nada: cerrá la app y reintentá.
- Nunca commitees `import-data*.json`, `.env` ni los `.dat` de respaldo.
