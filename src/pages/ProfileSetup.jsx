import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { AVATARS } from '../config'
import { Page, Field, inputCls, Button, cx } from '../components/ui'
import { checkSensitive } from '../lib/privacy'
import { peekAfter } from '../lib/nav'
import { useGoBack } from '../hooks/useGoBack'

export default function ProfileSetup() {
    const user = useStore((s) => s.user)
    const saveProfile = useStore((s) => s.saveProfile)
    const nav = useNavigate()
    const goBack = useGoBack()
    const edit = !!user?.nickname
    const [nickname, setNickname] = useState(user?.nickname || user?.suggestedName || '')
    const [emoji, setEmoji] = useState(user?.emoji || '😎')
    const [email, setEmail] = useState(user?.email || '')

    if (!user) return <Navigate to="/" replace />
    if (!user.consentAt) return <Navigate to="/consent" replace />

    const nick = checkSensitive(nickname)
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    const valid = nickname.trim().length > 0 && nickname.length <= 20 && !nick.block && emailOk

    const submit = () => {
        saveProfile({ nickname: nickname.trim(), emoji, email: email.trim() })
        if (edit) goBack('/me')
        else nav(peekAfter(), { replace: true })
    }

    return (
        <Page title={edit ? 'แก้ไขโปรไฟล์' : 'ตั้งค่าโปรไฟล์'} back={edit ? '/me' : undefined} className="pb-10">
            <div className="mt-4 flex flex-col items-center">
                <span className="grid size-24 place-items-center rounded-full bg-white text-5xl shadow-sm ring-1 ring-slate-100">{emoji}</span>
                <p className="mt-3 text-lg font-semibold">{nickname || 'ชื่อเล่นของคุณ'}</p>
            </div>

            <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
                {AVATARS.map((a) => (
                    <button
                        key={a}
                        type="button"
                        onClick={() => setEmoji(a)}
                        className={cx('grid size-12 shrink-0 place-items-center rounded-2xl text-2xl transition', emoji === a ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-white ring-1 ring-slate-200')}
                    >
                        {a}
                    </button>
                ))}
            </div>

            <div className="mt-6 space-y-4">
                <Field label="ชื่อเล่น" hint="เพื่อนในทริปจะเห็นชื่อนี้ ไม่ต้องใช้ชื่อจริง" error={nick.block ? nick.message : ''}>
                    <input className={inputCls} value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} placeholder="เช่น เบนซ์" />
                </Field>
                <Field label="อีเมล (ช่องทางสำรอง)" hint="ใช้ส่งสรุปเมื่อ LINE ส่งไม่ได้ · ใช้อีเมลแฝงได้ · จะยืนยันด้วยรหัส OTP">
                    <input className={inputCls} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </Field>
            </div>

            <Button className="mt-8 w-full" size="lg" disabled={!valid} onClick={submit}>
                {edit ? 'บันทึก' : 'เริ่มใช้งาน'}
            </Button>
        </Page>
    )
}