import { useState } from 'react'
import { Send } from 'lucide-react'
import { shareInvite } from '../lib/liff'
import { Button } from './ui'

export default function InviteButton({ trip, me, className, variant = 'line' }) {
    const [msg, setMsg] = useState('')
    async function invite() {
        try {
            const r = await shareInvite(trip, me.nickname)
            setMsg({ sent: 'ส่งคำเชิญแล้ว 🎉', copied: 'คัดลอกลิงก์แล้ว วางในกลุ่ม LINE ได้เลย', shared: 'แชร์แล้ว' }[r] ?? '')
        } catch (e) {
            if (e?.name !== 'AbortError') setMsg('แชร์ไม่สำเร็จ ลองคัดลอกลิงก์ในหน้าตั้งค่าทริป')
        }
    }
    return (
        <div className={className}>
            <Button variant={variant} className="w-full" onClick={invite}>
                <Send className="size-4" /> ชวนเพื่อนผ่าน LINE
            </Button>
            {msg && <p className="mt-2 text-center text-xs text-slate-500">{msg}</p>}
        </div>
    )
}