import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { POT_ID, FEE_POLICIES } from '../config'
import { uid, makeInviteCode } from '../lib/id'
import { formatMoney } from '../lib/money'
import { diffExpense, expenseLabel } from '../lib/format'

// NOTE: Local-only data layer for the demo. Replace with Supabase (same action names) later.
const now = () => new Date().toISOString()

function log(trip, by, type, text, extra = {}, { reset = true } = {}) {
    trip.activity.push({ id: uid(), at: now(), by, type, text, ...extra })
    if (reset) trip.confirmations = {} // any change → everyone must re-check before lock
}

export const useStore = create(
    persist(
        (set, get) => {
            const mutate = (tripId, fn) =>
                set((s) => {
                    if (!s.trips[tripId]) return {}
                    const trip = structuredClone(s.trips[tripId])
                    fn(trip, s.user)
                    return { trips: { ...s.trips, [tripId]: trip } }
                })
            const meOf = (trip, user) => trip.members.find((m) => m.userId === user?.id)

            return {
                user: null,
                trips: {},
                prefs: {},

                // ---------- account ----------
                loginUser: (p) =>
                    set((s) => ({
                        user:
                            s.user?.lineUserId === p.userId
                                ? s.user
                                : { id: uid(), lineUserId: p.userId, suggestedName: p.displayName ?? '', nickname: '', emoji: '😎', email: '', consentAt: null, analytics: false },
                    })),
                acceptConsent: (analytics) => set((s) => ({ user: { ...s.user, consentAt: now(), analytics } })),
                saveProfile: ({ nickname, emoji, email }) =>
                    set((s) => {
                        const trips = {}
                        for (const [id, t] of Object.entries(s.trips)) {
                            trips[id] = { ...t, members: t.members.map((m) => (m.userId === s.user.id ? { ...m, nickname, emoji } : m)) }
                        }
                        const { suggestedName, ...rest } = s.user // drop LINE display name
                        return { user: { ...rest, nickname, emoji, email }, trips }
                    }),
                deleteAccount: () => set({ user: null, trips: {}, prefs: {} }),
                setView: (tripId, v) => set((s) => ({ prefs: { ...s.prefs, [tripId]: v } })),

                // ---------- trips ----------
                createTrip: ({ placeholders, ...d }) => {
                    const user = get().user
                    const id = uid()
                    const meId = uid()
                    const trip = {
                        id, ...d,
                        settlementCurrency: 'THB', plan: 'free', status: 'active',
                        organizerId: meId, inviteCode: makeInviteCode(),
                        members: [
                            { id: meId, userId: user.id, nickname: user.nickname, emoji: user.emoji },
                            ...placeholders.map((n) => ({ id: uid(), userId: null, nickname: n, emoji: '🙂' })),
                            { id: POT_ID, userId: null, nickname: 'น้องกลาง', emoji: '🐷', isPot: true },
                        ],
                        methods: [], expenses: [], transfers: [], activity: [],
                        seen: {}, confirmations: {}, lastMethod: {}, createdAt: now(),
                    }
                    log(trip, meId, 'trip', `${user.nickname} สร้างทริป ${trip.name}`)
                    set((s) => ({ trips: { ...s.trips, [id]: trip } }))
                    return id
                },
                joinTrip: (tripId, placeholderId) =>
                    mutate(tripId, (trip, user) => {
                        if (meOf(trip, user)) return
                        const ph = trip.members.find((m) => m.id === placeholderId && !m.userId && !m.isPot)
                        if (ph) {
                            const old = ph.nickname
                            Object.assign(ph, { userId: user.id, nickname: user.nickname, emoji: user.emoji })
                            log(trip, ph.id, 'member', `${user.nickname} เข้าร่วมทริป (รับชื่อ "${old}")`)
                            return
                        }
                        const m = { id: uid(), userId: user.id, nickname: user.nickname, emoji: user.emoji }
                        trip.members.splice(trip.members.length - 1, 0, m) // pot stays last
                        log(trip, m.id, 'member', `${user.nickname} เข้าร่วมทริป`)
                    }),
                addPlaceholder: (tripId, nickname) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        trip.members.splice(trip.members.length - 1, 0, { id: uid(), userId: null, nickname, emoji: '🙂' })
                        log(trip, me.id, 'member', `${me.nickname} เพิ่ม "${nickname}" รอเข้าร่วม`)
                    }),
                regenerateInvite: (tripId) => mutate(tripId, (trip) => { trip.inviteCode = makeInviteCode() }),
                updateSettings: (tripId, patch) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        const parts = []
                        if (patch.feePolicy && patch.feePolicy !== trip.feePolicy) parts.push(`ค่าธรรมเนียม: ${FEE_POLICIES[patch.feePolicy].short}`)
                        if (patch.digestTime && patch.digestTime !== trip.digestTime) parts.push(`สรุปรายวัน ${patch.digestTime}`)
                        Object.assign(trip, patch)
                        if (parts.length) log(trip, me.id, 'settings', `${me.nickname} เปลี่ยน ${parts.join(' · ')}`)
                    }),
                setStatus: (tripId, status) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        trip.status = status
                        const text = { active: 'เปิดทริปอีกครั้ง', settling: 'จบทริป เริ่มตรวจยอด', locked: 'ล็อกทริปแล้ว 🔒' }[status]
                        log(trip, me.id, 'status', `${me.nickname} ${text}`, {}, { reset: false })
                    }),
                confirmCheck: (tripId) => mutate(tripId, (trip, user) => { trip.confirmations[meOf(trip, user).id] = now() }),
                markSeen: (tripId) => mutate(tripId, (trip, user) => { trip.seen[meOf(trip, user).id] = now() }),

                // ---------- expenses ----------
                addExpense: (tripId, data) => {
                    const id = uid()
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        const t = now()
                        const e = { id, ...data, createdBy: me.id, createdAt: t, updatedAt: t, voided: false, history: [{ at: t, by: me.id, action: 'create' }] }
                        trip.expenses.push(e)
                        trip.lastMethod[me.id] = data.methodId ?? null
                        if (e.type === 'group') log(trip, me.id, 'create', `${me.nickname} เพิ่ม "${expenseLabel(e)}" ${formatMoney(e.amountMinor, e.currency)}`, { expenseId: id })
                    })
                    return id
                },
                updateExpense: (tripId, id, patch, reason = '') =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        const e = trip.expenses.find((x) => x.id === id)
                        if (!e) return
                        const changes = diffExpense(trip, e, patch)
                        if (!changes.length) return
                        const wasGroup = e.type === 'group'
                        Object.assign(e, patch, { updatedAt: now() })
                        e.history.push({ at: now(), by: me.id, action: 'edit', changes, reason })
                        if (wasGroup || e.type === 'group') {
                            log(trip, me.id, 'edit', `${me.nickname} แก้ไข "${expenseLabel(e)}": ${changes.map((c) => c.text).join(' · ')}`, {
                                expenseId: id, reason, flagged: e.createdBy !== me.id,
                            })
                        }
                    }),
                voidExpense: (tripId, id, reason) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        const e = trip.expenses.find((x) => x.id === id)
                        Object.assign(e, { voided: true, voidReason: reason, updatedAt: now() })
                        e.history.push({ at: now(), by: me.id, action: 'void', reason })
                        if (e.type === 'group') {
                            log(trip, me.id, 'void', `${me.nickname} ยกเลิก "${expenseLabel(e)}" ${formatMoney(e.amountMinor, e.currency)}`, {
                                expenseId: id, reason, flagged: e.createdBy !== me.id,
                            })
                        }
                    }),
                confirmCard: (tripId, id, actualSatang) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        const e = trip.expenses.find((x) => x.id === id)
                        const base = Math.round(actualSatang / (1 + (e.feePct || 0) / 100))
                        const next = e.feeIncluded ? actualSatang : base
                        const text = `ยอดบัตรจริง ${formatMoney(actualSatang, 'THB')} (ประมาณไว้ ${formatMoney(e.thbSatang, 'THB')})`
                        Object.assign(e, { estimatedSatang: e.thbSatang, thbSatang: next, feeSatang: actualSatang - base, cardStatus: 'confirmed', updatedAt: now() })
                        e.history.push({ at: now(), by: me.id, action: 'confirm', changes: [{ field: 'thb', text }] })
                        if (e.type === 'group') log(trip, me.id, 'confirm', `${me.nickname} ยืนยัน "${expenseLabel(e)}": ${text}`, { expenseId: id })
                    }),

                // ---------- wallets ----------
                addMethod: (tripId, m) => mutate(tripId, (trip) => { trip.methods.push({ id: uid(), ...m }) }),
                removeMethod: (tripId, id) =>
                    mutate(tripId, (trip) => {
                        if (trip.expenses.some((e) => e.methodId === id)) return
                        trip.methods = trip.methods.filter((m) => m.id !== id)
                    }),
                exchangeCash: (tripId, { source, target, currency, foreignMinor, thbSatang }) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        let w = trip.methods.find((m) => m.type === 'cash' && m.ownerId === target && m.currency === currency)
                        if (!w) {
                            w = { id: uid(), type: 'cash', ownerId: target, currency, nickname: target === POT_ID ? `เงินสดกองกลาง ${currency}` : `เงินสด ${currency}`, foreignMinor: 0, thbSatang: 0, lots: [] }
                            trip.methods.push(w)
                        }
                        w.foreignMinor += foreignMinor
                        w.thbSatang += thbSatang
                        w.lots.push({ at: now(), by: me.id, source, foreignMinor, thbSatang })
                        if (target === POT_ID && source !== POT_ID) {
                            trip.transfers.push({ id: uid(), kind: 'contribution', fromId: source, toId: POT_ID, thbSatang, at: now(), by: me.id, status: 'received' })
                        }
                        if (target === POT_ID) {
                            const who = trip.members.find((m) => m.id === source)?.nickname
                            log(trip, me.id, 'cash', `${me.nickname} แลก/ถอน ${formatMoney(foreignMinor, currency)} เข้ากองกลาง (${formatMoney(thbSatang, 'THB')} จาก ${who})`)
                        }
                    }),
                contribute: (tripId, { fromId, thbSatang }) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        trip.transfers.push({ id: uid(), kind: 'contribution', fromId, toId: POT_ID, thbSatang, at: now(), by: me.id, status: 'received' })
                        const who = trip.members.find((m) => m.id === fromId)?.nickname
                        log(trip, me.id, 'contribution', `${who} เติมกองกลาง ${formatMoney(thbSatang, 'THB')} (บันทึกโดย ${me.nickname})`)
                    }),
                recordSettlement: (tripId, { fromId, toId, thbSatang }) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        trip.transfers.push({ id: uid(), kind: 'settlement', fromId, toId, thbSatang, at: now(), by: me.id, status: 'sent' })
                        const n = (id) => trip.members.find((m) => m.id === id)?.nickname
                        log(trip, me.id, 'settlement', `${n(fromId)} โอนให้ ${n(toId)} ${formatMoney(thbSatang, 'THB')}`, {}, { reset: false })
                    }),
                markReceived: (tripId, transferId) =>
                    mutate(tripId, (trip, user) => {
                        const me = meOf(trip, user)
                        const t = trip.transfers.find((x) => x.id === transferId)
                        t.status = 'received'
                        log(trip, me.id, 'settlement', `${me.nickname} ยืนยันได้รับเงิน ${formatMoney(t.thbSatang, 'THB')}`, {}, { reset: false })
                    }),
            }
        },
        { name: 'nongklang-v1', version: 1 },
    ),
)