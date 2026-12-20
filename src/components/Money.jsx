import { useStore } from '../store/useStore'
import { useRate } from '../hooks/useRate'
import { formatMoney, decimals, currencySymbol } from '../lib/money'
import { cx } from './ui'

/** Shows THB satang as local currency (≈, today's rate) or THB based on user's toggle. */
export function TripMoney({ satang, trip, sub = true, className }) {
    const view = useStore((s) => s.prefs[trip.id] ?? 'local')
    const fx = useRate(trip.currency)
    if (view === 'THB' || trip.currency === 'THB' || !fx) {
        return <span className={className}>{formatMoney(satang, 'THB')}</span>
    }
    const local = Math.round((satang / 100 / fx.rate) * 10 ** decimals(trip.currency))
    return (
        <span className={className}>
            ≈ {formatMoney(local, trip.currency)}
            {sub && <span className="block text-xs font-normal opacity-70">{formatMoney(satang, 'THB')}</span>}
        </span>
    )
}

/** Pill toggle: local currency ↔ THB. Saved per trip in the store. */
export function ViewToggle({ trip, dark }) {
    const view = useStore((s) => s.prefs[trip.id] ?? 'local')
    const setView = useStore((s) => s.setView)
    if (trip.currency === 'THB') return null
    return (
        <div className={cx('flex rounded-full p-0.5 text-xs font-semibold', dark ? 'bg-white/15' : 'bg-slate-100')}>
            {['local', 'THB'].map((v) => (
                <button
                    key={v}
                    type="button"
                    onClick={() => setView(trip.id, v)}
                    className={cx(
                        'rounded-full px-3 py-1 transition',
                        view === v
                            ? dark ? 'bg-white text-brand-700' : 'bg-white shadow-sm'
                            : dark ? 'text-white/80' : 'text-slate-500',
                    )}
                >
                    {v === 'local' ? currencySymbol(trip.currency) : '฿'}
                </button>
            ))}
        </div>
    )
}