import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import { useApp } from '../../contexts/AppContext'
import { signIn } from 'next-auth/react'
import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    Sun,
    Moon,
} from 'lucide-react'
import ForgotPassword from "./ForgotPassword";
import useDarkMode from '../../hooks/useDarkMode'

const BACKGROUND_IMAGES = [
    "/images/cmc_data.png",
    "/images/LoginVer3.png",
    "/images/backgroundVer5.png",
]

export default function LoginForm() {
    const [showPassword, setShowPassword] = useState(false)
    const [showForgotPassword, setShowForgotPassword] = useState(false)
    const backgroundImages = BACKGROUND_IMAGES
    const [backgroundIndex, setBackgroundIndex] = useState(() => {
        if (typeof window === 'undefined') return 0
        const raw = localStorage.getItem('loginBackgroundIndex')
        if (raw == null) return 0
        const parsed = Number(raw)
        if (!Number.isFinite(parsed)) return 0
        if (parsed < 0 || parsed >= BACKGROUND_IMAGES.length) return 0
        return parsed
    })

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    })
    const [rememberMe, setRememberMe] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [isSsoLoading, setIsSsoLoading] = useState(false)

    const { login } = useAuth()
    const { actions } = useApp()
    const router = useRouter()

    const isSystemDarkMode = useDarkMode()

    const currentBackground = backgroundImages[backgroundIndex]
    const isBackgroundVer5 = typeof currentBackground === 'string' && currentBackground.includes('backgroundVer5')
    const isBackgroundCmcData = typeof currentBackground === 'string' && currentBackground.includes('cmc_data')

    const cycleLoginMode = () => {
        if (isSystemDarkMode) {
            actions.setTheme('light')
            setBackgroundIndex(0)
            return
        }

        if (backgroundIndex === 0) {
            setBackgroundIndex(1)
            return
        }

        actions.setTheme('dark')
    }

    useEffect(() => {
        if (typeof window === 'undefined') return

        if (isSystemDarkMode) {
            if (backgroundIndex !== 2) {
                setBackgroundIndex(2)
            }
            return
        }

        if (backgroundIndex === 2) {
            setBackgroundIndex(0)
        }
    }, [isSystemDarkMode, backgroundIndex])

    useEffect(() => {
        if (!router.isReady) return
        if (router.query?.error) {
            const err = String(router.query.error)
            if (err === 'OAuthCallback') {
                setError('Đăng nhập Microsoft không thành công. Vui lòng đảm bảo bạn đang sử dụng email thuộc tổ chức CMC University (@cmc.edu.vn).')
            } else if (err === 'OAuthSignin' || err === 'OAuthCreateAccount') {
                setError('Lỗi kết nối tới dịch vụ xác thực Microsoft.')
            } else {
                setError(`Đăng nhập SSO thất bại: ${err}`)
            }
        }
    }, [router.isReady, router.query?.error])

    useEffect(() => {
        if (typeof window === 'undefined') return
        localStorage.setItem('loginBackgroundIndex', String(backgroundIndex))
    }, [backgroundIndex])

    const resolvePostLoginRedirect = () => {
        const returnUrlFromQuery = typeof router.query?.returnUrl === 'string' ? router.query.returnUrl : null
        const stored = typeof window !== 'undefined' ? localStorage.getItem('postLoginRedirect') : null
        const target = returnUrlFromQuery || stored || '/dashboard'
        return target
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!formData.email || !formData.password) {
            setError('Vui lòng nhập đầy đủ thông tin')
            return
        }

        setIsLoading(true)

        try {
            const result = await login(formData.email, formData.password)

            if (result.success) {
                if (rememberMe) {
                    localStorage.setItem('rememberLogin', 'true')
                }
                localStorage.setItem('loginProvider', 'credentials')

                return
            } else {
                setError(result.message || 'Đăng nhập thất bại')
            }
        } catch (err) {
            setError('Có lỗi xảy ra, vui lòng thử lại')
        } finally {
            setIsLoading(false)
        }
    }

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })
        if (error) setError('')
    }

    const handleAzureSignIn = () => {
        setError('')
        setIsSsoLoading(true)
        signIn('azure-ad', { callbackUrl: resolvePostLoginRedirect() })
    }

    return (
        <div className="min-h-screen relative overflow-hidden">
            <div
                className="absolute inset-0 bg-cover bg-center transition-[background-image] duration-700 cursor-pointer"
                style={{ backgroundImage: `url('${currentBackground}')` }}
                onClick={() => {
                    cycleLoginMode()
                }}
            >
                <div className="absolute inset-0 bg-white/10" />
            </div>

            <div className="relative z-10 min-h-screen flex items-center justify-center lg:justify-end p-6 lg:pr-16 xl:pr-24">
                <div className={`relative w-full max-w-lg lg:max-w-[520px] p-8 sm:p-10 space-y-6 shadow-2xl border ${
                    isBackgroundVer5
                        ? 'rounded-[28px] backdrop-blur-2xl bg-sky-50/30 border-white/40 ring-1 ring-white/25 shadow-[0_24px_70px_rgba(2,132,199,0.18)]'
                        : isBackgroundCmcData
                            ? 'rounded-[24px] backdrop-blur-2xl bg-white/35 ring-1 ring-white/25 shadow-[0_24px_70px_rgba(16,185,129,0.14)]'
                            : 'rounded-lg backdrop-blur-xl bg-white/95 border-gray-200/50'
                }`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {isBackgroundCmcData ? (
                                <img
                                    src="/images/Logo_DH_White.png"
                                    alt="CMC Logo"
                                    className="h-10 w-auto drop-shadow"
                                />
                            ) : (
                                <img
                                    src="/images/LogoDhCMC.png"
                                    alt="CMC Logo"
                                    className="h-10 w-auto"
                                />
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation()
                                cycleLoginMode()
                            }}
                            className={`h-10 w-10 flex items-center justify-center transition-all backdrop-blur shadow-lg focus:outline-none focus:ring-2 ${
                                isBackgroundVer5
                                    ? 'rounded-2xl bg-white/45 hover:bg-white/60 border border-white/40 focus:ring-sky-500/30'
                                    : isBackgroundCmcData
                                        ? 'rounded-2xl bg-white/55 hover:bg-white/70 border border-emerald-200/70 focus:ring-teal-500/30'
                                        : 'rounded-xl bg-white/90 hover:bg-white border border-gray-200 focus:ring-blue-500/25'
                            }`}
                            aria-label="Bật/tắt chế độ tối"
                            title="Chuyển giao diện"
                        >
                            {isSystemDarkMode ? (
                                <Moon className="w-5 h-5 text-sky-700" />
                            ) : (
                                <Sun className={`w-5 h-5 ${isBackgroundCmcData ? 'text-teal-700' : 'text-blue-600'}`} />
                            )}
                        </button>
                    </div>

                    <p className={`text-sm text-center ${
                        isBackgroundCmcData
                            ? 'text-white'
                            : isBackgroundVer5
                                ? 'text-blue-900'
                                : 'text-blue'
                    }`}>
                        DEM - Hệ thống quản lý minh chứng
                    </p>

                    {showForgotPassword ? (
                        <ForgotPassword
                            embedded
                            isBackgroundVer5={isBackgroundVer5}
                            isBackgroundCmcData={isBackgroundCmcData}
                            onBackToLogin={() => setShowForgotPassword(false)}
                        />
                    ) : (
                        <>
                            <h1 className={`text-2xl font-bold text-center ${
                                isBackgroundVer5
                                    ? 'text-blue-900'
                                    : isBackgroundCmcData
                                        ? 'text-slate-900'
                                        : 'text-gray-800'
                            }`}>
                                Đăng nhập
                            </h1>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                {error && (
                                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                                        {error}
                                    </div>
                                )}

                                <div>
                                    <label className={`block text-sm font-medium mb-2 ${
                                        isBackgroundVer5
                                            ? 'text-blue-900'
                                            : isBackgroundCmcData
                                                ? 'text-slate-800'
                                                : 'text-gray-700'
                                    }`}>
                                        EMAIL / TÊN ĐĂNG NHẬP
                                    </label>
                                    <div className="relative">
                                        <Mail className={`pointer-events-none absolute left-3 top-1/2 z-10 transform -translate-y-1/2 w-5 h-5 ${
                                            isBackgroundVer5
                                                ? 'text-blue-800'
                                                : isBackgroundCmcData
                                                    ? 'text-slate-700'
                                                    : 'text-gray-400'
                                        }`} />
                                        <input
                                            type="text"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            placeholder="Nhập email hoặc tên đăng nhập"
                                            autoComplete="username"
                                            className={`relative z-0 w-full pl-10 pr-4 py-3 text-base border ${
                                                isBackgroundVer5
                                                    ? 'text-blue-900 placeholder-blue-700'
                                                    : 'text-gray-800 placeholder-gray-500'
                                            } focus:outline-none focus:ring-2 ${
                                                isBackgroundVer5
                                                    ? 'rounded-2xl bg-white/35 border-white/40 backdrop-blur-md focus:border-blue-500 focus:ring-blue-500/25'
                                                    : isBackgroundCmcData
                                                        ? 'rounded-2xl bg-white/55 border-emerald-200/70 backdrop-blur-md focus:border-teal-500 focus:ring-teal-500/25'
                                                        : 'rounded-xl bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500/20'
                                            }`}
                                            required
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className={`text-sm font-medium ${
                                            isBackgroundVer5
                                                ? 'text-blue-900'
                                                : isBackgroundCmcData
                                                    ? 'text-slate-800'
                                                    : 'text-gray-700'
                                        }`}>
                                            MẬT KHẨU
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setShowForgotPassword(true)}
                                            className={`${
                                                isBackgroundVer5
                                                    ? 'text-blue-800 hover:text-blue-900'
                                                    : isBackgroundCmcData
                                                        ? 'text-teal-700 hover:text-teal-800'
                                                        : 'text-blue-500'
                                            } text-sm hover:underline focus:outline-none`}
                                        >
                                            Quên mật khẩu?
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <Lock className={`pointer-events-none absolute left-3 top-1/2 z-10 transform -translate-y-1/2 w-5 h-5 ${
                                            isBackgroundVer5
                                                ? 'text-blue-800'
                                                : isBackgroundCmcData
                                                    ? 'text-slate-700'
                                                    : 'text-gray-400'
                                        }`} />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            placeholder="Nhập mật khẩu"
                                            autoComplete="current-password"
                                            className={`relative z-0 w-full pl-10 pr-12 py-3 text-base border ${
                                                isBackgroundVer5
                                                    ? 'text-blue-900 placeholder-blue-700'
                                                    : 'text-gray-800 placeholder-gray-500'
                                            } focus:outline-none focus:ring-2 ${
                                                isBackgroundVer5
                                                    ? 'rounded-2xl bg-white/35 border-white/40 backdrop-blur-md focus:border-blue-500 focus:ring-blue-500/25'
                                                    : isBackgroundCmcData
                                                        ? 'rounded-2xl bg-white/55 border-emerald-200/70 backdrop-blur-md focus:border-teal-500 focus:ring-teal-500/25'
                                                        : 'rounded-xl bg-white border-gray-300 focus:border-blue-500 focus:ring-blue-500/20'
                                            }`}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className={`absolute right-3 top-1/2 z-10 transform -translate-y-1/2 ${
                                                isBackgroundVer5
                                                    ? 'text-blue-800 hover:text-blue-900'
                                                    : isBackgroundCmcData
                                                        ? 'text-slate-700 hover:text-slate-900'
                                                    : 'text-gray-400 hover:text-gray-600'
                                            } focus:outline-none`}
                                        >
                                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center">
                                    <input
                                        type="checkbox"
                                        id="remember"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                        className={`w-4 h-4 border-gray-300 rounded ${
                                            isBackgroundCmcData
                                                ? 'text-teal-600 focus:ring-teal-500'
                                                : 'text-blue-600 focus:ring-blue-500'
                                        }`}
                                    />
                                    <label htmlFor="remember" className={`ml-2 text-sm ${
                                        isBackgroundVer5
                                            ? 'text-blue-900'
                                            : isBackgroundCmcData
                                                ? 'text-slate-800'
                                                : 'text-gray-600'
                                    }`}>
                                        Ghi nhớ đăng nhập
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isLoading || isSsoLoading}
                                    className={`w-full py-3 px-4 text-base font-medium transition-all duration-200 text-white shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                                        isBackgroundVer5
                                            ? 'rounded-2xl focus:ring-blue-500'
                                            : isBackgroundCmcData
                                                ? 'rounded-2xl focus:ring-teal-500'
                                                : 'rounded-xl focus:ring-blue-500'
                                    } ${
                                        isLoading || isSsoLoading
                                            ? 'bg-gray-400 cursor-not-allowed'
                                            : isBackgroundVer5
                                                ? 'bg-blue-500 hover:bg-blue-600 shadow-[0_14px_34px_rgba(2,132,199,0.35)]'
                                                : isBackgroundCmcData
                                                    ? 'bg-teal-500 hover:bg-teal-600 shadow-[0_14px_34px_rgba(20,184,166,0.35)]'
                                                    : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                                >
                                    {isLoading ? (
                                        <div className="flex items-center justify-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                            <span>Đang đăng nhập...</span>
                                        </div>
                                    ) : (
                                        'Đăng nhập'
                                    )}
                                </button>

                                <div className="text-center">
                                    <span className={`text-sm ${
                                        isBackgroundVer5
                                            ? 'text-blue-800'
                                            : isBackgroundCmcData
                                                ? 'text-slate-700'
                                                : 'text-gray-500'
                                    }`}> - HOẶC - </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleAzureSignIn}
                                    disabled={isSsoLoading}
                                    className={`w-full py-3 px-4 text-base font-medium border transition-all ${
                                        isBackgroundVer5 || isBackgroundCmcData ? 'rounded-2xl' : 'rounded-xl'
                                    } ${
                                        isSsoLoading
                                            ? 'bg-gray-100 cursor-not-allowed border-gray-300'
                                            : isBackgroundVer5
                                                ? 'bg-white/40 border-white/40 text-blue-900 hover:bg-white/55 backdrop-blur'
                                                : isBackgroundCmcData
                                                    ? 'bg-white/40 border-emerald-200/60 text-slate-800 hover:bg-white/55 backdrop-blur'
                                                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                                    } flex items-center justify-center space-x-2`}
                                >
                                    {isSsoLoading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                            <span>Đang kết nối...</span>
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                                                <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                                                <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                                                <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                                            </svg>
                                            <span>Đăng nhập với Microsoft</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        </>
                    )}

                    <div className="mt-8 text-center">
                        <p className={`text-xs ${
                            isBackgroundVer5
                                ? 'text-blue-800'
                                : isBackgroundCmcData
                                    ? 'text-slate-700'
                                    : 'text-gray-500'
                        }`}>
                            2025 CMC University. Made by Digital University PMU.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}