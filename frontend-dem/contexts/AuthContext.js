import React, { createContext, useContext, useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useSession, signOut } from 'next-auth/react'
import axios from 'axios'
import toast from 'react-hot-toast'
import api from "../services/api";
import { clearSelectedAcademicYear } from '../utils/academicYear'
import { clearAuthStorage } from '../utils/authUtils';

export const AuthContext = createContext()

if (typeof window !== 'undefined') {
    axios.defaults.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
}
axios.defaults.headers.common['Content-Type'] = 'application/json'

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [token, setToken] = useState(null)
    const [provider, setProvider] = useState(null)

    const router = useRouter()
    const { data: session, status: sessionStatus } = useSession()

    const redirectToLogin = (returnUrl) => {
        if (typeof window === 'undefined') return

        const safeReturnUrl = returnUrl || router?.asPath
        if (safeReturnUrl && !String(safeReturnUrl).startsWith('/login')) {
            localStorage.setItem('postLoginRedirect', safeReturnUrl)
        }

        if (router?.pathname !== '/login') {
            const encoded = safeReturnUrl ? encodeURIComponent(safeReturnUrl) : ''
            router.push(encoded ? `/login?returnUrl=${encoded}` : '/login')
        }
    }



    useEffect(() => {
        if (typeof window !== 'undefined') {
            const savedToken = localStorage.getItem('token')
            const savedProvider = localStorage.getItem('loginProvider')
            if (savedToken) {
                setToken(savedToken)
                setProvider(savedProvider || 'credentials')
                axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`
            }
        }
    }, [])

    useEffect(() => {
        if (token) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
        } else {
            delete axios.defaults.headers.common['Authorization']
        }
    }, [token])

    useEffect(() => {
        if (sessionStatus === 'loading') return

        if (sessionStatus === 'authenticated' && session?.user?.email) {
            handleSsoSession(session)
        } else if (sessionStatus === 'unauthenticated') {
            checkAuth()
        }
    }, [sessionStatus, session])

    const handleSsoSession = async (ssoSession) => {
        try {
            setIsLoading(true)
            const email = ssoSession.user?.email
            const fullName = ssoSession.user?.name
            const provider = ssoSession.provider || 'azure-ad'

            if (!email) return

            const response = await axios.post('/api/auth/sso-login', {
                email,
                fullName,
                provider,
            })

            const data = response.data

            if (data?.success) {
                const { token: newToken, user: userData } = data.data
                const roles = Array.isArray(userData.roles) && userData.roles.length
                    ? userData.roles
                    : ['reporter']
                const effectiveRole = roles[0]
                const normalizedUser = { ...userData, roles, role: effectiveRole }

                if (typeof window !== 'undefined') {
                    localStorage.setItem('token', newToken)
                    localStorage.setItem('user', JSON.stringify(normalizedUser))
                    localStorage.setItem('userRole', effectiveRole)
                    localStorage.setItem('loginProvider', 'sso')
                    localStorage.setItem('loginTime', Date.now().toString())
                }

                setToken(newToken)
                setProvider('sso')
                axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
                setUser(normalizedUser)

                refreshCurrentUser(newToken)

            } else {
                const message = data?.message || 'Đăng nhập SSO không thành công. Vui lòng liên hệ quản trị viên.'
                toast.error(message)

                try {
                    await signOut({ redirect: false })
                } catch (signOutError) {
                    console.error('Error during SSO signOut (non-success response):', signOutError)
                }

                clearAuthStorage()

                setToken(null)
                setUser(null)
                setProvider(null)
                delete axios.defaults.headers.common['Authorization']
                router.push('/login')
            }
        } catch (error) {
            console.error('SSO session error:', error)

            let errorMessage = 'Lỗi kết nối mạng khi đăng nhập SSO'

            if (error.response?.data?.message) {
                errorMessage = error.response.data.message
            } else if (error.response) {
                errorMessage = `Lỗi SSO ${error.response.status}`
            }

            if (error.response && (error.response.status === 401 || error.response.status === 403)) {
                try {
                    await signOut({ redirect: false })
                } catch (signOutError) {
                    console.error('Error during SSO signOut (401/403):', signOutError)
                }

                clearAuthStorage()
                setToken(null)
                setUser(null)
                setProvider(null)
                delete axios.defaults.headers.common['Authorization']
                router.push('/login')
            }

            toast.error(errorMessage)
        } finally {
            setIsLoading(false)
        }
    }

    const refreshCurrentUser = async (forcedToken) => {
        try {
            const savedToken = forcedToken || (typeof window !== 'undefined' ? localStorage.getItem('token') : null)
            if (!savedToken) return

            const response = await axios.get('/api/authC/me', { timeout: 5000 })
            if (!response?.data?.success) return

            const userData = response.data.data
            const roles = Array.isArray(userData.roles) && userData.roles.length
                ? userData.roles
                : ['reporter']
            const effectiveRole = roles[0]
            const normalizedUser = { ...userData, roles, role: effectiveRole }

            setUser(normalizedUser)
            if (typeof window !== 'undefined') {
                localStorage.setItem('user', JSON.stringify(normalizedUser))
                localStorage.setItem('userRole', effectiveRole)
            }
        } catch (e) {
        }
    }

    const checkAuth = async () => {
        if (typeof window === 'undefined') {
            setIsLoading(false)
            return
        }

        if (router.pathname === '/login' || router.pathname === '/register' || router.pathname === '/forgot-password' || router.pathname === '/reset-password') {
            setIsLoading(false)
            return
        }

        const sessionLogin = typeof window !== 'undefined'
            ? sessionStorage.getItem('sessionLogin')
            : null

        const savedToken = localStorage.getItem('token')
        const savedProvider = localStorage.getItem('loginProvider')
        const savedUser = localStorage.getItem('user')
        const savedLoginTime = localStorage.getItem('loginTime')

        if (!sessionLogin && savedToken) {
            sessionStorage.setItem('sessionLogin', '1')
        }

        if (!sessionLogin && !savedToken) {
            clearAuthStorage()
            setToken(null)
            setProvider(null)
            delete axios.defaults.headers.common['Authorization']
            redirectToLogin(router?.asPath)
            setIsLoading(false)
            return
        }

        if (savedLoginTime) {
            const loginTimeMs = parseInt(savedLoginTime, 10)
            const MAX_AGE_MS = 24 * 60 * 60 * 1000

            if (Number.isFinite(loginTimeMs) && Date.now() - loginTimeMs > MAX_AGE_MS) {
                clearAuthStorage()

                setToken(null)
                setProvider(null)
                delete axios.defaults.headers.common['Authorization']

                toast.error('Phiên đăng nhập đã quá 24 giờ, vui lòng đăng nhập lại.')

                router.push('/login')
                setIsLoading(false)
                return
            }
        }

        if (!savedToken) {
            setIsLoading(false)
            redirectToLogin(router?.asPath)
            return
        }

        try {
            setToken(savedToken)
            setProvider(savedProvider || 'credentials')
            axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`

            if (savedUser) {
                const userData = JSON.parse(savedUser)
                const roles = Array.isArray(userData.roles) && userData.roles.length
                    ? userData.roles
                    : ['reporter']
                const effectiveRole = roles[0]
                const normalizedUser = { ...userData, roles, role: effectiveRole }
                setUser(normalizedUser)
                refreshCurrentUser(savedToken)
                setIsLoading(false)
                return
            }

            let retries = 0
            const maxRetries = 2
            let lastError = null

            while (retries < maxRetries) {
                try {
                    const response = await axios.get('/api/authC/me', { timeout: 3000 })

                    if (response.data.success) {
                        const userData = response.data.data
                        const roles = Array.isArray(userData.roles) && userData.roles.length
                            ? userData.roles
                            : ['reporter']
                        const effectiveRole = roles[0]
                        const normalizedUser = { ...userData, roles, role: effectiveRole }

                        setUser(normalizedUser)
                        localStorage.setItem('user', JSON.stringify(normalizedUser))
                        localStorage.setItem('userRole', effectiveRole)
                        setIsLoading(false)
                        return
                    }
                    break
                } catch (err) {
                    lastError = err
                    retries++
                    if (retries < maxRetries) {
                        await new Promise(resolve => setTimeout(resolve, 500))
                    }
                }
            }

            clearAuthStorage()
            setToken(null)
            setProvider(null)
            delete axios.defaults.headers.common['Authorization']
        } catch (error) {
            console.error('Auth check failed:', error)
            clearAuthStorage()
            setToken(null)
            setProvider(null)
            delete axios.defaults.headers.common['Authorization']
        } finally {
            setIsLoading(false)
        }
    }

    const login = async (email, password) => {
        try {
            setIsLoading(true)

            console.log('Attempting login:', {
                url: `${axios.defaults.baseURL}/api/authC/login`,
                email,
                timestamp: new Date().toISOString()
            })

            const response = await axios.post('/api/authC/login', {
                email,
                password
            })

            console.log('Login response:', response.data)

            if (response.data.success) {
                const { token: newToken, user: userData } = response.data.data
                const roles = Array.isArray(userData.roles) && userData.roles.length
                    ? userData.roles
                    : ['reporter']
                const effectiveRole = roles[0]
                const normalizedUser = { ...userData, roles, role: effectiveRole }

                if (typeof window !== 'undefined') {
                    localStorage.setItem('token', newToken)
                    localStorage.setItem('user', JSON.stringify(normalizedUser))
                    localStorage.setItem('userRole', effectiveRole)
                    localStorage.setItem('loginProvider', 'credentials')
                    localStorage.setItem('loginTime', Date.now().toString())
                    sessionStorage.setItem('sessionLogin', '1')
                }
                setToken(newToken)
                setProvider('credentials')
                axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
                setUser(normalizedUser)
                refreshCurrentUser(newToken)

                toast.success('Đăng nhập thành công!')
                return { success: true }
            } else {
                toast.error(response.data.message || 'Đăng nhập thất bại')

                clearAuthStorage()
                setToken(null)
                setUser(null)
                setProvider(null)
                delete axios.defaults.headers.common['Authorization']

                return { success: false, message: response.data.message }
            }
        } catch (error) {
            console.error('Login error:', error)

            let errorMessage = 'Lỗi kết nối mạng'

            if (error.response) {
                errorMessage = error.response.data.message || `Lỗi ${error.response.status}`
                console.error('Response error:', {
                    status: error.response.status,
                    data: error.response.data
                })
            } else if (error.request) {
                errorMessage = 'Không thể kết nối đến máy chủ. Kiểm tra backend có đang chạy không?'
                console.error('Network error:', error.message)
            } else {
                errorMessage = error.message
                console.error('General error:', error.message)
            }

            toast.error(errorMessage)

            clearAuthStorage()
            setToken(null)
            setUser(null)
            setProvider(null)
            delete axios.defaults.headers.common['Authorization']

            return { success: false, message: errorMessage }
        } finally {
            setIsLoading(false)
        }
    }

    const logout = async () => {
        const isSsoLogout = provider === 'sso';

        if (isSsoLogout) {
            router.push('/logout');
        } else {
            // Standard logout for credentials-based users
            try {
                await axios.post('/api/authC/logout');
            } catch (error) {
                console.error('Logout API error:', error);
            } finally {
                clearAuthStorage();
                setToken(null);
                setUser(null);
                setProvider(null);
                delete axios.defaults.headers.common['Authorization'];
                setIsLoading(false);
                router.push('/login');
            }
        }
    };

    const value = {
        user,
        token,
        provider,
        isLoading,
        login,
        logout,
        checkAuth,
        setUser
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}