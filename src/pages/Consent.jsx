import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { LogoMark } from '../components/Logo'
import { Page, Card, Button } from '../components/ui'
import { logoutLine } from '../lib/liff'
import { nextOnboardingStep, peekAfter } from '../lib/nav'


const COLLECT = [
    ['รหัสผู้ใช้ LINE', 'เพื่อเข้าสู่ระบบและส่งสรุปรายวัน (ไม่เก็บชื่อและรูป LINE)'],
    ['ชื่อเล่น + อีโมจิ', 'ตั้งเองได้ ไม่ต้องใช้ชื่อจริง'],
    ['อีเมล', 'ช่องทางสำรองเมื่อแจ้งเตือน LINE ใช้ไม่ได้'],
    ['รายการค่าใช้จ่าย', 'เฉพาะในทริปที่คุณเข้าร่วม รายการส่วนตัวเห็นเฉพาะคุณ'],
]

function Check({ checked, onChange, children }) {
    return (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-100">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <span className="text-sm text-slate-700">{children}</span>
        </label>
    )
}

export default function Consent() {
    const user = useStore((s) => s.user)
    const accept = useStore((s) => s.acceptConsent)
    const remove = useStore((s) => s.deleteAccount)
    const nav = useNavigate()
    const [terms, setTerms] = useState(false)
    const [adult, setAdult] = useState(false)
    const [analytics, setAnalytics] = useState(false)

    if (!user) return <Navigate to="/" replace />

    if (user.consentAt) return <Navigate to={nextOnboardingStep(user) ?? peekAfter()} replace />


    const decline = () => {
        remove()
        logoutLine()
        nav('/', { replace: true })
    }

    return (
        <Page title="ความเป็นส่วนตัวของคุณ" back={decline} className="pb-10">
            <div className="mx-auto mt-2 w-fit">
                <LogoMark size={64} />
            </div>
            <p className="mt-3 text-center text-slate-600">น้องกลางเก็บข้อมูลเท่าที่จำเป็นเท่านั้น</p>

            <Card className="mt-5 divide-y divide-slate-100 py-1">
                {COLLECT.map(([t, d]) => (
                    <div key={t} className="py-3">
                        <p className="text-sm font-semibold">{t}</p>
                        <p className="text-xs text-slate-500">{d}</p>
                    </div>
                ))}
            </Card>

            <Card className="mt-3 space-y-1.5 text-xs text-slate-600">
                <p>❌ ไม่เก็บ: ชื่อจริง · เลขบัตร · เลขบัญชี · เลขพร้อมเพย์ · สลิปโอนเงิน</p>
                <p>🗓️ ทริปแพ็กฟรีถูกลบอัตโนมัติ 14 วันหลังจบทริป (ดาวน์โหลดสรุปเก็บไว้ได้)</p>
                <p>🌏 ข้อมูลจัดเก็บบนเซิร์ฟเวอร์ภูมิภาคสิงคโปร์</p>
                <p>💸 แอปนี้แค่ “จดบันทึก” ไม่ได้รับ ถือ หรือโอนเงินจริง</p>
            </Card>

            <div className="mt-5 space-y-2">
                <Check checked={terms} onChange={setTerms}>
                    ยอมรับ<span className="font-semibold text-brand-700"> เงื่อนไขการใช้งาน </span>และ
                    <span className="font-semibold text-brand-700"> นโยบายความเป็นส่วนตัว </span>(จำเป็น)
                </Check>
                <Check checked={adult} onChange={setAdult}>ฉันอายุ 20 ปีขึ้นไป (จำเป็น)</Check>
                <Check checked={analytics} onChange={setAnalytics}>ยินยอมให้เก็บสถิติการใช้งานแบบไม่ระบุตัวตน เพื่อพัฒนาแอป (ไม่บังคับ)</Check>
            </div>

            <Button className="mt-6 w-full" size="lg" disabled={!terms || !adult} onClick={() => { accept(analytics); nav('/profile', { replace: true }) }}>
                ยอมรับและไปต่อ
            </Button>
            <Button variant="ghost" className="mt-2 w-full" onClick={decline}>ไม่ยอมรับ</Button>
        </Page>
    )
}