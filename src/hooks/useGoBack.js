import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'

// In-app history stack: [{ key, path }], kept in sync with the browser history.
const stack = []

/** Mount once inside the router. Tracks PUSH / REPLACE / POP to mirror real history. */
export function NavTracker() {
    const loc = useLocation()
    const type = useNavigationType()

    useEffect(() => {
        const entry = { key: loc.key, path: loc.pathname }
        if (stack.at(-1)?.key === entry.key) return // StrictMode double-run guard

        if (type === 'PUSH') {
            stack.push(entry)
        } else if (type === 'REPLACE') {
            if (stack.length) stack[stack.length - 1] = entry
            else stack.push(entry)
        } else {
            // POP: browser/device back or forward, or first load
            const i = stack.findIndex((e) => e.key === entry.key)
            if (i >= 0) stack.length = i + 1
            else stack.splice(0, stack.length, entry) // unknown entry → start fresh
        }
    }, [loc.key, loc.pathname, type])

    return null
}

/**
 * "Up" navigation that can never loop:
 * - previous page is the parent (or inside it) → pop history
 * - otherwise → replace current page with the parent
 */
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