export function uid() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
    // Fallback for non-secure contexts (e.g. testing over LAN IP)
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('')
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 chars → no modulo bias
export function makeInviteCode(len = 10) {
    return Array.from(crypto.getRandomValues(new Uint8Array(len)), (x) => ALPHABET[x % 32]).join('')
}