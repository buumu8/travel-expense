import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { ShieldCheck } from 'lucide-react'
import { Sheet, Field, inputCls, Callout } from './ui'
import { isValidPromptPayId, promptPayPayload } from '../lib/promptpay'
import { formatMoney } from '../lib/money'

/** PromptPay ID lives only in this component's memory and is cleared on close. */
export default function PromptPaySheet({ open, onClose, amountSatang, payerName }) {
    const [id, setId] = useState('')
    useEffect(() => { if (!open) setId('') }, [open])
    const valid = isValidPromptPayId(id)
    const payload = valid ? promptPayPayload(id, amountSatang / 100) : ''

    return (
        <Sheet open={open} onClose={onClose} title="QR รับเงิน PromptPay">
            <p className="text-sm text-slate-500">ให้ {payerName} สแกนเพื่อโอน</p>
            <p className="mb-4 text-3xl font-bold tabular-nums">{formatMoney(amountSatang, 'THB')}</p>
            <Field label="พร้อมเพย์ของคุณ" hint="เบอร์โทร / เลขบัตรประชาชน / e-Wallet">
                <input
                    className={inputCls}
                    inputMode="numeric"
                    autoComplete="off"
                    value={id}
                    onChange={(e) => setId(e.target.value.replace(/[^\d-\s]/g, ''))}
                    placeholder="08x-xxx-xxxx"
                />
            </Field>
            <div className="my-5 grid place-items-center">
                {valid ? (
                    <div className="rounded-3xl bg-white p-3 ring-1 ring-slate-200">
                        <QRCodeSVG value={payload} size={220} level="M" marginSize={2} />
                    </div>
                ) : (
                    <div className="grid size-[244px] place-items-center rounded-3xl bg-slate-100 text-sm text-slate-400">กรอกพร้อมเพย์เพื่อสร้าง QR</div>
                )}
            </div>
            <Callout tone="green" icon={<ShieldCheck className="size-4" />}>
                เลขพร้อมเพย์ไม่ถูกบันทึก ไม่ถูกส่งไปที่เซิร์ฟเวอร์ และจะถูกลบทันทีเมื่อปิดหน้านี้
            </Callout>
            <p className="my-4 text-center text-xs text-slate-500">ผู้โอนควรตรวจชื่อผู้รับในแอปธนาคารก่อนยืนยันทุกครั้ง</p>
        </Sheet>
    )
}