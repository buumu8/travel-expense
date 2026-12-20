import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import { COUNTRIES, FREE_LIMITS, FEE_POLICIES } from '../config'
import { Page, Button, Field, inputCls, Segmented, Card, Callout, cx } from '../components/ui'
import { addDays, diffDays, fmtRange } from '../lib/format'
import { useGoBack } from '../hooks/useGoBack'

const TRIP_EMOJI = ['✈️', '🏝️', '🏔️', '🍜', '🎌', '🌸', '🛍️', '🎢']

export default function CreateTrip() {
    const nav = useNavigate()
    const createTrip = useStore((s) => s.createTrip)
    const today = new Date().toISOString().slice(0, 10)

    const [step, setStep] = useState(0)
    const [country, setCountry] = useState(null)
    const [name, setName] = useState('')
    const [emoji, setEmoji] = useState('')
    const [start, setStart] = useState(today)
    const [end, setEnd] = useState(addDays(today, 4))
    const [friends, setFriends] = useState([''])
    const [feePolicy, setFeePolicy] = useState('shared')
    const [digestTime, setDigestTime] = useState('20:00')
    const goBack = useGoBack()

    const days = diffDays(start, end) + 1
    const dateErr = days < 1 ? 'วันกลับต้องไม่ก่อนวันไป' : days > FREE_LIMITS.days ? `แพ็กฟรีสูงสุด ${FREE_LIMITS.days} วัน` : ''
    const names = friends.map((f) => f.trim()).filter(Boolean)
    const memberErr = names.length + 1 > FREE_LIMITS.members ? `แพ็กฟรีสูงสุด ${FREE_LIMITS.members} คน (รวมคุณ)` : ''

    const pickCountry = (c) => {
        setCountry(c)
        setName(`${c.name} ${start.slice(0, 4)}`)
        setEmoji(c.flag)
        setStep(1)
    }

    const create = () => {
        const id = createTrip({
            countryCode: country.code, currency: country.currency, timezone: country.tz,
            name: name.trim(), emoji, startDate: start, endDate: end, feePolicy, digestTime, placeholders: names,
        })
        nav(`/t/${id}`, { replace: true, state: { justCreated: true } })
    }

    return (
        <Page title="สร้างทริปใหม่" subtitle={`ขั้นตอน ${step + 1} จาก 3`} back={() => (step ? setStep(step - 1) : goBack('/trips'))}>
            <div className="mb-5 grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((i) => (
                    <span key={i} className={cx('h-1.5 rounded-full transition', i <= step ? 'bg-brand-500' : 'bg-slate-200')} />
                ))}
            </div>

            {step === 0 && (
                <>
                    <h2 className="text-xl font-bold">ไปเที่ยวที่ไหน?</h2>
                    <p className="mb-4 text-sm text-slate-500">สกุลเงินและเขตเวลาจะตั้งให้อัตโนมัติ</p>
                    <div className="grid grid-cols-2 gap-2.5">
                        {COUNTRIES.map((c) => (
                            <button
                                key={c.code}
                                onClick={() => pickCountry(c)}
                                className={cx('flex items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 transition active:scale-[0.98]', country?.code === c.code ? 'ring-2 ring-brand-500' : 'ring-slate-200')}
                            >
                                <span className="text-3xl">{c.flag}</span>
                                <span>
                                    <span className="block text-sm font-semibold">{c.name}</span>
                                    <span className="block text-xs text-slate-500">{c.currency}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                    <p className="mt-4 text-center text-xs text-slate-400">แพ็กฟรี: 1 ประเทศ · สกุลเงินท้องถิ่น + บาท</p>
                </>
            )}

            {step === 1 && country && (
                <div className="space-y-5">
                    <h2 className="text-xl font-bold">รายละเอียดทริป</h2>
                    <Field label="ชื่อทริป">
                        <input className={inputCls} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <div>
                        <span className="mb-1.5 block text-sm font-medium text-slate-700">ไอคอน</span>
                        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
                            {[country.flag, ...TRIP_EMOJI].map((e) => (
                                <button key={e} onClick={() => setEmoji(e)} className={cx('grid size-12 shrink-0 place-items-center rounded-2xl text-2xl', emoji === e ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-white ring-1 ring-slate-200')}>
                                    {e}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="วันไป">
                            <input type="date" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} />
                        </Field>
                        <Field label="วันกลับ">
                            <input type="date" className={inputCls} value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
                        </Field>
                    </div>
                    {dateErr ? <p className="text-sm text-red-600">{dateErr}</p> : <p className="text-sm text-slate-500">{days} วัน · เวลาท้องถิ่น {country.tz}</p>}
                    <Button className="w-full" size="lg" disabled={!name.trim() || !!dateErr} onClick={() => setStep(2)}>ถัดไป</Button>
                </div>
            )}

            {step === 2 && country && (
                <div className="space-y-5">
                    <h2 className="text-xl font-bold">เพื่อน & กติกา</h2>

                    <div>
                        <span className="mb-1 block text-sm font-medium text-slate-700">เพื่อนร่วมทริป (ใส่ไว้ก่อนได้)</span>
                        <p className="mb-2 text-xs text-slate-500">บันทึกค่าตั๋ว/ที่พักล่วงหน้าได้เลย เพื่อนกดเลือกชื่อตัวเองตอนเข้าทริป</p>
                        <div className="space-y-2">
                            {friends.map((f, i) => (
                                <div key={i} className="flex gap-2">
                                    <input className={inputCls} value={f} maxLength={20} placeholder={`ชื่อเล่นเพื่อนคนที่ ${i + 1}`} onChange={(e) => setFriends(friends.map((x, j) => (j === i ? e.target.value : x)))} />
                                    <button onClick={() => setFriends(friends.filter((_, j) => j !== i))} className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-slate-400 ring-1 ring-slate-200">
                                        <X className="size-4" />
                                    </button>
                                </div>
                            ))}
                            <Button variant="soft" size="sm" onClick={() => setFriends([...friends, ''])} disabled={friends.length + 1 >= FREE_LIMITS.members}>
                                <Plus className="size-4" /> เพิ่มเพื่อน
                            </Button>
                            {memberErr && <p className="text-sm text-red-600">{memberErr}</p>}
                        </div>
                    </div>

                    <div>
                        <span className="mb-1.5 block text-sm font-medium text-slate-700">ค่าธรรมเนียมบัตรต่างประเทศ</span>
                        <Segmented value={feePolicy} onChange={setFeePolicy} options={Object.entries(FEE_POLICIES).map(([value, p]) => ({ value, label: p.short }))} />
                        <p className="mt-2 text-xs text-slate-500">{FEE_POLICIES[feePolicy].text}</p>
                    </div>

                    <Field label="เวลาน้องกลางส่งสรุปรายวัน" hint={`ตามเวลาท้องถิ่น ${country.tz} · ส่งทาง LINE วันละครั้ง`}>
                        <input type="time" className={inputCls} value={digestTime} onChange={(e) => setDigestTime(e.target.value)} />
                    </Field>

                    <Card className="bg-slate-900 text-white ring-0">
                        <p className="text-sm text-white/60">สรุป</p>
                        <p className="mt-1 text-lg font-semibold">{emoji} {name}</p>
                        <p className="text-sm text-white/80">{fmtRange(start, end)} · {names.length + 1} คน + น้องกลาง 🐷</p>
                        <p className="text-sm text-white/80">{country.currency} → ชำระเป็น THB</p>
                    </Card>

                    <Callout tone="slate">แพ็กฟรี: ≤{FREE_LIMITS.members} คน · ≤{FREE_LIMITS.days} วัน · 1 ประเทศ · เก็บข้อมูล 14 วันหลังจบทริป</Callout>

                    <Button className="w-full" size="lg" disabled={!!memberErr} onClick={create}>สร้างทริป 🎉</Button>
                </div>
            )}
        </Page>
    )
}