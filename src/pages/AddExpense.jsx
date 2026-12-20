import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { X, ChevronDown, Users, CreditCard, Banknote, Wallet, Plus, Delete, Lock, Check, TriangleAlert } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { useOnline } from '../hooks/useOnline'
import { useRate } from '../hooks/useRate'
import { useStore } from '../store/useStore'
import { CATEGORIES, COUNTRIES } from '../config'
import { Button, Segmented, Chip, Avatar, Sheet, Field, inputCls, Empty, cx } from '../components/ui'
import { decimals, parseToMinor, minorToInput, displayInput, currencySymbol, formatMoney, splitEqual } from '../lib/money'
import { getRateToTHB, priceWith } from '../lib/fx'
import { realMembers, canEditExpense } from '../lib/trip'
import { checkSensitive } from '../lib/privacy'
import { useGoBack } from '../hooks/useGoBack'

export default function AddExpense() {
    const { trip, me, isOrganizer } = useTrip()
    const goBack = useGoBack()
    const { expenseId } = useParams()
    if (!trip || !me) return <Navigate to="/trips" replace />
    const existing = expenseId ? trip.expenses.find((e) => e.id === expenseId) : null
    if (expenseId && !existing) return <Navigate to={`/t/${trip.id}`} replace />
    return <ExpenseForm key={expenseId ?? 'new'} trip={trip} me={me} isOrganizer={isOrganizer} existing={existing} />
}

function Numpad({ dec, onPress }) {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', dec > 0 ? '.' : '', '0', 'del']
    return (
        <div className="grid grid-cols-3 gap-1.5">
            {keys.map((k, i) =>
                k === '' ? (
                    <span key={i} />
                ) : (
                    <button key={i} type="button" onClick={() => onPress(k)} className="h-12 rounded-2xl bg-slate-50 text-xl font-semibold text-slate-800 transition active:scale-95 active:bg-slate-200">
                        {k === 'del' ? <Delete className="mx-auto size-6" /> : k}
                    </button>
                ),
            )}
        </div>
    )
}

