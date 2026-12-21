import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'

// Replace LINE with a stand-in so the tests don't touch the real SDK
vi.mock('../lib/liff', () => ({
    isMock: true,
    initLiff: vi.fn(),
    canAutoLogin: () => false,
    loginWithLine: vi.fn(),
    logoutLine: vi.fn(),
    inviteUrl: (c) => `https://example.test/?join=${c}`,
    shareInvite: vi.fn(),
    shareText: vi.fn(),
}))

import App from '../App'
import { useStore } from '../store/useStore'
import { __resetNavStack } from '../hooks/useGoBack'

const USER = {
    id: 'u1', lineUserId: 'U1', nickname: 'เบนซ์', emoji: '😎',
    email: 'benz@example.com', consentAt: '2025-01-01T00:00:00.000Z', analytics: false,
}

function setup(start = '/trips') {
    const router = createMemoryRouter([{ path: '*', element: <App /> }], { initialEntries: [start] })
    render(<RouterProvider router={router} />)
    return {
        user: userEvent.setup(),
        path: () => router.state.location.pathname,
        // Simulates the phone's back button / the browser's back button
        deviceBack: () => act(async () => { await router.navigate(-1) }),
    }
}

const backArrow = () => screen.getByRole('button', { name: 'ย้อนกลับ' })
const avatarLink = () => screen.getByRole('link', { name: 'บัญชีของฉัน' })

beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    __resetNavStack()
    useStore.setState({ user: USER, trips: {}, prefs: {} })
})

describe('Back navigation between /trips and /me', () => {
    it('the back arrow on /me returns to /trips', async () => {
        const { user, path } = setup('/trips')
        await user.click(avatarLink())
        await waitFor(() => expect(path()).toBe('/me'))

        await user.click(backArrow())
        await waitFor(() => expect(path()).toBe('/trips'))
    })

    it('the device back button does not return to /me after the back arrow', async () => {
        const { user, path, deviceBack } = setup('/trips')
        await user.click(avatarLink())
        await user.click(backArrow())
        await waitFor(() => expect(path()).toBe('/trips'))

        await deviceBack()
        expect(path()).not.toBe('/me') // the old bug ended up back on /me here
    })

    it('10 round trips do not leave extra history entries', async () => {
        const { user, path, deviceBack } = setup('/trips')
        for (let i = 0; i < 10; i++) {
            await user.click(avatarLink())
            await waitFor(() => expect(path()).toBe('/me'))
            await user.click(backArrow())
            await waitFor(() => expect(path()).toBe('/trips'))
        }
        for (let i = 0; i < 5; i++) {
            await deviceBack()
            expect(path()).toBe('/trips')
        }
    })

    it('opening /me directly (e.g. after a refresh), the back arrow goes to /trips', async () => {
        const { user, path, deviceBack } = setup('/me')
        await user.click(backArrow())
        await waitFor(() => expect(path()).toBe('/trips'))
        await deviceBack()
        expect(path()).toBe('/trips')
    })

    it('/me → edit profile → save → back arrow ends on /trips', async () => {
        const { user, path, deviceBack } = setup('/trips')
        await user.click(avatarLink())
        await user.click(screen.getByText('แก้ไขชื่อเล่น / อีโมจิ / อีเมล'))
        await waitFor(() => expect(path()).toBe('/profile'))

        await user.click(screen.getByRole('button', { name: 'บันทึก' }))
        await waitFor(() => expect(path()).toBe('/me'))

        await user.click(backArrow())
        await waitFor(() => expect(path()).toBe('/trips'))

        await deviceBack()
        expect(path()).toBe('/trips')
    })
})