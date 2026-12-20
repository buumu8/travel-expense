import { CATEGORIES } from '../config'
import { formatMoney } from './money'

export const catOf = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.at(-1)
export const expenseLabel = (e) => e.note?.trim() || catOf(e.category).label

export const fmtTime = (iso, tz) => new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: tz })
export const fmtDay = (iso, tz) => new Date(iso).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz })
export const fmtDateTime = (iso, tz) => `${fmtDay(iso, tz)} ${fmtTime(iso, tz)}`
export const dayKey = (iso, tz) => new Date(iso).toLocaleDateString('en-CA', { timeZone: tz })
const fmtDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
export const fmtRange = (a, b) => `${fmtDate(a)} – ${fmtDate(b)}`

export const addDays = (d, n) => {
    const x = new Date(`${d}T00:00:00Z`)
    x.setUTCDate(x.getUTCDate() + n)
    return x.toISOString().slice(0, 10)
}
export const diffDays = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000)

export function maskEmail(email = '') {
    const [u, d] = email.split('@')
    if (!d) return email
    return `${u.slice(0, 2)}${'•'.repeat(Math.max(1, u.length - 2))}@${d}`
}

/** Human-readable change list, snapshotted at edit time (immutable history). */
export function diffExpense(trip, b, patch) {
    const a = { ...b, ...patch }
    const name = (id) => trip.members.find((m) => m.id === id)?.nickname ?? '?'
    const meth = (id) => trip.methods.find((m) => m.id === id)?.nickname ?? 'ไม่ระบุ'
    const typeTh = (t) => (t === 'group' ? 'กลุ่ม' : 'ส่วนตัว')
    const out = []
    if (b.amountMinor !== a.amountMinor || b.currency !== a.currency) {
        out.push({ field: 'amount', text: `ยอด ${formatMoney(b.amountMinor, b.currency)} → ${formatMoney(a.amountMinor, a.currency)}` })
    } else if (b.thbSatang !== a.thbSatang) {
        out.push({ field: 'thb', text: `มูลค่าบาท ${formatMoney(b.thbSatang, 'THB')} → ${formatMoney(a.thbSatang, 'THB')}` })
    }
    if (b.category !== a.category) out.push({ field: 'category', text: `หมวด ${catOf(b.category).emoji} → ${catOf(a.category).emoji}` })
    if (b.type !== a.type) out.push({ field: 'type', text: `${typeTh(b.type)} → ${typeTh(a.type)}` })
    if (b.paidBy !== a.paidBy) out.push({ field: 'paidBy', text: `คนจ่าย ${name(b.paidBy)} → ${name(a.paidBy)}` })
    if ([...b.participants].sort().join() !== [...a.participants].sort().join()) {
        out.push({ field: 'participants', text: `คนหาร ${b.participants.map(name).join(', ')} → ${a.participants.map(name).join(', ')}` })
    }
    if ((b.methodId ?? null) !== (a.methodId ?? null)) out.push({ field: 'method', text: `ช่องทาง ${meth(b.methodId)} → ${meth(a.methodId)}` })
    if ((b.note || '') !== (a.note || '')) out.push({ field: 'note', text: `โน้ต "${b.note || '-'}" → "${a.note || '-'}"` })
    if ((b.location || '') !== (a.location || '')) out.push({ field: 'location', text: `สถานที่ "${b.location || '-'}" → "${a.location || '-'}"` })
    return out
}