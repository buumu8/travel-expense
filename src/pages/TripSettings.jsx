import { useState } from 'react'
import { Copy, Check, RefreshCw, Plus, Download, FileJson, RotateCcw, Crown, Sparkles } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { useOnline } from '../hooks/useOnline'
import { useStore } from '../store/useStore'
import { COUNTRIES, FEE_POLICIES, FREE_LIMITS } from '../config'
import { Page, Card, Button, Row, Segmented, SectionTitle, Field, inputCls, Avatar, Badge, Callout, Sheet } from '../components/ui'
import InviteButton from '../components/InviteButton'
import { inviteUrl } from '../lib/liff'
import { realMembers, visibleExpenses } from '../lib/trip'
import { fmtRange, addDays } from '../lib/format'
import { downloadCsv, downloadJson } from '../lib/export'
import { checkSensitive } from '../lib/privacy'

/** Export only what this member is allowed to see; strip internal LINE-linked IDs. */
function myTripView(trip, meId) {
    return {
        ...trip,
        members: trip.members.map(({ userId, ...m }) => ({ ...m, joined: !!userId })),
        expenses: visibleExpenses(trip, meId),
        seen: undefined,
        lastMethod: undefined,
    }
}

const fmtFull = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })

export default function TripSettings() {
    const { trip, me, isOrganizer } = useTrip()
    const online = useOnline()
    const updateSettings = useStore((s) => s.updateSettings)
    const regenerateInvite = useStore((s) => s.regenerateInvite)
    const addPlaceholder = useStore((s) => s.addPlaceholder)
    const setStatus = useStore((s) => s.setStatus)

    const [copied, setCopied] = useState(false)
    const [sheet, setSheet] = useState(null)
    const [newName, setNewName] = useState('')
    const [digest, setDigest] = useState(trip.digestTime)

    const country = COUNTRIES.find((c) => c.code === trip.countryCode)
    const real = realMembers(trip)
    const canManage = isOrganizer && trip.status === 'active' && online
    const full = real.length >= FREE_LIMITS.members
    const nameCheck = checkSensitive(newName)
    const url = inviteUrl(trip.inviteCode)

    async function copy() {
        try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch { /* clipboard blocked */ }
    }

    function savePlaceholder() {
        addPlaceholder(trip.id, newName.trim())
        setNewName('')
        setSheet(null)
    }

    return (
        <Page title="ตั้งค่าทริป" subtitle={`${trip.emoji} ${trip.name}`} back={`/t/${trip.id}`}>
            {/* Trip info */}
            <Card className="mt-1 divide-y divide-slate-100 py-1">
                <Row label="ปลายทาง">{country?.flag} {country?.name}</Row>
                <Row label="วันที่">{fmtRange(trip.startDate, trip.endDate)}</Row>
                <Row label="สกุลเงิน">{trip.currency} → ชำระเป็น {trip.settlementCurrency}</Row>
                <Row label="เขตเวลา">{trip.timezone}</Row>
                <Row label="แพ็กเกจ">
                    <Badge tone={trip.plan === 'free' ? 'slate' : 'brand'}>{trip.plan === 'free' ? 'Free' : 'Pro'}</Badge>
                </Row>
            </Card>

            {/* Invite */}
            <SectionTitle>คำเชิญ</SectionTitle>
            <Card>
                {trip.status === 'active' && <InviteButton trip={trip} me={me} />}
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-slate-50 p-3">
                    <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-500">โค้ดเชิญ</p>
                        <p className="font-mono text-lg font-bold tracking-widest">{trip.inviteCode}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={copy}>
                        {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                        {copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
                    </Button>
                </div>
                {isOrganizer && (
                    <Button variant="ghost" size="sm" className="mt-2 w-full" disabled={!online} onClick={() => setSheet('regen')}>
                        <RefreshCw className="size-4" /> สร้างลิงก์ใหม่ (ลิงก์เดิมจะใช้ไม่ได้)
                    </Button>
                )}
            </Card>

            {/* Members */}
            <SectionTitle
                action={
                    canManage && (
                        <Button size="sm" variant="soft" disabled={full} onClick={() => setSheet('member')}>
                            <Plus className="size-4" /> เพิ่มชื่อ
                        </Button>
                    )
                }
            >
                สมาชิก {real.length}/{trip.plan === 'free' ? FREE_LIMITS.members : '∞'}
            </SectionTitle>
            <Card className="divide-y divide-slate-100 py-1">
                {trip.members.map((m) => (
                    <div key={m.id} className="flex items-center gap-3 py-2.5">
                        <Avatar member={m} size="sm" />
                        <p className="min-w-0 flex-1 truncate text-sm font-medium">
                            {m.nickname}
                            {m.id === me.id && <span className="text-slate-400"> (ฉัน)</span>}
                        </p>
                        {m.id === trip.organizerId && <Badge tone="brand"><Crown className="size-3" /> ผู้จัด</Badge>}
                        {m.isPot && <Badge>กองกลาง</Badge>}
                        {!m.isPot && !m.userId && <Badge tone="amber">รอเข้าร่วม</Badge>}
                    </div>
                ))}
            </Card>
            {full && trip.plan === 'free' && <p className="mt-2 text-xs text-slate-500">ครบ {FREE_LIMITS.members} คนแล้ว (แพ็กฟรี) · อัปเกรด Pro เพื่อเพิ่มสมาชิก</p>}

            {/* Rules */}
            <SectionTitle>กติกาทริป</SectionTitle>
            <Card className="space-y-5">
                <div>
                    <p className="mb-1.5 text-sm font-medium text-slate-700">ค่าธรรมเนียมบัตรต่างประเทศ</p>
                    <Segmented
                        value={trip.feePolicy}
                        disabled={!canManage}
                        onChange={(v) => updateSettings(trip.id, { feePolicy: v })}
                        options={Object.entries(FEE_POLICIES).map(([value, p]) => ({ value, label: p.short }))}
                    />
                    <p className="mt-2 text-xs text-slate-500">{FEE_POLICIES[trip.feePolicy].text}</p>
                    <p className="mt-1 text-xs text-slate-400">มีผลกับรายการใหม่เท่านั้น รายการเดิมล็อกค่าไว้ตอนบันทึก</p>
                </div>

                <Field label="เวลาส่งสรุปรายวัน" hint={`เวลาท้องถิ่น ${trip.timezone} · วันไหนไม่มีรายการจะไม่ส่ง`}>
                    <div className="flex gap-2">
                        <input type="time" className={inputCls} value={digest} disabled={!canManage} onChange={(e) => setDigest(e.target.value)} />
                        {digest !== trip.digestTime && (
                            <Button onClick={() => updateSettings(trip.id, { digestTime: digest })}>บันทึก</Button>
                        )}
                    </div>
                </Field>

                {!isOrganizer && <p className="text-xs text-slate-500">เฉพาะผู้จัดทริปเปลี่ยนกติกาได้ ทุกการเปลี่ยนแปลงจะแสดงในหน้าอัปเดต</p>}
            </Card>

            {/* Data */}
            <SectionTitle>ข้อมูลของทริป</SectionTitle>
            <Card>
                <div className="grid grid-cols-2 gap-2">
                    <Button variant="secondary" size="sm" className="h-11" onClick={() => downloadCsv(trip, me.id)}>
                        <Download className="size-4" /> CSV
                    </Button>
                    <Button variant="secondary" size="sm" className="h-11" onClick={() => downloadJson(myTripView(trip, me.id), `${trip.name}.json`)}>
                        <FileJson className="size-4" /> JSON
                    </Button>
                </div>
                <p className="mt-3 text-xs text-slate-500">ไฟล์มีเฉพาะรายการกลุ่มและรายการส่วนตัวของคุณ ไม่มีของคนอื่น</p>
                {trip.plan === 'free' && (
                    <Callout tone="slate" className="mt-3">
                        ทริปแพ็กฟรีจะถูกลบอัตโนมัติประมาณ <b>{fmtFull(addDays(trip.endDate, 14))}</b> (14 วันหลังจบทริป) ดาวน์โหลดเก็บไว้ก่อนได้
                    </Callout>
                )}
            </Card>

            {trip.plan === 'free' && (
                <Card className="mt-3 bg-gradient-to-br from-slate-900 to-slate-700 text-white ring-0">
                    <p className="flex items-center gap-1.5 font-semibold"><Sparkles className="size-4" /> NongKlang Pro (เร็ว ๆ นี้)</p>
                    <p className="mt-1 text-sm text-white/75">สมาชิกไม่จำกัด · หลายประเทศ หลายสกุลเงิน · เก็บทริปไว้ดูย้อนหลัง</p>
                </Card>
            )}

            {/* Status */}
            {isOrganizer && trip.status === 'settling' && (
                <>
                    <SectionTitle>สถานะทริป</SectionTitle>
                    <Button variant="secondary" className="w-full" disabled={!online} onClick={() => setStatus(trip.id, 'active')}>
                        <RotateCcw className="size-4" /> เปิดทริปอีกครั้ง (เพิ่มรายการได้)
                    </Button>
                </>
            )}

            {/* Sheets */}
            <Sheet open={sheet === 'member'} onClose={() => setSheet(null)} title="เพิ่มชื่อเพื่อน (รอเข้าร่วม)">
                <p className="mb-3 text-sm text-slate-500">บันทึกรายการให้เพื่อนได้ก่อน เมื่อเพื่อนเข้าทริปจะกดเลือกชื่อนี้</p>
                <Field label="ชื่อเล่น" error={nameCheck.block ? nameCheck.message : ''}>
                    <input className={inputCls} value={newName} maxLength={20} onChange={(e) => setNewName(e.target.value)} placeholder="เช่น ปอย" />
                </Field>
                <Button className="my-4 w-full" disabled={!newName.trim() || nameCheck.block} onClick={savePlaceholder}>เพิ่ม</Button>
            </Sheet>

            <Sheet open={sheet === 'regen'} onClose={() => setSheet(null)} title="สร้างลิงก์เชิญใหม่?">
                <p className="text-sm text-slate-500">ลิงก์และโค้ดเดิมจะใช้ไม่ได้ทันที เหมาะเมื่อลิงก์หลุดไปที่อื่น สมาชิกที่เข้าแล้วไม่ได้รับผลกระทบ</p>
                <Button className="my-4 w-full" onClick={() => { regenerateInvite(trip.id); setSheet(null) }}>สร้างลิงก์ใหม่</Button>
            </Sheet>
        </Page>
    )
}