import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { useStore } from '../store/useStore'
import { Logo, LogoMark } from '../components/Logo'
import { Button } from '../components/ui'
import { loginWithLine, canAutoLogin, isMock } from '../lib/liff'
import { nextOnboardingStep, peekAfter } from '../lib/nav'

const FEATURES = [
    { icon: '🐷', title: 'น้องกลาง = เพื่อนร่วมทริปอีกคน', text: 'กองกลางมีบัญชีของตัวเอง ใครเติม ใครจ่าย เห็นครบ' },
    { icon: '💱', title: 'หลายสกุลเงิน + ค่าธรรมเนียมบัตร', text: 'ล็อกเรท ณ ตอนจ่าย แล้วปรับตามยอดจริงทีหลัง' },
    { icon: '⚡', title: 'เคลียร์ยอดด้วย PromptPay', text: 'โอนน้อยครั้งที่สุด สร้าง QR บนเครื่องคุณเอง' },
]

export default function Landing() {
    const user = useStore((s) => s.user)
    const loginUser = useStore((s) => s.loginUser)
    const nav = useNavigate()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (user) nav(nextOnboardingStep(user) ?? peekAfter(), { replace: true })
    }, [user, nav])

    async function login() {
        setBusy(true)
        setError('')
        try {
            const profile = await loginWithLine()
            if (profile) loginUser(profile)
        } catch (e) {
            console.error(e)
            setError('เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง')
        } finally {
            setBusy(false)
        }
    }

    useEffect(() => {
        if (!user && canAutoLogin()) login()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div className="flex min-h-dvh flex-col bg-gradient-to-b from-brand-50 via-white to-slate-50">
            <div className="pt-safe px-6 pt-5">
                <Logo />
            </div>

            <div className="flex flex-1 flex-col justify-center px-6 py-8">
                <div className="relative mx-auto mb-8">
                    <div className="absolute inset-0 scale-150 rounded-full bg-brand-200/50 blur-3xl" />
                    <LogoMark size={112} className="relative drop-shadow-xl" />
                </div>
                <h1 className="text-center text-[28px] font-bold leading-tight text-slate-900">
                    เที่ยวกับเพื่อน
                    <br />
                    ให้ <span className="text-brand-600">น้องกลาง</span> ดูเรื่องเงิน
                </h1>
                <p className="mx-auto mt-3 max-w-xs text-center text-slate-500">
                    บันทึกง่าย หลายสกุลเงิน แล้วสรุปให้ว่าใครต้องโอนให้ใครเท่าไร
                </p>

                <ul className="mt-8 space-y-2.5">
                    {FEATURES.map((f) => (
                        <li key={f.title} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-slate-100">
                            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-xl">{f.icon}</span>
                            <div>
                                <p className="text-sm font-semibold">{f.title}</p>
                                <p className="text-xs text-slate-500">{f.text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="pb-safe sticky bottom-0 bg-gradient-to-t from-slate-50 via-slate-50 px-6 pt-4">
                <Button variant="line" size="lg" className="w-full" onClick={login} disabled={busy}>
                    <MessageCircle className="size-5" fill="currentColor" />
                    {busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบด้วย LINE'}
                </Button>
                {error && <p className="mt-2 text-center text-sm text-red-600">{error}</p>}
                <p className="mt-3 text-center text-xs text-slate-400">ไม่ต้องใช้ชื่อจริง · ไม่เก็บเลขบัตร · ไม่เก็บเลขพร้อมเพย์</p>
                {isMock && <p className="mt-1 text-center text-[11px] font-medium text-amber-600">โหมดเดโม (ยังไม่ได้ตั้ง LIFF ID)</p>}
            </div>
        </div>
    )
}