import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'

// In-app copy of the history stack: [{ key, path }]
let stack = []
export const __resetNavStack = () => { stack = [] } // for tests

export function NavTracker() {
    const loc = useLocation()
    const type = useNavigationType()

    useEffect(() => {
        const entry = { key: loc.key, path: loc.pathname }
        if (stack.at(-1)?.key === entry.key) return

        if (type === 'PUSH') stack.push(entry)
        else if (type === 'REPLACE') stack.length ? (stack[stack.length - 1] = entry) : stack.push(entry)
        else {
            const i = stack.findIndex((e) => e.key === entry.key)
            if (i >= 0) stack.length = i + 1
            else stack = [entry]
        }
        if (import.meta.env.DEV) console.debug('[nav]', type, stack.map((e) => e.path).join(' › '))
    }, [loc.key, loc.pathname, type])

    return null
}

/** Back arrow: go back in history if the previous page is the parent, otherwise replace. Never adds an entry. */
export function useGoBack() {
    const nav = useNavigate()
    return useCallback(
        (parent = '/trips') => {
            const prev = stack.at(-2)
            if (prev && (prev.path === parent || prev.path.startsWith(`${parent}/`))) nav(-1)
            else nav(parent, { replace: true })
        },
        [nav],
    )
}