import { splitEqual } from './money'
import { dayKey } from './format'

export const realMembers = (t) => t.members.filter((m) => !m.isPot)
export const memberById = (t, id) => t.members.find((m) => m.id === id)

/** Personal expenses are visible only to their creator. */
export const visibleExpenses = (t, meId) => t.expenses.filter((e) => e.type === 'group' || e.createdBy === meId)

export function unseenCount(t, meId) {
    const seen = t.seen?.[meId] ?? ''
    return t.activity.filter((a) => a.at > seen && a.by !== meId).length
}

export function isUnseen(t, meId, e) {
    const last = e.history.at(-1)
    return e.type === 'group' && last.at > (t.seen?.[meId] ?? '') && last.by !== meId
}

export function canEditExpense(t, me, e) {
    if (e.voided || t.status !== 'active') return false
    if (e.type === 'personal') return e.createdBy === me.id
    return e.createdBy === me.id || t.organizerId === me.id
}

export function canConfirmCard(t, me, e) {
    if (e.voided || e.cardStatus !== 'pending' || t.status === 'locked') return false
    return e.paidBy === me.id || e.createdBy === me.id || t.organizerId === me.id
}

export function methodSpent(t, method) {
    return t.expenses
        .filter((e) => !e.voided && e.methodId === method.id && e.currency === method.currency)
        .reduce((s, e) => s + e.amountMinor, 0)
}

export function myStats(t, meId) {
    let groupShare = 0
    let personal = 0
    let absorbed = 0
    for (const e of t.expenses) {
        if (e.voided) continue
        if (e.type === 'personal') {
            if (e.createdBy === meId) personal += e.thbSatang + (e.feeIncluded ? 0 : e.feeSatang || 0)
            continue
        }
        groupShare += splitEqual(e.thbSatang, e.participants)[meId] ?? 0
        if (e.paidBy === meId && !e.feeIncluded) absorbed += e.feeSatang || 0
    }
    return { groupShare, personal, absorbed, total: groupShare + personal + absorbed }
}

export function groupByDay(expenses, tz) {
    const map = new Map()
    for (const e of expenses) {
        const k = dayKey(e.createdAt, tz)
        if (!map.has(k)) map.set(k, [])
        map.get(k).push(e)
    }
    return [...map.entries()]
}