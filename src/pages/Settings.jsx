import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Bell, Mail, Download, Trash2, ShieldCheck, Info } from 'lucide-react'
import { useStore } from '../store/useStore'
import { APP } from '../config'
import { Page, Card, Button, Row, SectionTitle, Sheet, Callout, inputCls, cx } from '../components/ui'
import { maskEmail } from '../lib/format'
import { downloadJson } from '../lib/export'
import { visibleExpenses } from '../lib/trip'
import { logoutLine, isMock } from '../lib/liff'

function Switch({ checked, onChange, label }) {
    return (
        <button
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={cx('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-brand-600' : 'bg-slate-300')}
        >
            <span className={cx('absolute top-0.5 size-6 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
        </button>
    )
}

export default function Settings({ onBack }) {
    const user = useStore((s) => s.user)
    const trips = useStore((s) => s.trips)
    const acceptConsent = useStore((s) => s.acceptConsent)
    const deleteAccount = useStore((s) => s.deleteAccount)
    const nav = useNavigate()
    const [sheet, setSheet] = useState(false)
    const [confirmText, setConfirmText] = useState('')

    const myTrips = Object.values(trips).filter((t) => t.members.some((m) => m.userId === user.id))
    const organizing = myTrips.filter((t) => t.members.find((m) => m.userId === user.id)?.id === t.organizerId && t.status !== 'locked')

    function exportMine() {
        const data = {
            exportedAt: new Date().toISOString(),
            app: `${APP.name} ${APP.version}`,
            profile: user,
            trips: myTrips.map((t) => {
                const me = t.members.find((m) => m.userId === user.id)
                return {
                    name: t.name,
                    startDate: t.startDate,
                    endDate: t.endDate,
                    currency: t.currency,
                    me: { nickname: me.nickname, isOrganizer: t.organizerId === me.id },
                    members: t.members.map(({ userId, ...m }) => m),
                    expenses: visibleExpenses(t, me.id),
                    transfers: t.transfers,
                }
            }),
        }
        downloadJson(data, 'nongklang-my-data.json')
    }

    function removeAccount() {
        nav('/', { replace: true })
        deleteAccount()
        logoutLine()
    }

    return (
        <Page title="บัญชีของฉัน" back={onBack || '/trips'}>
            {/* Profile */}
            <Link to="/profile" className="mt-1 flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 active:scale-[0.99]">
                <span className="grid size-16 place-items-center rounded-full bg-slate-100 text-4xl">{user.emoji}</span>
                <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">{user.nickname}</p>
                    <p className="truncate text-sm text-slate-500">{maskEmail(user.email)}</p>
                    <p className="mt-0.5 text-xs font-medium text-brand-600">แก้ไขชื่อเล่น / อีโมจิ / อีเมล</p>
                </div>
                <ChevronRight className="size-5 text-slate-300" />
            </Link>

            {/* Notifications */}
            <SectionTitle>การแจ้งเตือน</SectionTitle>
            <Card className="divide-y divide-slate-100 py-1">
                <div className="flex items-start gap-3 py-3">
                    <Bell className="mt-0.5 size-5 text-line" />
                    <div className="flex-1">
                        <p className="text-sm font-medium">LINE จากน้องกลาง</p>
                        <p className="text-xs text-slate-500">สรุปวันละครั้งตามเวลาที่ผู้จัดทริปตั้ง · กด “ยอดตอนนี้” ในแชตได้ตลอดโดยไม่เปลืองโควตา</p>
                    </div>
                </div>
                <div className="flex items-start gap-3 py-3">
                    <Mail className="mt-0.5 size-5 text-slate-500" />
                    <div className="flex-1">
                        <p className="text-sm font-medium">อีเมลสำรอง</p>
                        <p className="text-xs text-slate-500">ใช้อัตโนมัติเมื่อส่ง LINE ไม่ได้ · {maskEmail(user.email)}</p>
                    </div>
                </div>
            </Card>

            {/* Privacy */}
            <SectionTitle>ความเป็นส่วนตัว</SectionTitle>
            <Card className="divide-y divide-slate-100 py-1">
                <div className="flex items-center gap-3 py-3">
                    <div className="flex-1">
                        <p className="text-sm font-medium">สถิติการใช้งานแบบไม่ระบุตัวตน</p>
                        <p className="text-xs text-slate-500">ช่วยให้เราพัฒนาแอป ปิดได้ทุกเมื่อ</p>
                    </div>
                    <Switch checked={!!user.analytics} onChange={(v) => acceptConsent(v)} label="สถิติการใช้งาน" />
                </div>
                <Row label="ยินยอมเมื่อ">{user.consentAt ? new Date(user.consentAt).toLocaleString('th-TH') : '-'}</Row>
                <button onClick={exportMine} className="flex w-full items-center gap-3 py-3 text-left active:bg-slate-50">
                    <Download className="size-5 text-slate-500" />
                    <span className="flex-1 text-sm font-medium">ดาวน์โหลดข้อมูลของฉัน (JSON)</span>
                    <ChevronRight className="size-5 text-slate-300" />
                </button>
            </Card>

            <Callout tone="green" icon={<ShieldCheck className="size-4" />} className="mt-3">
                เราไม่เก็บชื่อจริง รูปโปรไฟล์ LINE เลขบัตร เลขบัญชี หรือเลขพร้อมเพย์ และแอปนี้ไม่ได้ถือหรือโอนเงินจริง
            </Callout>

            {/* About */}
            <SectionTitle>เกี่ยวกับ</SectionTitle>
            <Card className="divide-y divide-slate-100 py-1">
                <Row label="เวอร์ชัน">{APP.name} {APP.version}</Row>
                <Row label="โหมด">{isMock ? 'เดโม (ข้อมูลอยู่ในเครื่องนี้เท่านั้น)' : 'LINE LIFF'}</Row>
                <Row label="เอกสาร">
                    <span className="text-brand-700">เงื่อนไขการใช้งาน · นโยบายความเป็นส่วนตัว</span>
                </Row>
            </Card>

            {/* Danger zone */}
            <Button variant="danger" className="mt-8 w-full" onClick={() => setSheet(true)}>
                <Trash2 className="size-4" /> ลบบัญชีและข้อมูลของฉัน
            </Button>

            <Sheet open={sheet} onClose={() => { setSheet(false); setConfirmText('') }} title="ลบบัญชี?">
                <div className="space-y-3">
                    {organizing.length > 0 && (
                        <Callout tone="amber" icon={<Info className="size-4" />}>
                            คุณเป็นผู้จัด {organizing.length} ทริปที่ยังไม่ล็อก ({organizing.map((t) => t.name).join(', ')}) ควรเคลียร์ยอดหรือโอนสิทธิ์ผู้จัดก่อน
                        </Callout>
                    )}
                    <p className="text-sm text-slate-600">
                        โปรไฟล์และรายการส่วนตัวของคุณจะถูกลบถาวร รายการกลุ่มยังอยู่เพื่อให้ยอดของเพื่อนถูกต้อง แต่ชื่อคุณจะเปลี่ยนเป็น “อดีตสมาชิก”
                    </p>
                    {isMock && <p className="text-xs text-amber-600">โหมดเดโม: ข้อมูลทริปทั้งหมดในเครื่องนี้จะถูกลบ</p>}
                    <input className={inputCls} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder='พิมพ์ "ลบ" เพื่อยืนยัน' />
                    <Button variant="danger" className="mb-4 w-full" disabled={confirmText.trim() !== 'ลบ'} onClick={removeAccount}>
                        ลบบัญชีถาวร
                    </Button>
                </div>
            </Sheet>
        </Page>
    )
}