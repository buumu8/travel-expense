import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Pencil, Ban, CreditCard, WifiOff } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { useOnline } from '../hooks/useOnline'
import { useStore } from '../store/useStore'
import { FEE_POLICIES } from '../config'
import { Page, Card, Row, Badge, Avatar, Button, Sheet, Field, inputCls, Callout, SectionTitle, cx } from '../components/ui'
import { catOf, expenseLabel, fmtDateTime } from '../lib/format'
import { formatMoney, splitEqual, parseToMinor, cleanNumber } from '../lib/money'
import { memberById, canEditExpense, canConfirmCard } from '../lib/trip'

const ACTION = { create: 'สร้างรายการ', edit: 'แก้ไข', void: 'ยกเลิกรายการ', confirm: 'ยืนยันยอดบัตร' }

export default function ExpenseDetail() {
    const { trip, me } = useTrip()
    const { expenseId } = useParams()
    const online = useOnline()
    const voidExpense = useStore((s) => s.voidExpense)
    const confirmCard = useStore((s) => s.confirmCard)
    const [sheet, setSheet] = useState(null)
    const [reason, setReason] = useState('')
    const [actual, setActual] = useState('')

    const e = trip.expenses.find((x) => x.id === expenseId)
    if (!e || (e.type === 'personal' && e.createdBy !== me.id)) return <Navigate to={`/t/${trip.id}`} replace />

    const cat = catOf(e.category)
    const payer = memberById(trip, e.paidBy)
    const method = trip.methods.find((m) => m.id === e.methodId)
    const shares = splitEqual(e.thbSatang, e.participants)
    const canEdit = canEditExpense(trip, me, e)
    const canConfirm = canConfirmCard(trip, me, e)
    const name = (id) => memberById(trip, id)?.nickname ?? 'อดีตสมาชิก'

    return (
        <Page title="รายละเอียด" back={`/t/${trip.id}`}>
            <div className="flex flex-col items-center py-4 text-center">
                <span className="grid size-16 place-items-center rounded-3xl bg-white text-4xl shadow-sm ring-1 ring-slate-100">{cat.emoji}</span>
                <p className={cx('mt-3 text-lg font-semibold', e.voided && 'line-through text-slate-400')}>{expenseLabel(e)}</p>
                <p className={cx('text-4xl font-bold tracking-tight tabular-nums', e.voided && 'line-through text-slate-400')}>{formatMoney(e.amountMinor, e.currency)}</p>
                {e.currency !== 'THB' && <p className="text-slate-500 tabular-nums">{formatMoney(e.thbSatang, 'THB')}</p>}
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    <Badge tone={e.type === 'group' ? 'brand' : 'slate'}>{e.type === 'group' ? '👥 กลุ่ม' : '🔒 ส่วนตัว'}</Badge>
                    {e.cardStatus === 'pending' && <Badge tone="amber">รอยอดจริง</Badge>}
                    {e.cardStatus === 'confirmed' && <Badge tone="green">ยืนยันยอดแล้ว</Badge>}
                    {e.voided && <Badge tone="red">ยกเลิกแล้ว</Badge>}
                    {e.pendingSync && <Badge>⏳ รอซิงก์</Badge>}
                </div>
            </div>

            {e.voided && <Callout tone="slate" className="mb-3">เหตุผลที่ยกเลิก: {e.voidReason}</Callout>}

            {canConfirm && (
                <Callout tone="amber" icon={<CreditCard className="size-4" />} title="รอยืนยันยอดจากธนาคาร" className="mb-3">
                    ตอนนี้ใช้เรทประมาณการ เมื่อยอดขึ้นในแอปธนาคารแล้ว ใส่ยอดจริงเพื่อปรับให้ตรง
                    <Button size="sm" variant="dark" className="mt-2" onClick={() => setSheet('confirm')}>ใส่ยอดจริง</Button>
                </Callout>
            )}

            <Card className="divide-y divide-slate-100 py-1">
                <Row label="จ่ายโดย"><span className="inline-flex items-center gap-1.5"><Avatar member={payer} size="xs" />{payer?.nickname}</span></Row>
                <Row label="ช่องทาง">{method?.nickname ?? 'ไม่ระบุ'}</Row>
                {e.currency !== 'THB' && (
                    <Row label="เรท">
                        1 {e.currency} = ฿{Number(e.rate.toPrecision(4))}
                        <span className="block text-xs font-normal text-slate-500">{e.rateSource}{e.provisional ? ' · ชั่วคราว' : ''}</span>
                    </Row>
                )}
                {e.feeSatang > 0 && (
                    <Row label="ค่าธรรมเนียม">
                        {formatMoney(e.feeSatang, 'THB')} ({e.feePct}%)
                        <span className="block text-xs font-normal text-slate-500">{e.feeIncluded ? FEE_POLICIES.shared.short : FEE_POLICIES.payer.short}</span>
                    </Row>
                )}
                {e.estimatedSatang && <Row label="ยอดประมาณการเดิม">{formatMoney(e.estimatedSatang, 'THB')}</Row>}
                {e.location && <Row label="สถานที่">{e.location}</Row>}
                <Row label="บันทึกโดย">{name(e.createdBy)} · {fmtDateTime(e.createdAt, trip.timezone)}</Row>
            </Card>

            {e.type === 'group' && (
                <>
                    <SectionTitle>หาร {e.participants.length} คน</SectionTitle>
                    <Card className="divide-y divide-slate-100 py-1">
                        {e.participants.map((id) => (
                            <Row key={id} label={<span className="inline-flex items-center gap-2 text-slate-700"><Avatar member={memberById(trip, id)} size="xs" />{name(id)}</span>}>
                                <span className="tabular-nums">{formatMoney(shares[id], 'THB')}</span>
                            </Row>
                        ))}
                    </Card>
                </>
            )}

            <SectionTitle>ประวัติ ({e.history.length})</SectionTitle>
            <ol className="relative ml-3 space-y-4 border-l-2 border-slate-200 pl-5">
                {[...e.history].reverse().map((h, i) => (
                    <li key={i} className="relative">
                        <span className={cx('absolute -left-[27px] top-1 size-3 rounded-full ring-4 ring-slate-50', h.action === 'void' ? 'bg-red-500' : h.action === 'edit' ? 'bg-amber-500' : 'bg-brand-500')} />
                        <p className="text-sm font-medium">{name(h.by)} · {ACTION[h.action]}</p>
                        <p className="text-xs text-slate-400">{fmtDateTime(h.at, trip.timezone)}</p>
                        {h.changes?.map((c, j) => <p key={j} className="mt-1 text-sm text-slate-600">• {c.text}</p>)}
                        {h.reason && <p className="mt-1 rounded-xl bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">เหตุผล: {h.reason}</p>}
                    </li>
                ))}
            </ol>

            {canEdit && (
                <div className="mt-8 grid grid-cols-2 gap-2">
                    {online ? (
                        <Link to={`/t/${trip.id}/e/${e.id}/edit`} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white font-semibold ring-1 ring-slate-200 active:bg-slate-50">
                            <Pencil className="size-4" /> แก้ไข
                        </Link>
                    ) : (
                        <Button variant="secondary" disabled><WifiOff className="size-4" /> ออฟไลน์</Button>
                    )}
                    <Button variant="danger" disabled={!online} onClick={() => setSheet('void')}><Ban className="size-4" /> ยกเลิกรายการ</Button>
                </div>
            )}
            <p className="mt-3 text-center text-xs text-slate-400">รายการจะไม่ถูกลบจริง ทุกการแก้ไขถูกบันทึกและแจ้งทุกคนในสรุปรายวัน</p>

            <Sheet open={sheet === 'void'} onClose={() => setSheet(null)} title="ยกเลิกรายการนี้?">
                <p className="mb-3 text-sm text-slate-500">รายการจะยังแสดงแบบขีดฆ่าและไม่นับยอด ทุกคนจะเห็นเหตุผล</p>
                <textarea className={cx(inputCls, 'h-24 py-3')} value={reason} onChange={(ev) => setReason(ev.target.value)} placeholder="เช่น บันทึกซ้ำ" />
                <Button variant="danger" className="my-4 w-full" disabled={reason.trim().length < 3} onClick={() => { voidExpense(trip.id, e.id, reason.trim()); setSheet(null) }}>ยืนยันยกเลิก</Button>
            </Sheet>

            <Sheet open={sheet === 'confirm'} onClose={() => setSheet(null)} title="ยอดจริงจากธนาคาร">
                <Field label="ยอดที่ถูกตัดจริง (บาท รวมค่าธรรมเนียมทั้งหมด)" hint={`ประมาณการไว้ ${formatMoney(e.thbSatang + (e.feeIncluded ? 0 : e.feeSatang || 0), 'THB')}`}>
                    <input className={inputCls} inputMode="decimal" value={actual} onChange={(ev) => setActual(cleanNumber(ev.target.value))} placeholder="0.00" />
                </Field>
                <Button className="my-4 w-full" disabled={!actual || parseToMinor(actual, 'THB') <= 0} onClick={() => { confirmCard(trip.id, e.id, parseToMinor(actual, 'THB')); setSheet(null) }}>
                    ยืนยันยอด
                </Button>
            </Sheet>
        </Page>
    )
}