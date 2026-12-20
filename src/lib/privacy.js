function luhn(d) {
    let sum = 0
    let alt = false
    for (let i = d.length - 1; i >= 0; i--) {
        let n = +d[i]
        if (alt) { n *= 2; if (n > 9) n -= 9 }
        sum += n
        alt = !alt
    }
    return sum % 10 === 0
}

function thaiId(d) {
    if (d.length !== 13) return false
    let s = 0
    for (let i = 0; i < 12; i++) s += +d[i] * (13 - i)
    return (11 - (s % 11)) % 10 === +d[12]
}

/** Blocks card/ID numbers in free text, warns on phone/account-like numbers. */
export function checkSensitive(text = '') {
    const runs = text.match(/\d[\d\s-]{7,}\d/g) || []
    for (const r of runs) {
        const d = r.replace(/\D/g, '')
        if (thaiId(d)) return { block: true, message: 'ดูเหมือนเลขบัตรประชาชน กรุณาลบออก' }
        if (d.length >= 13 && d.length <= 19 && luhn(d)) return { block: true, message: 'ดูเหมือนเลขบัตรเครดิต/เดบิต กรุณาลบออก' }
        if (/^0\d{9}$/.test(d)) return { block: false, message: 'มีเบอร์โทรในข้อความ แนะนำให้ลบออก' }
        if (d.length >= 10) return { block: false, message: 'มีตัวเลขยาวคล้ายเลขบัญชี แนะนำให้ลบออก' }
    }
    return { block: false, message: '' }
}