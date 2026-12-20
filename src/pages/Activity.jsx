import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TriangleAlert } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { useStore } from '../store/useStore'
import { Page, Card, Avatar, Segmented, Empty, cx } from '../components/ui'
import { memberById } from '../lib/trip'
import { fmtDateTime } from '../lib/format'
import { useNavigate } from 'react-router-dom'

export default function Activity() {
    const { trip, me } = useTrip()
    const markSeen = useStore((s) => s.markSeen)
    const [seenBefore] = useState(() => trip.seen?.[me.id] ?? '')
    const [filter, setFilter] = useState('all')
    const nav = useNavigate()

    useEffect(() => {
        markSeen(trip.id)
    }, [trip.id, trip.activity.length, markSeen])

    const list = [...trip.activity].reverse().filter((a) => filter === 'all' || ['edit', 'void', 'confirm'].includes(a.type))

    return (
        <Page title="อัปเดต" subtitle="ทุกการเปลี่ยนแปลงของกลุ่ม" back={`/t/${trip.id}`}>
            <Card className="mt-1 bg-slate-900 text-white ring-0">
                <p className="text-sm font-semibold">🐷 น้องกลางสรุปให้ทุกวัน {trip.digestTime} น.</p>
                <p className="mt-1 text-xs text-white/70">เวลาท้องถิ่น {trip.timezone} ทาง LINE (ถ้าส่งไม่ได้จะส่งทางอีเมลแทน) · กด “ยอดตอนนี้” ในแชตน้องกลางได้ตลอด</p>
            </Card>

            <div className="mt-4">
                <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: 'ทั้งหมด' }, { value: 'edits', label: '✏️ การแก้ไข' }]} />
            </div>

            {list.length === 0 ? (
                <Empty title="ยังไม่มีความเคลื่อนไหว" />
            ) : (
                <div className="mt-4 space-y-2">
                    {list.map((a) => {
                        const by = memberById(trip, a.by)
                        const isNew = a.at > seenBefore && a.by !== me.id
                        const visible = a.expenseId && trip.expenses.some((e) => e.id === a.expenseId && (e.type === 'group' || e.createdBy === me.id))
                        const body = (
                            <Card className={cx('flex gap-3', a.flagged && 'ring-2 ring-amber-300', isNew && !a.flagged && 'ring-2 ring-brand-200')}>
                                <Avatar member={by} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm">{a.text}</p>
                                    {a.flagged && (
                                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                                            <TriangleAlert className="size-3.5" /> ผู้จัดทริปแก้ไขรายการของคนอื่น
                                        </p>
                                    )}
                                    {a.reason && <p className="mt-1 rounded-xl bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">เหตุผล: {a.reason}</p>}
                                    <p className="mt-1 text-xs text-slate-400">{fmtDateTime(a.at, trip.timezone)}</p>
                                </div>
                                {isNew && <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-500" />}
                            </Card>
                        )
                        return visible ? <Link key={a.id} to={`/t/${trip.id}/e/${a.expenseId}`} className="block">{body}</Link> : <div key={a.id}>{body}</div>
                    })}
                </div>
            )}
        </Page>
    )
}