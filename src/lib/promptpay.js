// EMVCo PromptPay payload, generated 100% on-device. The ID is never stored or sent.
const f = (id, v) => id + String(v.length).padStart(2, '0') + v

function crc16(s) {
    let crc = 0xffff
    for (let i = 0; i < s.length; i++) {
        crc ^= s.charCodeAt(i) << 8
        for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
    return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function isValidPromptPayId(raw) {
    const d = raw.replace(/\D/g, '')
    return /^0\d{9}$/.test(d) || d.length === 13 || d.length === 15
}

export function promptPayPayload(raw, amountBaht) {
    const d = raw.replace(/\D/g, '')
    const account =
        d.length === 15 ? f('03', d) : d.length === 13 ? f('02', d) : f('01', `0000000000000${'66'}${d.slice(1)}`.slice(-13))
    const body =
        f('00', '01') +
        f('01', amountBaht ? '12' : '11') +
        f('29', f('00', 'A000000677010111') + account) +
        f('53', '764') +
        (amountBaht ? f('54', amountBaht.toFixed(2)) : '') +
        f('58', 'TH') +
        '6304'
    return body + crc16(body)
}