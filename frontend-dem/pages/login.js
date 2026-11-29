import { useRouter } from 'next/router'
import { useSession } from 'next-auth/react'
import { useAuth } from '../contexts/AuthContext'
import LoginForm from '../components/auth/LoginForm'
import Loading from '../components/common/Loading'
import { useEffect, useRef } from 'react'

export default function LoginPage() {
    const { user, token, isLoading } = useAuth()
    const router = useRouter()
    const { data: session, status } = useSession({ required: false })

    const isAuthenticated = Boolean(user) || Boolean(token)
    const hasRedirectedRef = useRef(false)

    useEffect(() => {
        if (isLoading) return
        if (!router.isReady) return

        if (!isAuthenticated) return
        if (hasRedirectedRef.current) return

        const rawReturnUrlFromQuery = typeof router.query?.returnUrl === 'string' ? router.query.returnUrl : null
        const returnUrlFromQuery = rawReturnUrlFromQuery
            ? (() => { try { return decodeURIComponent(rawReturnUrlFromQuery) } catch { return rawReturnUrlFromQuery } })()
            : null

        const storedRaw = typeof window !== 'undefined' ? localStorage.getItem('postLoginRedirect') : null

        const stored = (typeof storedRaw === 'string' && storedRaw.startsWith('/login')) ? null : storedRaw

        if (typeof window !== 'undefined' && storedRaw && storedRaw.startsWith('/login')) {
            localStorage.removeItem('postLoginRedirect')
        }

        const rawTarget = returnUrlFromQuery || stored || '/dashboard'

        const sanitizedTarget = (typeof rawTarget === 'string' && rawTarget.startsWith('/') && !rawTarget.startsWith('/login'))
            ? rawTarget
            : '/dashboard'

        if (sanitizedTarget === router.asPath) {
            return
        }

        if (typeof window !== 'undefined') {
            localStorage.removeItem('postLoginRedirect')
        }

        hasRedirectedRef.current = true
        if (typeof window !== 'undefined') {
            window.location.replace(sanitizedTarget)
            return
        }

        router.replace(sanitizedTarget)
    }, [isLoading, isAuthenticated, router.isReady, router.query?.returnUrl, router.asPath])

    if (isLoading || isAuthenticated) {
        return <Loading fullScreen />
    }

    return <LoginForm />
}