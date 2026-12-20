import { useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Settings, ChevronRight, CreditCard, Lock, Hourglass } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { POT_ID } from '../config'
import { Page, Card, Callout, SectionTitle, Empty } from '../components/ui'
import { LogoMark } from '../components/Logo'
import { TripMoney, ViewToggle } from '../components/Money'
import ExpenseRow from '../components/ExpenseRow'
import InviteButton from '../components/InviteButton'
import { computeBalances } from '../lib/settle'
import { myStats, visibleExpenses, groupByDay, realMembers } from '../lib/trip'
import { fmtDay, fmtRange } from '../lib/format'

export default function TripHome() {
    const { trip, me } = useTrip()
    const { state } = useLocation()
    const base = `/t/${trip.id}`

    const bal = useMemo(() => computeBalances(trip), [trip])
    const stats = useMemo(() => myStats(trip, me.id), [trip, me.id])
    const days = useMemo(
        () => groupByDay([...visibleExpenses(trip, me.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), trip.timezone),
        [trip, me.id],
    )

    const real = realMembers(trip)
    const unclaimed = real.filter((m) => !m.userId).length
    const pendingCards = trip.expenses.filter((e) => !e.voided && e.cardStatus === 'pending' && (e.type === 'group' || e.createdBy === me.id)).length
    const myBal = bal[me.id] ?? 0
    const potCash = -(bal[POT_ID] ?? 0)

    return (
        <Page
            title={`${trip.emoji} ${trip.name}`}
            subtitle={`${fmtRange(trip.startDate, trip.endDate)} · ${real.length} คน`}
            back="/trips"
            right={
                <Link to={`${base}/settings`} aria-label="ตั้งค่าทริป" className="grid size-10 place-items-center rounded-full active:bg-slate-200/70">
                    <Settings className="size-5" />
                </Link>
            }
        >
            {/* Balance hero */}
            <section className="relative mt-1 overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-500 to-brand-700 p-5 text-white shadow-xl shadow-brand-600/20">
                <LogoMark size={140} className="pointer-events-none absolute -bottom-8 -right-8 rotate-12 opacity-15" />
                <div className="relative flex items-start justify-between">
                    <p className="text-sm text-white/80">ยอดของคุณ</p>
                    <ViewToggle trip={trip} dark />
                </div>
                <p className="relative mt-1 text-[32px] font-bold leading-tight tracking-tight tabular-nums">
                    <TripMoney satang={Math.abs(myBal)} trip={trip} />
                </p>
                <p className="relative mt-1 text-sm font-medium text-white/90">
                    {myBal > 0 ? 'เพื่อน ๆ ต้องคืนคุณ' : myBal < 0 ? 'คุณต้องจ่ายคืน' : 'เคลียร์ครบแล้ว 🎉'}
                </p>
                <div className="relative mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-white/15 p-3">
                        <p className="text-[11px] text-white/75">ส่วนของคุณ (กลุ่ม)</p>
                        <p className="font-semibold tabular-nums"><TripMoney satang={stats.groupShare} trip={trip} sub={false} /></p>
                    </div>
                    <div className="rounded-2xl bg-white/15 p-3">
                        <p className="text-[11px] text-white/75">ใช้ส่วนตัว</p>
                        <p className="font-semibold tabular-nums"><TripMoney satang={stats.personal + stats.absorbed} trip={trip} sub={false} /></p>
                    </div>
                </div>
            </section>

            {/* Pot */}
            <Link to={`${base}/wallets`} className="mt-3 flex items-center gap-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 active:scale-[0.99]">
                <LogoMark size={44} />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold">น้องกลาง</p>
                    <p className="text-xs text-slate-500">
                        {potCash > 0 ? 'เงินคงเหลือในกองกลาง' : potCash < 0 ? 'กองกลางจ่ายเกิน ต้องเติมเงิน' : 'ยังไม่มีเงินในกองกลาง · แตะเพื่อเติม'}
                    </p>
                </div>
                <p className={`font-semibold tabular-nums ${potCash < 0 ? 'text-brand-600' : ''}`}>
                    <TripMoney satang={Math.abs(potCash)} trip={trip} sub={false} />
                </p>
                <ChevronRight className="size-5 text-slate-300" />
            </Link>

            {/* Banners */}
            <div className="mt-3 space-y-2">
                {(state?.justCreated || unclaimed > 0 || real.length < 2) && trip.status === 'active' && (
                    <Card>
                        <p className="font-semibold">ชวนเพื่อนเข้าทริป</p>
                        <p className="mb-3 text-sm text-slate-500">{unclaimed > 0 ? `รออีก ${unclaimed} คนกดเข้าร่วม` : 'ส่งการ์ดเชิญเข้ากลุ่ม LINE ของทริปได้เลย'}</p>
                        <InviteButton trip={trip} me={me} />
                    </Card>
                )}
                {pendingCards > 0 && (
                    <Callout tone="amber" icon={<CreditCard className="size-4" />}>
                        มี {pendingCards} รายการบัตรที่รอยืนยันยอดจริงจากธนาคาร
                    </Callout>
                )}
                {trip.status === 'settling' && (
                    <Callout tone="slate" icon={<Hourglass className="size-4" />} title="จบทริปแล้ว กำลังตรวจยอด">
                        เพิ่มรายการไม่ได้แล้ว ยืนยันยอดบัตรได้ แล้วไปที่ “เคลียร์ยอด”
                    </Callout>
                )}
                {trip.status === 'locked' && (
                    <Callout tone="slate" icon={<Lock className="size-4" />}>ทริปถูกล็อกแล้ว แก้ไขรายการไม่ได้</Callout>
                )}
            </div>

            {/* Expenses */}
            {days.length === 0 ? (
                <Empty title="ยังไม่มีรายการ" text="กดปุ่ม + ด้านล่างเพื่อบันทึกค่าใช้จ่ายแรก ใส่แค่ยอดเงินกับหมวดก็พอ" />
            ) : (
                days.map(([key, items]) => (
                    <section key={key}>
                        <SectionTitle>{fmtDay(items[0].createdAt, trip.timezone)}</SectionTitle>
                        <Card className="divide-y divide-slate-100 overflow-hidden p-0">
                            {items.map((e) => (
                                <ExpenseRow key={e.id} trip={trip} me={me} e={e} />
                            ))}
                        </Card>
                    </section>
                ))
            )}
        </Page>
    )
}