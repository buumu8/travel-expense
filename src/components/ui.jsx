import { ArrowLeft } from 'lucide-react'

import { LogoMark } from './Logo'

import { useGoBack } from '../hooks/useGoBack'


export const cx = (...a) => a.filter(Boolean).join(' ')


export function Page({ title, subtitle, back, right, children, className }) {

    const goBackHistory = useGoBack()

    const goBack = () => (typeof back === 'function' ? back() : goBackHistory(back))

    return (
        <div className="flex min-h-dvh flex-col">
            <header className="pt-safe sticky top-0 z-20 bg-slate-50/85 backdrop-blur-md">
                <div className="flex h-14 items-center gap-1 px-2">
                    {back ? (
                        <button onClick={goBack} aria-label="ย้อนกลับ" className="grid size-10 place-items-center rounded-full active:bg-slate-200/70">
                            <ArrowLeft className="size-5" />
                        </button>
                    ) : (
                        <span className="w-2" />
                    )}
                    <div className="min-w-0 flex-1 px-1">
                        <h1 className="truncate text-[17px] font-semibold leading-tight">{title}</h1>
                        {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
                    </div>
                    {right}
                </div>
            </header>
            <main className={cx('flex-1 px-4 pb-32', className)}>{children}</main>
        </div>
    )
}

const VARIANTS = {
    primary: 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 active:bg-brand-700',
    secondary: 'bg-white text-slate-800 ring-1 ring-slate-200 active:bg-slate-50',
    soft: 'bg-brand-50 text-brand-700 active:bg-brand-100',
    ghost: 'text-slate-600 active:bg-slate-100',
    line: 'bg-line text-white shadow-lg shadow-green-600/20',
    danger: 'bg-red-50 text-red-600 active:bg-red-100',
    dark: 'bg-slate-900 text-white active:bg-slate-800',
}
const SIZES = { sm: 'h-9 px-3 text-sm rounded-xl', md: 'h-12 px-5 text-[15px] rounded-2xl', lg: 'h-14 px-6 text-base rounded-2xl' }

export function Button({ variant = 'primary', size = 'md', className, children, ...p }) {
    return (
        <button
            type="button"
            {...p}
            className={cx('inline-flex items-center justify-center gap-2 font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40', VARIANTS[variant], SIZES[size], className)}
        >
            {children}
        </button>
    )
}

export function Card({ className, children, ...p }) {
    return <div {...p} className={cx('rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100', className)}>{children}</div>
}

export const inputCls =
    'h-12 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-slate-200 outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-brand-400'

export function Field({ label, hint, error, children }) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
            {children}
            {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
        </label>
    )
}

export function Segmented({ value, onChange, options, disabled }) {
    return (
        <div className="grid rounded-2xl bg-slate-100 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(o.value)}
                    className={cx('h-10 rounded-xl text-sm font-semibold transition', value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}
                >
                    {o.label}
                </button>
            ))}
        </div>
    )
}

export function Chip({ active, className, children, ...p }) {
    return (
        <button
            type="button"
            {...p}
            className={cx(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition active:scale-95',
                active ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200',
                className,
            )}
        >
            {children}
        </button>
    )
}

const AVATAR = { xs: ['size-5 text-xs', 20], sm: ['size-7 text-sm', 28], md: ['size-10 text-lg', 40], lg: ['size-16 text-3xl', 64] }
export function Avatar({ member, size = 'md', className }) {
    const [cls, px] = AVATAR[size]
    if (member?.isPot) return <LogoMark size={px} className={cx('shrink-0', className)} />
    return <span className={cx('grid shrink-0 place-items-center rounded-full bg-slate-100', cls, className)}>{member?.emoji ?? '🙂'}</span>
}

export function MemberChips({ members, value, onChange }) {
    return (
        <div className="flex flex-wrap gap-2">
            {members.map((m) => (
                <Chip key={m.id} active={value === m.id} onClick={() => onChange(m.id)}>
                    <Avatar member={m} size="xs" /> {m.nickname}
                </Chip>
            ))}
        </div>
    )
}

export function Sheet({ open, onClose, title, children }) {
    if (!open) return null
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-slate-900/40 animate-[fade_.2s_ease-out]" onClick={onClose} />
            <div className="pb-safe relative max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white px-4 pt-3 shadow-2xl animate-[sheet_.25s_cubic-bezier(.2,.8,.2,1)]">
                <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
                {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
                {children}
            </div>
        </div>
    )
}

const TONES = {
    slate: 'bg-slate-100 text-slate-600',
    brand: 'bg-brand-50 text-brand-700',
    amber: 'bg-amber-50 text-amber-700',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-600',
}
export function Badge({ tone = 'slate', children }) {
    return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold', TONES[tone])}>{children}</span>
}

export function Callout({ tone = 'brand', icon, title, children, className }) {
    const t = { brand: 'bg-brand-50 text-brand-800', amber: 'bg-amber-50 text-amber-800', slate: 'bg-slate-100 text-slate-700', green: 'bg-emerald-50 text-emerald-800' }[tone]
    return (
        <div className={cx('flex gap-3 rounded-2xl p-3.5 text-sm', t, className)}>
            {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
            <div className="min-w-0 flex-1">
                {title && <p className="font-semibold">{title}</p>}
                <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>
            </div>
        </div>
    )
}

export function Row({ label, children }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
            <span className="shrink-0 text-slate-500">{label}</span>
            <span className="min-w-0 text-right font-medium">{children}</span>
        </div>
    )
}

export function SectionTitle({ children, action }) {
    return (
        <div className="mb-2 mt-7 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{children}</h2>
            {action}
        </div>
    )
}

export function Empty({ title, text, children }) {
    return (
        <div className="flex flex-col items-center py-10 text-center">
            <LogoMark size={64} />
            <p className="mt-4 font-semibold">{title}</p>
            {text && <p className="mt-1 max-w-xs text-sm text-slate-500">{text}</p>}
            {children && <div className="mt-5">{children}</div>}
        </div>
    )
}