function ExpenseForm({ trip, me, existing }) {
    const nav = useNavigate()
    const online = useOnline()
    const addExpense = useStore((s) => s.addExpense)
    const updateExpense = useStore((s) => s.updateExpense)
    const real = realMembers(trip)
    const isEdit = !!existing
    const lastMethod = trip.lastMethod?.[me.id]

    const [input, setInput] = useState(existing ? minorToInput(existing.amountMinor, existing.currency) : '')
    const [currency, setCurrency] = useState(existing?.currency ?? trip.currency)
    const [category, setCategory] = useState(existing?.category ?? null)
    const [type, setType] = useState(existing?.type ?? 'group')
    const [paidBy, setPaidBy] = useState(existing?.paidBy ?? me.id)
    const [participants, setParticipants] = useState(existing?.participants ?? real.map((m) => m.id))
    const [methodId, setMethodId] = useState(existing ? existing.methodId : trip.methods.some((m) => m.id === lastMethod) ? lastMethod : null)
    const [note, setNote] = useState(existing?.note ?? '')
    const [location, setLocation] = useState(existing?.location ?? '')
    const [showMore, setShowMore] = useState(!!(existing?.note || existing?.location))
    const [sheet, setSheet] = useState(null)
    const [reason, setReason] = useState('')
    const [saving, setSaving] = useState(false)
    const fx = useRate(currency)

    const back = isEdit ? `/t/${trip.id}/e/${existing.id}` : `/t/${trip.id}`
    const dec = decimals(currency)
    const amountMinor = input ? parseToMinor(input, currency) : 0
    const effectivePayer = type === 'personal' ? me.id : paidBy
    const payer = trip.members.find((m) => m.id === effectivePayer)
    const payerMethods = trip.methods.filter((m) => m.ownerId === effectivePayer && (m.type === 'card' || m.currency === currency))
    const method = payerMethods.find((m) => m.id === methodId) ?? null
    const preview = fx && amountMinor ? priceWith(trip, { amountMinor, currency, method, fx }) : null
    const sensitive = checkSensitive(`${note} ${location}`)
    const editingOthers = isEdit && existing.createdBy !== me.id
    const currencies = [...new Set([trip.currency, 'THB'])]
    const flag = COUNTRIES.find((c) => c.currency === currency)?.flag ?? '💱'
    const valid = amountMinor > 0 && !!category && (type === 'personal' || participants.length > 0) && !sensitive.block

    // Locks: trip status, permission, offline editing
    if (!isEdit && trip.status !== 'active') return <LockedScreen back={back} text="ทริปนี้ปิดรับรายการใหม่แล้ว" />
    if (isEdit && !canEditExpense(trip, me, existing)) return <LockedScreen back={back} text="คุณไม่มีสิทธิ์แก้ไขรายการนี้ หรือทริปถูกล็อกแล้ว" />
    if (isEdit && !online) return <LockedScreen back={back} text="ต้องออนไลน์เพื่อแก้ไขรายการ เพื่อให้ทุกคนเห็นประวัติตรงกัน" />

    function press(k) {
        setInput((prev) => {
            if (k === 'del') return prev.slice(0, -1)
            if (k === '.') return dec === 0 || prev.includes('.') ? prev : `${prev || '0'}.`
            if (prev.includes('.') && prev.split('.')[1].length >= dec) return prev
            if (prev.replace('.', '').length >= 10) return prev
            return prev === '0' ? k : prev + k
        })
    }

    function changeCurrency(c) {
        setCurrency(c)
        if (decimals(c) === 0) setInput((i) => i.split('.')[0])
        setSheet(null)
    }

    function toggleParticipant(id) {
        setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : real.filter((m) => p.includes(m.id) || m.id === id).map((m) => m.id)))
    }

    async function save(withReason) {
        if (editingOthers && !withReason) {
            setSheet('reason')
            return
        }
        setSaving(true)
        const data = {
            type, amountMinor, currency, category,
            paidBy: effectivePayer,
            participants: type === 'personal' ? [me.id] : participants,
            methodId: method?.id ?? null,
            note: note.trim(), location: location.trim(),
        }
        const moneySame = isEdit && existing.amountMinor === amountMinor && existing.currency === currency && existing.methodId === data.methodId
        if (!moneySame) {
            const rate = await getRateToTHB(currency)
            Object.assign(data, priceWith(trip, { amountMinor, currency, method, fx: rate }), { pendingSync: !navigator.onLine })
        }
        if (isEdit) {
            updateExpense(trip.id, existing.id, data, withReason || '')
            nav(goBack)
        } else {
            addExpense(trip.id, data)
            nav(`/t/${trip.id}`, { replace: true })
        }
    }

    return (
        <div className="flex min-h-dvh flex-col bg-white">
            <header className="pt-safe flex h-14 items-center px-2">
                <button onClick={() => nav(goBack)} aria-label="ปิด" className="grid size-10 place-items-center rounded-full active:bg-slate-100">
                    <X className="size-5" />
                </button>
                <h1 className="flex-1 text-center font-semibold">{isEdit ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}</h1>
                <span className="size-10" />
            </header>

            <div className="flex-1 overflow-y-auto px-4">
                {/* 1. Amount + 2. Currency */}
                <div className="py-3 text-center">
                    <button onClick={() => setSheet('currency')} className="mb-2 inline-flex h-8 items-center gap-1 rounded-full bg-slate-100 px-3 text-sm font-semibold">
                        {flag} {currency} <ChevronDown className="size-4" />
                    </button>
                    <p className={cx('break-all text-5xl font-bold tracking-tight tabular-nums', !input && 'text-slate-300')}>
                        <span className="mr-1 align-top text-2xl text-slate-400">{currencySymbol(currency)}</span>
                        {input ? displayInput(input) : '0'}
                    </p>
                    <p className="mt-1 h-5 text-sm text-slate-500">
                        {preview && currency !== 'THB' && (
                            <>
                                ≈ {formatMoney(preview.thbSatang, 'THB')}
                                {method?.type === 'card' && ` · ${trip.feePolicy === 'shared' ? 'รวม' : 'ไม่รวม'}ค่าธรรมเนียม ${method.feePct}%`}
                                {preview.provisional && ' · เรทชั่วคราว'}
                            </>
                        )}
                    </p>
                </div>

                {/* 3. Category */}
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                    {CATEGORIES.map((c) => (
                        <button
                            key={c.id}
                            onClick={() => setCategory(c.id)}
                            className={cx('flex w-[68px] shrink-0 flex-col items-center gap-0.5 rounded-2xl py-2 text-xs font-medium transition active:scale-95', category === c.id ? 'bg-brand-50 text-brand-700 ring-2 ring-brand-500' : 'bg-slate-50 text-slate-600')}
                        >
                            <span className="text-2xl">{c.emoji}</span>
                            {c.label}
                        </button>
                    ))}
                </div>

                {/* 4. Group or personal */}
                <div className="mt-3">
                    <Segmented value={type} onChange={setType} options={[{ value: 'group', label: '👥 กลุ่ม' }, { value: 'personal', label: '🔒 ส่วนตัว' }]} />
                </div>

                {/* Smart defaults as chips */}
                <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
                    {type === 'group' && (
                        <>
                            <Chip onClick={() => setSheet('payer')}>
                                <Avatar member={payer} size="xs" /> {payer.id === me.id ? 'ฉัน' : payer.nickname}จ่าย
                            </Chip>
                            <Chip onClick={() => setSheet('split')}>
                                <Users className="size-4" /> หาร{participants.length === real.length ? 'ทุกคน' : ` ${participants.length} คน`}
                            </Chip>
                        </>
                    )}
                    <Chip onClick={() => setSheet('method')}>
                        {method?.type === 'card' ? <CreditCard className="size-4" /> : method?.type === 'cash' ? <Banknote className="size-4" /> : <Wallet className="size-4" />}
                        {method?.nickname ?? 'ช่องทางจ่าย'}
                    </Chip>
                    <Chip active={showMore} onClick={() => setShowMore((v) => !v)}>
                        <Plus className="size-4" /> โน้ต/สถานที่
                    </Chip>
                </div>

                {type === 'personal' && <p className="mt-2 text-xs text-slate-500">🔒 รายการส่วนตัวเห็นเฉพาะคุณ ไม่นับรวมยอดกลุ่ม</p>}

                {showMore && (
                    <div className="mt-3 space-y-2">
                        <input className={inputCls} value={note} maxLength={60} onChange={(e) => setNote(e.target.value)} placeholder="โน้ต เช่น ราเมงร้านดัง" />
                        <input className={inputCls} value={location} maxLength={60} onChange={(e) => setLocation(e.target.value)} placeholder="สถานที่ (ไม่บังคับ)" />
                    </div>
                )}
                {sensitive.message && (
                    <p className={cx('mt-2 flex items-center gap-1 text-xs', sensitive.block ? 'text-red-600' : 'text-amber-600')}>
                        <TriangleAlert className="size-3.5" /> {sensitive.message}
                    </p>
                )}
                <div className="h-4" />
            </div>

            <div className="pb-safe border-t border-slate-100 bg-white px-3 pt-2">
                <Numpad dec={dec} onPress={press} />
                <Button className="mt-2 w-full" size="lg" disabled={!valid || saving} onClick={() => save()}>
                    {amountMinor > 0 && !category ? 'เลือกหมวดหมู่ก่อน' : saving ? 'กำลังบันทึก…' : 'บันทึก'}
                </Button>
            </div>

            {/* Sheets */}
            <Sheet open={sheet === 'currency'} onClose={() => setSheet(null)} title="สกุลเงิน">
                <div className="space-y-2 pb-4">
                    {currencies.map((c) => (
                        <button key={c} onClick={() => changeCurrency(c)} className={cx('flex w-full items-center justify-between rounded-2xl p-4 ring-1', c === currency ? 'ring-2 ring-brand-500' : 'ring-slate-200')}>
                            <span className="font-semibold">{currencySymbol(c)} {c}</span>
                            {c === currency && <Check className="size-5 text-brand-600" />}
                        </button>
                    ))}
                    <p className="text-center text-xs text-slate-400">แพ็กฟรี: สกุลท้องถิ่น + บาท · Pro รองรับทุกสกุล</p>
                </div>
            </Sheet>

            <Sheet open={sheet === 'payer'} onClose={() => setSheet(null)} title="ใครจ่าย?">
                <div className="space-y-2 pb-4">
                    {trip.members.map((m) => (
                        <button key={m.id} onClick={() => { setPaidBy(m.id); setSheet(null) }} className={cx('flex w-full items-center gap-3 rounded-2xl p-3 ring-1', paidBy === m.id ? 'ring-2 ring-brand-500' : 'ring-slate-200')}>
                            <Avatar member={m} size="sm" />
                            <span className="flex-1 text-left font-medium">{m.id === me.id ? `${m.nickname} (ฉัน)` : m.nickname}</span>
                            {m.isPot && <span className="text-xs text-slate-500">เงินกองกลาง</span>}
                        </button>
                    ))}
                </div>
            </Sheet>

            <Sheet open={sheet === 'split'} onClose={() => setSheet(null)} title="หารกับใคร?">
                <div className="space-y-2 pb-2">
                    {real.map((m) => {
                        const on = participants.includes(m.id)
                        const share = on && amountMinor ? splitEqual(amountMinor, participants)[m.id] : 0
                        return (
                            <button key={m.id} onClick={() => toggleParticipant(m.id)} className={cx('flex w-full items-center gap-3 rounded-2xl p-3 ring-1', on ? 'ring-2 ring-brand-500' : 'ring-slate-200')}>
                                <Avatar member={m} size="sm" />
                                <span className="flex-1 text-left font-medium">{m.nickname}</span>
                                {on && amountMinor > 0 && <span className="text-sm tabular-nums text-slate-500">{formatMoney(share, currency)}</span>}
                                <span className={cx('grid size-6 place-items-center rounded-full', on ? 'bg-brand-600 text-white' : 'bg-slate-100')}>{on && <Check className="size-4" />}</span>
                            </button>
                        )
                    })}
                </div>
                <Button variant="soft" className="mb-4 w-full" onClick={() => setParticipants(real.map((m) => m.id))}>เลือกทุกคน</Button>
            </Sheet>

            <Sheet open={sheet === 'method'} onClose={() => setSheet(null)} title="จ่ายด้วยอะไร?">
                <div className="space-y-2 pb-4">
                    <button onClick={() => { setMethodId(null); setSheet(null) }} className={cx('flex w-full items-center gap-3 rounded-2xl p-3 ring-1', !method ? 'ring-2 ring-brand-500' : 'ring-slate-200')}>
                        <Wallet className="size-5 text-slate-500" />
                        <span className="flex-1 text-left font-medium">ไม่ระบุ (ใช้เรทอ้างอิง)</span>
                    </button>
                    {payerMethods.map((m) => (
                        <button key={m.id} onClick={() => { setMethodId(m.id); setSheet(null) }} className={cx('flex w-full items-center gap-3 rounded-2xl p-3 ring-1', method?.id === m.id ? 'ring-2 ring-brand-500' : 'ring-slate-200')}>
                            {m.type === 'card' ? <CreditCard className="size-5 text-slate-500" /> : <Banknote className="size-5 text-slate-500" />}
                            <span className="flex-1 text-left font-medium">{m.nickname}</span>
                            <span className="text-xs text-slate-500">{m.type === 'card' ? `ค่าธรรมเนียม ${m.feePct}%` : 'เรทเงินสดเฉลี่ย'}</span>
                        </button>
                    ))}
                    {payerMethods.length === 0 && <p className="text-center text-sm text-slate-500">ยังไม่มีบัตร/เงินสดของ {payer.nickname} · เพิ่มได้ที่แท็บ “กระเป๋า”</p>}
                </div>
            </Sheet>

            <Sheet open={sheet === 'reason'} onClose={() => setSheet(null)} title="เหตุผลที่แก้ไข">
                <p className="mb-3 text-sm text-slate-500">คุณกำลังแก้รายการของคนอื่นในฐานะผู้จัดทริป ทุกคนจะเห็นเหตุผลนี้</p>
                <textarea className={cx(inputCls, 'h-24 py-3')} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="เช่น ใส่ยอดผิด ตามใบเสร็จคือ ₩28,000" />
                <Button className="my-4 w-full" disabled={reason.trim().length < 3} onClick={() => { setSheet(null); save(reason.trim()) }}>ยืนยันการแก้ไข</Button>
            </Sheet>
        </div>
    )
}

function LockedScreen({ back, text }) {
    const nav = useNavigate()
    return (
        <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-slate-100"><Lock className="size-7 text-slate-500" /></span>
            <p className="mt-4 font-semibold">แก้ไขไม่ได้ตอนนี้</p>
            <p className="mt-1 text-sm text-slate-500">{text}</p>
            <Button variant="secondary" className="mt-6" onClick={() => nav(goBack)}>กลับ</Button>
        </div>
    )
}