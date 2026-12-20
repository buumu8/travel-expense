import { decimals, toThb } from './money'

const KEY = 'nk-fx'
// Rough offline fallbacks (THB per 1 unit). Marked provisional; replace server-side later.
const FALLBACK = { KRW: 0.024, JPY: 0.22, TWD: 1.05, CNY: 4.6, HKD: 4.3, SGD: 25, VND: 0.0013, USD: 33.5, GBP: 43, EUR: 36.5 }

export async function getRateToTHB(currency) {
    const at = new Date().toISOString()
    if (currency === 'THB') return { rate: 1, source: 'THB', at, provisional: false }
    const day = at.slice(0, 10)
    const cache = JSON.parse(localStorage.getItem(KEY) || '{}')
    const hit = cache[currency]
    if (hit && hit.day === day) return hit
    try {
        if (!navigator.onLine) throw new Error('offline')
        const res = await fetch(`https://api.frankfurter.app/latest?from=${currency}&to=THB`)
        if (!res.ok) throw new Error(`fx ${res.status}`)
        const json = await res.json()
        const entry = { rate: json.rates.THB, source: 'ECB (Frankfurter)', day, at, provisional: false }
        cache[currency] = entry
        localStorage.setItem(KEY, JSON.stringify(cache))
        return entry
    } catch {
        if (hit) return { ...hit, provisional: true }
        return { rate: FALLBACK[currency] ?? 1, source: 'ค่าประมาณ (ออฟไลน์)', day, at, provisional: true }
    }
}

export function cashRate(method) {
    if (!method?.foreignMinor) return null
    return method.thbSatang / 100 / (method.foreignMinor / 10 ** decimals(method.currency))
}

/** Freeze the THB value of an expense at save time. Never recalculated later. */
export function priceWith(trip, { amountMinor, currency, method, fx }) {
    const at = new Date().toISOString()
    const feeIncluded = trip.feePolicy === 'shared'
    if (currency === 'THB') {
        return { rate: 1, rateSource: 'THB', rateAt: at, provisional: false, feePct: 0, feeSatang: 0, feeIncluded, thbSatang: amountMinor, cardStatus: null }
    }
    if (method?.type === 'cash' && method.currency === currency && cashRate(method)) {
        const rate = cashRate(method)
        const { base } = toThb(amountMinor, currency, rate)
        return { rate, rateSource: 'เรทเงินสดที่แลก/ถอนไว้ (เฉลี่ย)', rateAt: at, provisional: false, feePct: 0, feeSatang: 0, feeIncluded, thbSatang: base, cardStatus: null }
    }
    const feePct = method?.type === 'card' ? Number(method.feePct) || 0 : 0
    const { base, fee } = toThb(amountMinor, currency, fx.rate, feePct)
    return {
        rate: fx.rate,
        rateSource: fx.source,
        rateAt: fx.at,
        provisional: !!fx.provisional,
        feePct,
        feeSatang: fee,
        feeIncluded,
        thbSatang: feeIncluded ? base + fee : base,
        cardStatus: method?.type === 'card' ? 'pending' : null,
    }
}