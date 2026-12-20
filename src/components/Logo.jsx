import { useId } from 'react'

export function LogoMark({ size = 40, className }) {
    const gid = `g${useId().replace(/:/g, '')}`
    return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
            <rect width="48" height="48" rx="14" fill={`url(#${gid})`} />
            <path d="M24 13C18.48 13 14 17.48 14 23C14 26.5 15.8 29.6 18.5 31.4V34.5C18.5 35.33 19.17 36 20 36H21C21.83 36 22.5 35.33 22.5 34.5V33H25.5V34.5C25.5 35.33 26.17 36 27 36H28C28.83 36 29.5 35.33 29.5 34.5V31.4C32.2 29.6 34 26.5 34 23C34 17.48 29.52 13 24 13Z" fill="white" />
            <rect x="21" y="16.5" width="6" height="2" rx="1" fill="#E11D48" />
            <circle cx="19.8" cy="21" r="1.1" fill="#E11D48" />
            <circle cx="28.2" cy="21" r="1.1" fill="#E11D48" />
            <ellipse cx="24" cy="25" rx="3.6" ry="2.6" fill="#FFE4E6" />
            <circle cx="22.6" cy="25" r="0.8" fill="#E11D48" />
            <circle cx="25.4" cy="25" r="0.8" fill="#E11D48" />
            <defs>
                <linearGradient id={gid} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FB7185" />
                    <stop offset="1" stopColor="#E11D48" />
                </linearGradient>
            </defs>
        </svg>
    )
}

export function Logo({ size = 34 }) {
    return (
        <div className="flex items-center gap-2">
            <LogoMark size={size} />
            <span className="text-lg font-bold tracking-tight text-slate-900">
                Nong<span className="text-brand-600">Klang</span>
            </span>
        </div>
    )
}