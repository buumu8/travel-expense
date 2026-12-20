import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { useStore } from '../store/useStore'
import { FREE_LIMITS } from '../config'
import { Page, Card, Button, Empty, Avatar, cx } from '../components/ui'
import { fmtRange } from '../lib/format'
import { realMembers, memberById } from '../lib/trip'

export default function JoinTrip() {
    const { code } = useParams()
    const nav = useNavigate()
    const user = useStore((s) => s.user)
    const trips = useStore((s) => s.trips)
    const joinTrip = useStore((s) => s.joinTrip)
    const trip = Object.values(trips).find((t) => t.inviteCode === code)
    const already = !!trip?.members.some((m) => m.userId === user.id)
    const [pick, setPick] = useState(null)

    useEffect(() => {
        if (already) nav(`/t/${trip.id}`, { replace: true })
    }, [already, trip?.id, nav])

    if (!trip) {
        return (
            <Page title="เข้าร่วมทริป" back="/trips">
                <Empty title="ไม่พบทริปนี้" text="ลิงก์อาจหมดอายุหรือถูกเปลี่ยนแล้ว ขอลิงก์ใหม่จากผู้จัดทริป (เวอร์ชันเดโมยังไม่มีเซิร์ฟเวอร์ ลิงก์ใช้ได้บนเครื่องเดียวกันเท่านั้น)" />
            </Page>
        )
    }

    const placeholders = trip.members.filter((m) => !m.userId && !m.isPot)
    const full = pick === 'new' && realMembers(trip).length >= FREE_LIMITS.members
    const organizer = memberById(trip, trip.organizerId)

    const join = () => {
        joinTrip(trip.id, pick === 'new' ? null : pick)
        nav(`/t/${trip.id}`, { replace: true })
    }

    return (
        <Page title="เข้าร่วมทริป" back="/trips">
            <div className="mt-2 rounded-[28px] bg-gradient-to-br from-brand-500 to-brand-700 p-6 text-white shadow-xl shadow-brand-600/20">
                <p className="text-sm text-white/80">🐷 น้องกลางชวนเข้าทริป</p>
                <p className="mt-2 text-2xl font-bold">{trip.emoji} {trip.name}</p>
                <p className="text-sm text-white/85">{fmtRange(trip.startDate, trip.endDate)} · ผู้จัด {organizer?.nickname}</p>
                <div className="mt-4 flex -space-x-2">
                    {realMembers(trip).map((m) => (
                        <Avatar key={m.id} member={m} size="sm" className="ring-2 ring-brand-600" />
                    ))}
                </div>
            </div>

            {placeholders.length > 0 && (
                <>
                    <h2 className="mb-1 mt-6 font-semibold">คุณคือคนไหน?</h2>
                    <p className="mb-3 text-sm text-slate-500">รายการที่บันทึกไว้ให้ชื่อนี้จะย้ายมาเป็นของคุณ</p>
                </>
            )}
            <div className="space-y-2">
                {[...placeholders, { id: 'new', nickname: placeholders.length ? 'ไม่มีชื่อฉันในรายการ' : `เข้าร่วมในชื่อ ${user.nickname}`, emoji: user.emoji }].map((m) => (
                    <button key={m.id} onClick={() => setPick(m.id)} className={cx('flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 transition', pick === m.id ? 'ring-2 ring-brand-500' : 'ring-slate-200')}>
                        <Avatar member={m} size="sm" />
                        <span className="flex-1 font-medium">{m.nickname}</span>
                        {pick === m.id && <Check className="size-5 text-brand-600" />}
                    </button>
                ))}
            </div>
            {full && <p className="mt-3 text-sm text-red-600">ทริปนี้ครบ {FREE_LIMITS.members} คนแล้ว (แพ็กฟรี)</p>}

            <Card className="mt-6 text-xs text-slate-500">
                เพื่อนในทริปจะเห็นชื่อเล่น <b>{user.nickname}</b> และอีโมจิของคุณเท่านั้น รายการส่วนตัวของคุณไม่มีใครเห็น
            </Card>

            <Button className="mt-6 w-full" size="lg" disabled={!pick || full} onClick={join}>เข้าร่วมทริป</Button>
        </Page>
    )
}