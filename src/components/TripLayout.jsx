import { Navigate, NavLink, Link, Outlet } from 'react-router-dom'
import { House, Bell, Plus, Wallet, HandCoins, WifiOff } from 'lucide-react'
import { useTrip } from '../hooks/useTrip'
import { useOnline } from '../hooks/useOnline'
import { unseenCount } from '../lib/trip'
import { cx } from './ui'

export default function TripLayout() {
    const { trip, me } = useTrip()
    const online = useOnline()
    if (!trip || !me) return <Navigate to="/trips" replace />
    return (
        <>
            {!online && (
                <div className="pt-safe sticky top-0 z-40 flex items-center justify-center gap-2 bg-slate-900 py-1.5 text-xs font-medium text-white">
                    <WifiOff className="size-3.5" /> ออฟไลน์ · เพิ่มรายการได้ แต่แก้ไขไม่ได้
                </div>
            )}
            <Outlet />
            <BottomNav trip={trip} me={me} />
        </>
    )
}

function BottomNav({ trip, me }) {
    const base = `/t/${trip.id}`
    const unseen = unseenCount(trip, me.id)
    const canAdd = trip.status === 'active'
    const item = ({ isActive }) =>
        cx('relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium transition', isActive ? 'text-brand-600' : 'text-slate-400')
    return (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-slate-200/70 bg-white/90 backdrop-blur-lg">
            <div className="grid grid-cols-5 items-end px-2 pt-1.5">
                <NavLink to={base} end replace className={item}>
                    <House className="size-6" />ทริป
                </NavLink>
                <NavLink to={`${base}/activity`} replace className={item}>
                    <Bell className="size-6" />อัปเดต
                    {unseen > 0 && (
                        <span className="absolute right-3 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                            {unseen > 99 ? '99+' : unseen}
                        </span>
                    )}
                </NavLink>
                {canAdd ? (
                    <Link to={`${base}/add`} aria-label="เพิ่มรายการ" className="mx-auto -mt-7 grid size-14 place-items-center rounded-2xl bg-brand-600 text-white shadow-xl shadow-brand-600/30 transition active:scale-95">
                        <Plus className="size-7" strokeWidth={2.5} />
                    </Link>
                ) : (
                    <span className="mx-auto -mt-7 grid size-14 place-items-center rounded-2xl bg-slate-200 text-slate-400">
                        <Plus className="size-7" />
                    </span>
                )}
                <NavLink to={`${base}/wallets`} replace className={item}>
                    <Wallet className="size-6" />กระเป๋า
                </NavLink>
                <NavLink to={`${base}/settle`} replace className={item}>
                    <HandCoins className="size-6" />เคลียร์ยอด
                </NavLink>
            </div>
        </nav>
    )
}