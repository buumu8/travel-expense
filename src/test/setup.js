import '@testing-library/jest-dom/vitest'

// Node 25+ has its own built-in localStorage, which is undefined unless Node is
// started with --localstorage-file. It hides jsdom's storage, so put in a simple
// in-memory version whenever storage is missing.
class MemoryStorage {
    #data = new Map()
    get length() { return this.#data.size }
    key(i) { return [...this.#data.keys()][i] ?? null }
    getItem(k) { return this.#data.has(k) ? this.#data.get(k) : null }
    setItem(k, v) { this.#data.set(String(k), String(v)) }
    removeItem(k) { this.#data.delete(k) }
    clear() { this.#data.clear() }
}

for (const name of ['localStorage', 'sessionStorage']) {
    let works = false
    try { works = typeof globalThis[name]?.getItem === 'function' } catch { /* getter threw */ }
    if (!works) {
        const storage = new MemoryStorage()
        Object.defineProperty(globalThis, name, { value: storage, configurable: true, writable: true })
        if (typeof window !== 'undefined' && window !== globalThis) {
            Object.defineProperty(window, name, { value: storage, configurable: true, writable: true })
        }
    }
}