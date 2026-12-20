const KEY = 'nk-after'
export function nextOnboardingStep(user) {
    if (!user) return '/'
    if (!user.consentAt) return '/consent'
    if (!user.nickname) return '/profile'
    return null
}
export const rememberAfter = (p) => p !== '/' && sessionStorage.setItem(KEY, p)
export const peekAfter = () => sessionStorage.getItem(KEY) || '/trips'
export const clearAfter = () => sessionStorage.removeItem(KEY)