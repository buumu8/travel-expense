import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { catOf, expenseLabel } from '../lib/format'
import { formatMoney } from '../lib/money'
import { memberById, isUnseen } from '../lib/trip'
import { Badge, cx } from './ui'

export default function ExpenseRow({ trip, me, e }) {
    const payer = memberById(trip, e.paidBy)
    const unseen = isUnseen(trip, me.id, e)
    return (
        <Link to={`/t/${trip.id}/e/${e.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-slate-100 text-xl">{catOf(e.category).emoji}</span>
            <div className="min-w-0 flex-1">
                <p className={cx('truncate text-[15px] font-medium', e.voided && 'text-slate-400 line-through')}>{expenseLabel(e)}</p>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    {e.type === 'personal' ? (
                        <span className="inline-flex items-center gap-1"><Lock className="size-3" /> ส่วนตัว</span>
                    ) : (
                        <span className="truncate">{payer?.id === me.id ? 'คุณ' : payer?.nickname} จ่าย · หาร {e.participants.length}</span>
                    )}
                    {e.cardStatus === 'pending' && !e.voided && <Badge tone="amber">รอยอดจริง</Badge>}
                    {e.voided && <Badge tone="red">ยกเลิก</Badge>}
                    {!e.voided && e.history.length > 1 && e.history.at(-1).action === 'edit' && <Badge>แก้ไข</Badge>}
                </div>
            </div>
            <div className="text-right">
                <p className={cx('font-semibold tabular-nums', e.voided && 'text-slate-400 line-through')}>{formatMoney(e.amountMinor, e.currency)}</p>
                {e.currency !== 'THB' && <p className="text-xs text-slate-400 tabular-nums">{formatMoney(e.thbSatang, 'THB')}</p>}
            </div>
            {unseen && <span className="size-2 shrink-0 rounded-full bg-brand-500" />}
        </Link>
    )
}