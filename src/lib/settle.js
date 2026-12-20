import { splitEqual } from './money'

/** Balance in THB satang. Positive = others owe this member. Pot is a member. */
export function computeBalances(trip) {
    const bal = Object.fromEntries(trip.members.map((m) => [m.id, 0]))
    for (const e of trip.expenses) {
        if (e.voided || e.type !== 'group') continue
        bal[e.paidBy] = (bal[e.paidBy] ?? 0) + e.thbSatang
        for (const [id, share] of Object.entries(splitEqual(e.thbSatang, e.participants))) {
            bal[id] = (bal[id] ?? 0) - share
        }
    }
    for (const t of trip.transfers) {
        bal[t.fromId] = (bal[t.fromId] ?? 0) + t.thbSatang
        bal[t.toId] = (bal[t.toId] ?? 0) - t.thbSatang
    }
    return bal
}

/** Greedy minimum-transfer settlement. */
export function minTransfers(bal) {
    const debt = []
    const cred = []
    for (const [id, v] of Object.entries(bal)) {
        if (v <= -1) debt.push({ id, amt: -v })
        else if (v >= 1) cred.push({ id, amt: v })
    }
    debt.sort((a, b) => b.amt - a.amt)
    cred.sort((a, b) => b.amt - a.amt)
    const out = []
    let i = 0
    let j = 0
    while (i < debt.length && j < cred.length) {
        const x = Math.min(debt[i].amt, cred[j].amt)
        out.push({ from: debt[i].id, to: cred[j].id, amount: x })
        debt[i].amt -= x
        cred[j].amt -= x
        if (debt[i].amt === 0) i++
        if (cred[j].amt === 0) j++
    }
    return out
}