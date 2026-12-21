import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, ChevronRight, Ticket } from 'lucide-react'
import { useStore } from '../store/useStore'
import { Logo } from '../components/Logo'
import { Card, Button, Empty, Badge, SectionTitle, inputCls } from '../components/ui'
import { computeBalances } from '../lib/settle'
import { formatMoney } from '../lib/money'
import { fmtRange } from '../lib/format'
import { realMembers } from '../lib/trip'

const STATUS = { active: ['green', 'กำลังเที่ยว'], settling: ['amber', 'ตรวจยอด'], locked: ['slate', 'ล็อกแล้ว'] }

export default function Trips() {
    const user = useStore((s) => s.user)
    const trips = useStore((s) => s.trips)
    const nav = useNavigate()
    const [code, setCode] = useState('')

    const mine = useMemo(
        () => Object.values(trips).filter((t) => t.members.some((m) => m.userId === user.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        [trips, user.id],
    )

    return (
        <div className="min-h-dvh pb-32">
            <header className="pt-safe flex items-center justify-between px-4 py-3">
                <Logo />
                <Link to="/me" aria-label="บัญชีของฉัน" className="grid size-10 place-items-center rounded-full bg-white text-xl ring-1 ring-slate-200">
                    {user.emoji}
                </Link>
            </header>

            <div className="px-4">
                <h1 className="mt-2 text-2xl font-bold">สวัสดี {user.nickname} 👋</h1>
                <p className="text-sm text-slate-500">ทริปไหนจะให้น้องกลางช่วยดูวันนี้?</p>

                {mine.length === 0 ? (
                    <Empty title="ยังไม่มีทริป" text="สร้างทริปแล้วชวนเพื่อนผ่าน LINE หรือเปิดลิงก์เชิญจากเพื่อน" />
                ) : (
                    <>
                        <SectionTitle>ทริปของฉัน</SectionTitle>
                        <div className="space-y-3">
                            {mine.map((t) => {
                                const me = t.members.find((m) => m.userId === user.id)
                                const bal = computeBalances(t)[me.id] ?? 0
                                const [tone, label] = STATUS[t.status]
                                return (
                                    <Link key={t.id} to={`/t/${t.id}`}>
                                        <Card className="flex items-center gap-3 active:scale-[0.99]">
                                            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-3xl">{t.emoji}</span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="truncate font-semibold">{t.name}</p>
                                                    <Badge tone={tone}>{label}</Badge>
                                                </div>
                                                <p className="text-xs text-slate-500">{fmtRange(t.startDate, t.endDate)} · {realMembers(t).length} คน</p>
                                                <p className={`mt-1 text-sm font-semibold ${bal > 0 ? 'text-emerald-600' : bal < 0 ? 'text-brand-600' : 'text-slate-400'}`}>
                                                    {bal > 0 ? `เพื่อนติดคุณ ${formatMoney(bal, 'THB')}` : bal < 0 ? `คุณติด ${formatMoney(-bal, 'THB')}` : 'เคลียร์แล้ว'}
                                                </p>
                                            </div>
                                            <ChevronRight className="size-5 text-slate-300" />
                                        </Card>
                                    </Link>
                                )
                            })}
                        </div>
                    </>
                )}

                <SectionTitle>มีโค้ดเชิญ?</SectionTitle>
                <div className="flex gap-2">
                    <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().trim())} placeholder="เช่น K7P2QX9MNA" />
                    <Button variant="secondary" disabled={code.length < 6} onClick={() => nav(`/join/${code}`)}>
                        <Ticket className="size-4" /> เข้า
                    </Button>
                </div>
            </div>

            <div className="pb-safe fixed inset-x-0 bottom-0 mx-auto max-w-md bg-gradient-to-t from-slate-50 via-slate-50 px-4 pt-6">
                <Button size="lg" className="w-full" onClick={() => nav('/trips/new')}>
                    <Plus className="size-5" /> สร้างทริปใหม่
                </Button>
            </div>
        </div>
    )
}