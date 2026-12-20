export const APP = { name: 'NongKlang', mascot: 'น้องกลาง', version: '0.1.0-demo' }
export const POT_ID = 'pot'

// Free plan limits (enforced in UI now, must also be enforced in DB later)
export const FREE_LIMITS = { members: 6, days: 10, countries: 1 }

export const COUNTRIES = [
    { code: 'KR', name: 'เกาหลีใต้', flag: '🇰🇷', currency: 'KRW', tz: 'Asia/Seoul' },
    { code: 'JP', name: 'ญี่ปุ่น', flag: '🇯🇵', currency: 'JPY', tz: 'Asia/Tokyo' },
    { code: 'TW', name: 'ไต้หวัน', flag: '🇹🇼', currency: 'TWD', tz: 'Asia/Taipei' },
    { code: 'CN', name: 'จีน', flag: '🇨🇳', currency: 'CNY', tz: 'Asia/Shanghai' },
    { code: 'HK', name: 'ฮ่องกง', flag: '🇭🇰', currency: 'HKD', tz: 'Asia/Hong_Kong' },
    { code: 'SG', name: 'สิงคโปร์', flag: '🇸🇬', currency: 'SGD', tz: 'Asia/Singapore' },
    { code: 'VN', name: 'เวียดนาม', flag: '🇻🇳', currency: 'VND', tz: 'Asia/Ho_Chi_Minh' },
    { code: 'US', name: 'สหรัฐฯ', flag: '🇺🇸', currency: 'USD', tz: 'America/New_York' },
    { code: 'GB', name: 'อังกฤษ', flag: '🇬🇧', currency: 'GBP', tz: 'Europe/London' },
    { code: 'FR', name: 'ฝรั่งเศส', flag: '🇫🇷', currency: 'EUR', tz: 'Europe/Paris' },
    { code: 'TH', name: 'เที่ยวในไทย', flag: '🇹🇭', currency: 'THB', tz: 'Asia/Bangkok' },
]

export const CATEGORIES = [
    { id: 'food', emoji: '🍜', label: 'อาหาร' },
    { id: 'transport', emoji: '🚕', label: 'เดินทาง' },
    { id: 'stay', emoji: '🏨', label: 'ที่พัก' },
    { id: 'ticket', emoji: '🎟️', label: 'ตั๋ว' },
    { id: 'shopping', emoji: '🛍️', label: 'ช้อปปิ้ง' },
    { id: 'cafe', emoji: '☕', label: 'คาเฟ่' },
    { id: 'other', emoji: '✨', label: 'อื่นๆ' },
]

export const AVATARS = ['😎', '🐻', '🐱', '🦊', '🐼', '🐸', '🐯', '🐨', '🦄', '🐙', '🌝', '🍉', '🐧', '🦖', '🍑', '🌵']
export const CARD_NETWORKS = ['Visa', 'Mastercard', 'JCB', 'UnionPay', 'อื่นๆ']

export const FEE_POLICIES = {
    shared: { label: 'หารค่าธรรมเนียมด้วยกัน', short: 'แชร์', text: 'ค่าธรรมเนียมบัตรรวมในยอด ทุกคนหารเท่ากัน ไม่มีใครเสียเปรียบ' },
    payer: { label: 'คนจ่ายรับค่าธรรมเนียมเอง', short: 'คนจ่ายรับเอง', text: 'กลุ่มหารเฉพาะยอดตามเรทอ้างอิง ค่าธรรมเนียมเป็นของคนรูดบัตร' },
}