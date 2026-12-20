import { useMemo, useState } from 'react'
import { ArrowRight, Check, Lock, Download, Share2, QrCode, CircleCheck } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { useOnline } from '../hooks/useOnline'
import { useStore } from '../store/useStore'
import { POT_ID } from '../config'
import { Page, Card, Button, Avatar, Badge, Callout, SectionTitle, Row, cx } from '../components/ui'
import PromptPaySheet from '../components/PromptPaySheet'
import { computeBalances, minTransfers } from '../lib/settle'
import { realMembers, memberById, myStats } from '../lib/trip'
import { formatMoney } from '../lib/money'
import { downloadCsv } from '../lib/export'
import { shareText } from '../lib/liff'
import { fmtDateTime } from '../lib/format'
import { useNavigate } from 'react-router-dom'

const STEPS = [
    { id: 'active', label: 'กำลังเที่ยว' },
    { id: 'settling', label: 'ตรวจยอด' },
    { id: 'locked', label: 'ล็อกแล้ว' },
]

export default function Settle() {
    const { trip, me, isOrganizer } = useTrip()
    const online = useOnline()
    const setStatus = useStore((s) => s.setStatus)
    const confirmCheck = useStore((s) => s.confirmCheck)
    const recordSettlement = useStore((s) => s.recordSettlement)
    const markReceived = useStore((s) => s.markReceived)
    const [qr, setQr] = useState(null)

    const bal = useMemo(() => computeBalances(trip), [trip])
    const plan = useMemo(() => minTransfers(bal), [bal])
    const joined = realMembers(trip).filter((m) => m.userId)
    const allConfirmed = joined.every((m) => trip.confirmations?.[m.id])
    const pendingCards = trip.expenses.filter((e) => e.type === 'group' && !e.voided && e.cardStatus === 'pending').length
    const stepIdx = STEPS.findIndex((s) => s.id === trip.status)
    const settlements = trip.transfers.filter((t) => t.kind === 'settlement').reverse()
    const name = (id) => memberById(trip, id)

    const total = trip.expenses.filter((e) => e.type === 'group' && !e.voided).reduce((s, e) => s + e.thbSatang, 0)
    const nav = useNavigate()

    async function shareSummary() {
        const lines = [
            `🐷 สรุปทริป ${trip.emoji} ${trip.name}`,
            `ใช้จ่ายรวม ${formatMoney(total, 'THB')}`,
            ...realMembers(trip).map((m) => `• ${m.nickname}: ส่วนของตัวเอง ${formatMoney(myStats(trip, m.id).groupShare, 'THB')}`),
            plan.length ? '\nต้องโอน:' : '\nเคลียร์ครบแล้ว 🎉',
            ...plan.map((p) => `• ${name(p.from).nickname} → ${name(p.to).nickname} ${formatMoney(p.amount, 'THB')}`),
        ]
        try { await shareText(lines.join('\n')) } catch { /* cancelled */ }
    }

    return (
        <Page title="เคลียร์ยอด" subtitle="ใครต้องโอนให้ใคร" back={`/t/${trip.id}`}>
            {/* Stepper */}
            <Card className="mt-1">
                <div className="flex items-center">
                    {STEPS.map((s, i) => (
                        <div key={s.id} className="flex flex-1 items-center last:flex-none">
                            <div className="flex flex-col items-center">
                                <span className={cx('grid size-8 place-items-center rounded-full text-sm font-bold', i <= stepIdx ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400')}>
                                    {i < stepIdx ? <Check className="size-4" /> : i + 1}
                                </span>
                                <span className={cx('mt-1 text-[11px] font-medium', i <= stepIdx ? 'text-slate-800' : 'text-slate-400')}>{s.label}</span>
                            </div>
                            {i < STEPS.length - 1 && <span className={cx('mx-1 mb-5 h-0.5 flex-1', i < stepIdx ? 'bg-brand-500' : 'bg-slate-200')} />}
                        </div>
                    ))}
                </div>
                {isOrganizer && trip.status === 'active' && (
                    <Button variant="dark" className="mt-4 w-full" disabled={!online} onClick={() => setStatus(trip.id, 'settling')}>จบทริป เริ่มตรวจยอด</Button>
                )}
                {isOrganizer && trip.status === 'settling' && (
                    <>
                        <Button variant="dark" className="mt-4 w-full" disabled={!online || !allConfirmed} onClick={() => setStatus(trip.id, 'locked')}>
                            <Lock className="size-4" /> ล็อกทริป
                        </Button>
                        {!allConfirmed && <p className="mt-2 text-center text-xs text-slate-500">ล็อกได้เมื่อทุกคนกด “ตรวจแล้ว ถูกต้อง”</p>}
                    </>
                )}
            </Card>

            {pendingCards > 0 && trip.status !== 'locked' && (
                <Callout tone="amber" className="mt-3">ยังมี {pendingCards} รายการบัตรรอยอดจริง ควรยืนยันก่อนล็อกทริป</Callout>
            )}

            {/* Everyone confirms */}
            {trip.status !== 'active' && (
                <>
                    <SectionTitle>ทุกคนตรวจยอดแล้วหรือยัง</SectionTitle>
                    <Card>
                        <div className="flex flex-wrap gap-2">
                            {joined.map((m) => (
                                <span key={m.id} className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm', trip.confirmations?.[m.id] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                                    {m.emoji} {m.nickname} {trip.confirmations?.[m.id] && <CircleCheck className="size-4" />}
                                </span>
                            ))}
                        </div>
                        {!trip.confirmations?.[me.id] && trip.status === 'settling' && (
                            <Button className="mt-4 w-full" disabled={!online} onClick={() => confirmCheck(trip.id)}>ตรวจแล้ว ถูกต้อง</Button>
                        )}
                        <p className="mt-2 text-xs text-slate-500">ถ้ามีการแก้ไขหลังจากกดยืนยัน ทุกคนต้องตรวจใหม่</p>
                    </Card>
                </>
            )}

            {/* Balances */}
            <SectionTitle>ยอดสุทธิ (บาท)</SectionTitle>
            <Card className="divide-y divide-slate-100 py-1">
                {trip.members.map((m) => {
                    const v = bal[m.id] ?? 0
                    return (
                        <Row key={m.id} label={<span className="inline-flex items-center gap-2 text-slate-700"><Avatar member={m} size="xs" />{m.nickname}</span>}>
                            <span className={cx('tabular-nums', v > 0 ? 'text-emerald-600' : v < 0 ? 'text-brand-600' : 'text-slate-400')}>
                                {v > 0 ? '+' : ''}{formatMoney(v, 'THB')}
                            </span>
                        </Row>
                    )
                })}
            </Card>

            {/* Suggested transfers */}
            <SectionTitle>โอนให้น้อยครั้งที่สุด</SectionTitle>
            {plan.length === 0 ? (
                <Card className="text-center"><p className="text-2xl">🎉</p><p className="font-semibold">ทุกคนเคลียร์ครบแล้ว</p></Card>
            ) : (
                <div className="space-y-2">
                    {plan.map((p) => {
                        const from = name(p.from)
                        const to = name(p.to)
                        const involvesPot = p.from === POT_ID || p.to === POT_ID
                        const iGet = p.to === me.id
                        const canRecord = p.from === me.id || (involvesPot && isOrganizer)
                        return (
                            <Card key={`${p.from}-${p.to}`}>
                                <div className="flex items-center gap-2">
                                    <Avatar member={from} size="sm" />
                                    <ArrowRight className="size-4 text-slate-400" />
                                    <Avatar member={to} size="sm" />
                                    <p className="min-w-0 flex-1 truncate text-sm font-medium">{from.nickname} → {to.nickname}</p>
                                    <p className="font-bold tabular-nums">{formatMoney(p.amount, 'THB')}</p>
                                </div>
                                {involvesPot && (
                                    <p className="mt-2 text-xs text-slate-500">
                                        {p.from === POT_ID ? 'คืนเงินที่เหลือในกองกลาง (คนถือเงินกองกลางเป็นคนคืน)' : 'เติมส่วนที่กองกลางจ่ายเกิน'}
                                    </p>
                                )}
                                {(iGet || canRecord) && (
                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        {iGet && <Button size="sm" variant="soft" onClick={() => setQr({ amount: p.amount, payer: from.nickname })}><QrCode className="size-4" /> QR รับเงิน</Button>}
                                        {canRecord && (
                                            <Button size="sm" variant="dark" className={iGet ? '' : 'col-span-2'} disabled={!online} onClick={() => recordSettlement(trip.id, { fromId: p.from, toId: p.to, thbSatang: p.amount })}>
                                                บันทึกว่าโอนแล้ว
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </Card>
                        )
                    })}
                </div>
            )}

            {/* Transfer history */}
            {settlements.length > 0 && (
                <>
                    <SectionTitle>ประวัติการโอน</SectionTitle>
                    <Card className="divide-y divide-slate-100 py-1">
                        {settlements.map((t) => {
                            const canReceive = t.status === 'sent' && (t.toId === me.id || (t.toId === POT_ID && isOrganizer))
                            return (
                                <div key={t.id} className="flex items-center gap-3 py-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium">{name(t.fromId).nickname} → {name(t.toId).nickname}</p>
                                        <p className="text-xs text-slate-400">{fmtDateTime(t.at, trip.timezone)}</p>
                                    </div>
                                    <p className="text-sm font-semibold tabular-nums">{formatMoney(t.thbSatang, 'THB')}</p>
                                    {canReceive ? (
                                        <Button size="sm" variant="soft" disabled={!online} onClick={() => markReceived(trip.id, t.id)}>ได้รับแล้ว</Button>
                                    ) : (
                                        <Badge tone={t.status === 'received' ? 'green' : 'amber'}>{t.status === 'received' ? 'ได้รับแล้ว' : 'โอนแล้ว'}</Badge>
                                    )}
                                </div>
                            )
                        })}
                    </Card>
                </>
            )}

            {/* Summary & export */}
            <SectionTitle>สรุปทริป</SectionTitle>
            <Card>
                <Row label="ใช้จ่ายรวม (กลุ่ม)"><span className="tabular-nums">{formatMoney(total, 'THB')}</span></Row>
                <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="secondary" size="sm" className="h-11" onClick={shareSummary}>
                        <Share2 className="size-4" /> แชร์ใน LINE
                    </Button>
                    <Button variant="secondary" size="sm" className="h-11" onClick={() => downloadCsv(trip, me.id)}>
                        <Download className="size-4" /> ดาวน์โหลด CSV
                    </Button>
                </div>
                <p className="mt-3 text-xs text-slate-500">สรุปเป็น PDF พร้อมประวัติการแก้ไขจะมาในเวอร์ชันถัดไป · ทริปแพ็กฟรีจะถูกลบ 14 วันหลังจบทริป</p>
            </Card>

            <PromptPaySheet open={!!qr} onClose={() => setQr(null)} amountSatang={qr?.amount ?? 0} payerName={qr?.payer ?? ''} />
        </Page>
    )
}