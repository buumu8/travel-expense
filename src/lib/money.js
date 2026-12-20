// All money is stored as INTEGER minor units (satang, won, yen...). Never floats.
const decCache = new Map()
export function decimals(currency) {
    if (!decCache.has(currency)) {
        const d = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits
        decCache.set(currency, d)
    }
    return decCache.get(currency)
}

const NARROW = new Set(['THB', 'KRW', 'JPY', 'USD', 'EUR', 'GBP', 'VND'])
const display = (c) => (NARROW.has(c) ? 'narrowSymbol' : 'symbol')

export function currencySymbol(currency) {
    return (
        new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: display(currency) })
            .formatToParts(0)
            .find((p) => p.type === 'currency')?.value ?? currency
    )
}

export function formatMoney(minor, currency) {
    const dec = decimals(currency)
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        currencyDisplay: display(currency),
        minimumFractionDigits: dec,
        maximumFractionDigits: dec,
    }).format(minor / 10 ** dec)
}

export const cleanNumber = (s) => s.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1')

export function parseToMinor(input, currency) {
    const dec = decimals(currency)
    const [i = '0', f = ''] = String(input).split('.')
    const frac = (f + '0'.repeat(dec)).slice(0, dec)
    return parseInt(i || '0', 10) * 10 ** dec + (dec ? parseInt(frac || '0', 10) : 0)
}

export function minorToInput(minor, currency) {
    const dec = decimals(currency)
    if (!dec) return String(minor)
    const s = String(minor).padStart(dec + 1, '0')
    return `${s.slice(0, -dec)}.${s.slice(-dec)}`.replace(/\.?0+$/, '')
}

export function displayInput(input) {
    const [i, f] = input.split('.')
    const int = Number(i || 0).toLocaleString('en-US')
    return f !== undefined ? `${int}.${f}` : int
}

/** Convert foreign minor units → THB satang (base + fee, rounded once each). */
export function toThb(amountMinor, currency, rate, feePct = 0) {
    const base = Math.round((amountMinor / 10 ** decimals(currency)) * rate * 100)
    const fee = Math.round((base * feePct) / 100)
    return { base, fee }
}

/** Equal split; leftover satang go to the first participants deterministically. */
export function splitEqual(total, ids) {
    const out = {}
    if (!ids.length) return out
    const q = Math.floor(total / ids.length)
    let r = total - q * ids.length
    for (const id of ids) {
        out[id] = q + (r > 0 ? 1 : 0)
        r--
    }
    return out
}