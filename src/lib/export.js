import { decimals } from './money'
import { catOf, expenseLabel } from './format'
import { memberById, visibleExpenses } from './trip'

const num = (minor, cur) => (minor / 10 ** decimals(cur)).toFixed(decimals(cur))

function download(content, filename, type) {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadCsv(trip, meId) {
    const name = (id) => memberById(trip, id)?.nickname ?? '?'
    const rows = [['วันที่', 'รายการ', 'หมวด', 'ประเภท', 'ผู้จ่าย', 'คนหาร', 'ยอดเดิม', 'สกุล', 'เรท', 'ค่าธรรมเนียม (฿)', 'มูลค่า (฿)', 'สถานะบัตร', 'ยกเลิก']]
    for (const e of visibleExpenses(trip, meId)) {
        rows.push([
            e.createdAt, expenseLabel(e), catOf(e.category).label, e.type === 'group' ? 'กลุ่ม' : 'ส่วนตัว',
            name(e.paidBy), e.participants.map(name).join(' / '), num(e.amountMinor, e.currency), e.currency,
            e.rate, num(e.feeSatang || 0, 'THB'), num(e.thbSatang, 'THB'), e.cardStatus ?? '', e.voided ? `ยกเลิก: ${e.voidReason}` : '',
        ])
    }
    rows.push([], ['การโอน / เติมกองกลาง'], ['วันที่', 'ประเภท', 'จาก', 'ถึง', 'ยอด (฿)', 'สถานะ'])
    for (const t of trip.transfers) rows.push([t.at, t.kind, name(t.fromId), name(t.toId), num(t.thbSatang, 'THB'), t.status])
    const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    download(csv, `${trip.name}-statement.csv`, 'text/csv;charset=utf-8')
}

export function downloadJson(data, filename) {
    download(JSON.stringify(data, null, 2), filename, 'application/json')
}