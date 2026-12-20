import liff from '@line/liff'
import { fmtRange } from './format'

const LIFF_ID = import.meta.env.VITE_LIFF_ID
export const isMock = !LIFF_ID
let ready

export function initLiff() {
    if (isMock) return Promise.resolve()
    ready ??= liff.init({ liffId: LIFF_ID })
    return ready
}

export const canAutoLogin = () => !isMock && liff.isLoggedIn()

export async function loginWithLine() {
    if (isMock) {
        let id = localStorage.getItem('nk-mock-uid')
        if (!id) {
            id = `Umock${Math.random().toString(36).slice(2, 12)}`
            localStorage.setItem('nk-mock-uid', id)
        }
        return { userId: id, displayName: 'เพื่อนเดโม' }
    }
    await initLiff()
    if (!liff.isLoggedIn()) {
        liff.login({ redirectUri: window.location.href })
        return null
    }
    const p = await liff.getProfile()
    // Only userId is kept. displayName is used once as a nickname suggestion.
    return { userId: p.userId, displayName: p.displayName }
}

export function logoutLine() {
    if (!isMock && liff.isLoggedIn()) liff.logout()
}

export function inviteUrl(code) {
    return LIFF_ID
        ? `https://liff.line.me/${LIFF_ID}?join=${code}`
        : `${window.location.origin}${window.location.pathname}?join=${code}`
}

function inviteFlex(trip, inviter, url) {
    const count = trip.members.filter((m) => !m.isPot).length
    return {
        type: 'flex',
        altText: `${inviter} ชวนเข้าทริป ${trip.name}`,
        contents: {
            type: 'bubble',
            body: {
                type: 'box',
                layout: 'vertical',
                spacing: 'sm',
                contents: [
                    { type: 'text', text: '🐷 น้องกลางชวนเข้าทริป!', size: 'sm', color: '#E11D48', weight: 'bold' },
                    { type: 'text', text: `${trip.emoji} ${trip.name}`, size: 'xl', weight: 'bold', wrap: true },
                    { type: 'text', text: `${fmtRange(trip.startDate, trip.endDate)} · ${count} คน`, size: 'sm', color: '#64748B' },
                    { type: 'text', text: `${inviter} ชวนคุณมาหารค่าเที่ยวด้วยกัน`, size: 'sm', color: '#64748B', wrap: true },
                ],
            },
            footer: {
                type: 'box',
                layout: 'vertical',
                contents: [{ type: 'button', style: 'primary', color: '#E11D48', action: { type: 'uri', label: 'เข้าร่วมทริป', uri: url } }],
            },
        },
    }
}

async function shareOrCopy(text, url) {
    if (navigator.share) {
        await navigator.share({ text, url })
        return 'shared'
    }
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text)
    return 'copied'
}

export async function shareInvite(trip, inviter) {
    const url = inviteUrl(trip.inviteCode)
    if (!isMock) {
        await initLiff()
        if (liff.isApiAvailable('shareTargetPicker')) {
            const res = await liff.shareTargetPicker([inviteFlex(trip, inviter, url)])
            return res ? 'sent' : 'cancelled'
        }
    }
    return shareOrCopy(`${inviter} ชวนเข้าทริป ${trip.name} บน NongKlang`, url)
}

export async function shareText(text) {
    if (!isMock) {
        await initLiff()
        if (liff.isApiAvailable('shareTargetPicker')) {
            const res = await liff.shareTargetPicker([{ type: 'text', text }])
            return res ? 'sent' : 'cancelled'
        }
    }
    return shareOrCopy(text)
}