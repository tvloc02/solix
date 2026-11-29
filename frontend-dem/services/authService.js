import { apiMethods } from './api'
import { getLocalStorage, setLocalStorage, removeLocalStorage } from '../utils/helpers'

class AuthService {
    constructor() {
        this.token = null
        this.user = null
        this.provider = null
        this.refreshTokenTimer = null
    }

    init() {
        const token = getLocalStorage('token')
        const user = getLocalStorage('user')
        const provider = getLocalStorage('loginProvider')

        if (token) {
            this.token = token
            this.user = user
            this.provider = provider || 'credentials'
            if (this.provider === 'credentials') {
                this.startRefreshTokenTimer()
            }
        }
    }

    async login(email, password, rememberMe = false) {
        try {
            const response = await apiMethods.login({ email, password })

            if (response.data.success) {
                const { token, user, refreshToken } = response.data.data

                this.token = token
                this.user = user
                this.provider = 'credentials'

                if (rememberMe) {
                    setLocalStorage('token', token)
                    setLocalStorage('user', user)
                    setLocalStorage('loginProvider', 'credentials')
                    if (refreshToken) {
                        setLocalStorage('refreshToken', refreshToken)
                    }
                } else {
                    sessionStorage.setItem('token', token)
                    sessionStorage.setItem('user', JSON.stringify(user))
                    sessionStorage.setItem('loginProvider', 'credentials')
                    if (refreshToken) {
                        sessionStorage.setItem('refreshToken', refreshToken)
                    }
                }

                this.startRefreshTokenTimer()

                return {
                    success: true,
                    user,
                    token
                }
            }

            return {
                success: false,
                message: response.data.message || 'Đăng nhập thất bại'
            }
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Lỗi kết nối'
            }
        }
    }

    async ssoLogin(token, user, provider = 'azure-ad', rememberMe = false) {
        try {
            this.token = token
            this.user = user
            this.provider = provider

            if (rememberMe) {
                setLocalStorage('token', token)
                setLocalStorage('user', user)
                setLocalStorage('loginProvider', provider)
            } else {
                sessionStorage.setItem('token', token)
                sessionStorage.setItem('user', JSON.stringify(user))
                sessionStorage.setItem('loginProvider', provider)
            }

            return {
                success: true,
                user,
                token
            }
        } catch (error) {
            return {
                success: false,
                message: 'Lỗi đăng nhập SSO'
            }
        }
    }

    async logout() {
        try {
            if (this.provider === 'credentials') {
                await apiMethods.logout()
            }
        } catch (error) {
            console.error('Logout API error:', error)
        } finally {
            this.clearAuth()
        }
    }

    clearAuth() {
        this.token = null
        this.user = null
        this.provider = null

        removeLocalStorage('token')
        removeLocalStorage('user')
        removeLocalStorage('refreshToken')
        removeLocalStorage('loginProvider')
        removeLocalStorage('ssoEmail')

        sessionStorage.removeItem('token')
        sessionStorage.removeItem('user')
        sessionStorage.removeItem('refreshToken')
        sessionStorage.removeItem('loginProvider')

        this.stopRefreshTokenTimer()
    }

    async refreshToken() {
        try {
            if (this.provider === 'sso') {
                return {
                    success: true,
                    message: 'SSO token refresh not needed'
                }
            }

            const refreshToken = getLocalStorage('refreshToken') ||
                sessionStorage.getItem('refreshToken')

            if (!refreshToken) {
                throw new Error('No refresh token available')
            }

            const response = await fetch('/api/authC/refresh', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ refreshToken })
            })

            const data = await response.json()

            if (data.success) {
                const { token, user } = data.data

                this.token = token
                this.user = user

                const isRemembered = getLocalStorage('token')
                if (isRemembered) {
                    setLocalStorage('token', token)
                    setLocalStorage('user', user)
                } else {
                    sessionStorage.setItem('token', token)
                    sessionStorage.setItem('user', JSON.stringify(user))
                }

                this.startRefreshTokenTimer()

                return {
                    success: true,
                    token,
                    user
                }
            }

            throw new Error(data.message || 'Refresh token failed')
        } catch (error) {
            this.clearAuth()
            return {
                success: false,
                message: error.message
            }
        }
    }

    startRefreshTokenTimer() {
        if (!this.token || this.provider === 'sso') return

        try {
            const tokenPayload = JSON.parse(atob(this.token.split('.')[1]))
            const expiryTime = tokenPayload.exp * 1000
            const currentTime = Date.now()
            const timeUntilRefresh = expiryTime - currentTime - (5 * 60 * 1000)

            if (timeUntilRefresh > 0) {
                this.refreshTokenTimer = setTimeout(async () => {
                    const result = await this.refreshToken()
                    if (!result.success) {
                        window.location.href = '/login'
                    }
                }, timeUntilRefresh)
            }
        } catch (error) {
            console.error('Error parsing token:', error)
        }
    }

    stopRefreshTokenTimer() {
        if (this.refreshTokenTimer) {
            clearTimeout(this.refreshTokenTimer)
            this.refreshTokenTimer = null
        }
    }

    getUser() {
        return this.user || getLocalStorage('user') ||
            JSON.parse(sessionStorage.getItem('user') || 'null')
    }

    getProvider() {
        return this.provider || getLocalStorage('loginProvider') || 'credentials'
    }

    hasRole(role) {
        const user = this.getUser()
        return user && Array.isArray(user.roles) && user.roles.includes(role)
    }

    hasAnyRole(roles) {
        const user = this.getUser()
        return user && Array.isArray(user.roles) && roles.some((r) => user.roles.includes(r))
    }

    hasPermission(permission) {
        const user = this.getUser()
        return user && user.permissions && user.permissions.includes(permission)
    }

    hasAllPermissions(permissions) {
        const user = this.getUser()
        if (!user || !user.permissions) return false

        return permissions.every(permission => user.permissions.includes(permission))
    }

    hasAnyPermission(permissions) {
        const user = this.getUser()
        if (!user || !user.permissions) return false

        return permissions.some(permission => user.permissions.includes(permission))
    }
}

const authService = new AuthService()

if (typeof window !== 'undefined') {
    authService.init()
}

export default authService