import { useState, useEffect } from 'react'
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react' // Đã bỏ Moon, Sun
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import useDarkMode from '../../hooks/useDarkMode'

const BACKGROUND_IMAGES = [
    "/images/cmc_data.png",
    "/images/LoginVer3.png",
    "/images/backgroundVer5.png",
]

export default function ForgotPassword({
    onBackToLogin,
    embedded,
    isBackgroundVer5,
    isBackgroundCmcData,
    /* Đã bỏ isDarkMode: parentDarkMode, onToggleTheme */
}) {
    const isSystemDarkMode = useDarkMode()
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [emailSent, setEmailSent] = useState(false)
    const [error, setError] = useState('')
    // Đã bỏ isDarkMode state

    const [standaloneBackgroundIndex, setStandaloneBackgroundIndex] = useState(() => {
        if (typeof window === 'undefined') return 0
        const raw = localStorage.getItem('loginBackgroundIndex')
        if (raw == null) return 0
        const parsed = Number(raw)
        if (!Number.isFinite(parsed)) return 0
        if (parsed < 0 || parsed >= BACKGROUND_IMAGES.length) return 0
        return parsed
    })

    useEffect(() => {
        if (embedded) return
        if (typeof window === 'undefined') return

        if (isSystemDarkMode) {
            if (standaloneBackgroundIndex !== 2) {
                setStandaloneBackgroundIndex(2)
            }
            return
        }

        if (standaloneBackgroundIndex === 2) {
            setStandaloneBackgroundIndex(0)
        }
    }, [embedded, isSystemDarkMode, standaloneBackgroundIndex])

    const currentBackground = embedded ? null : BACKGROUND_IMAGES[standaloneBackgroundIndex]
    const derivedIsBackgroundVer5 = embedded
        ? Boolean(isBackgroundVer5)
        : (typeof currentBackground === 'string' && currentBackground.includes('backgroundVer5'))
    const derivedIsBackgroundCmcData = embedded
        ? Boolean(isBackgroundCmcData)
        : (typeof currentBackground === 'string' && currentBackground.includes('cmc_data'))

    // Logo Component
    const LogoHeader = () => (
        <div className="flex flex-col items-center">
            {derivedIsBackgroundCmcData ? (
                <img
                    src="/images/Logo_DH_White.png"
                    alt="CMC Logo"
                    className="w-56 mb-4"
                />
            ) : (
                <img
                    src="/images/LogoDhCMC.png"
                    alt="CMC Logo"
                    className="w-56 mb-4"
                />
            )}
            <p className={`text-sm ${derivedIsBackgroundCmcData ? 'text-white' : (derivedIsBackgroundVer5 ? 'text-blue-900' : 'text-gray-500')}`}>
                Hệ thống quản lý minh chứng
            </p>
        </div>
    )

    const PageLayout = ({ children }) => (
        embedded ? (
            <>{children}</>
        ) : (
            <div className="min-h-screen relative overflow-hidden">
                <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url('${currentBackground || '/images/LoginVer3.png'}')` }}
                >
                    <div className="absolute inset-0 bg-white/10" />
                </div>

                {/* Form Container */}
                <div className="relative z-10 min-h-screen flex items-center justify-center lg:justify-end p-6 lg:pr-16 xl:pr-24">
                    <div className={`w-full max-w-lg lg:max-w-[520px] p-8 sm:p-10 space-y-6 shadow-2xl border ${
                        derivedIsBackgroundVer5
                            ? 'rounded-[28px] backdrop-blur-2xl bg-sky-50/30 border-white/40 ring-1 ring-white/25 shadow-[0_24px_70px_rgba(2,132,199,0.18)]'
                            : derivedIsBackgroundCmcData
                                ? 'rounded-[24px] ring-1 ring-white/25 shadow-none bg-transparent'
                                : 'rounded-lg backdrop-blur-xl bg-white/95 border-gray-200/50'
                    }`}>
                        {children}
                    </div>
                </div>
            </div>
        )
    )

    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        return emailRegex.test(email)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!email) {
            setError('Vui lòng nhập địa chỉ email')
            return
        }

        if (!validateEmail(email)) {
            setError('Địa chỉ email không hợp lệ')
            return
        }

        try {
            setLoading(true)
            await apiMethods.auth.forgotPassword(email)
            setEmailSent(true)
            toast.success('Email khôi phục mật khẩu đã được gửi')
        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Lỗi gửi email khôi phục'
            setError(errorMessage)
            toast.error(errorMessage)
        } finally {
            setLoading(false)
        }
    }

    const handleResendEmail = async () => {
        try {
            setLoading(true)
            await apiMethods.auth.forgotPassword(email)
            toast.success('Email đã được gửi lại')
        } catch (error) {
            toast.error('Lỗi gửi email')
        } finally {
            setLoading(false)
        }
    }

    if (emailSent) {
        return (
            <PageLayout>
                {!embedded && <LogoHeader />}

                <div className="text-center">
                    <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mt-6">
                        <CheckCircle className="h-8 w-8 text-green-600" />
                    </div>
                    <h2 className={`mt-6 text-2xl font-bold ${derivedIsBackgroundCmcData ? 'text-white' : (derivedIsBackgroundVer5 ? 'text-blue-900' : 'text-gray-900')}`}>
                        Email đã được gửi
                    </h2>
                    <p className={`mt-2 text-sm ${derivedIsBackgroundCmcData ? 'text-white/85' : (derivedIsBackgroundVer5 ? 'text-blue-800' : 'text-gray-600')}`}>
                        Chúng tôi đã gửi hướng dẫn đến:
                        <span className={`font-medium ${derivedIsBackgroundCmcData ? 'text-white' : derivedIsBackgroundVer5 ? 'text-blue-900' : 'text-blue-500'}`}> {email}</span>
                    </p>
                </div>

                <div className="space-y-4 pt-4">
                    <div className="text-center">
                        <p className={`text-sm mb-4 ${derivedIsBackgroundCmcData ? 'text-white/85' : derivedIsBackgroundVer5 ? 'text-blue-800' : 'text-gray-600'}`}>
                            Vui lòng kiểm tra hộp thư và làm theo hướng dẫn.
                        </p>
                        <p className={`text-xs ${derivedIsBackgroundCmcData ? 'text-white/70' : derivedIsBackgroundVer5 ? 'text-blue-700/80' : 'text-gray-500'}`}>
                            (Kiểm tra cả thư mục spam/rác)
                        </p>
                    </div>

                    <div className="flex flex-col space-y-3">
                        <button
                            onClick={handleResendEmail}
                            disabled={loading}
                            className={`w-full flex justify-center py-2 px-4 border rounded-xl shadow-sm text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 ${
                                derivedIsBackgroundVer5
                                    ? 'border-white/40 text-blue-900 bg-white/45 hover:bg-white/60 backdrop-blur focus:ring-blue-500'
                                    : derivedIsBackgroundCmcData
                                        ? 'border-white/45 text-white bg-white/5 hover:bg-white/10 backdrop-blur focus:ring-white/30 focus:ring-offset-transparent shadow-none'
                                        : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50 focus:ring-blue-500'
                            }`}
                        >
                            {loading ? 'Đang gửi...' : 'Gửi lại email'}
                        </button>

                        <button
                            onClick={onBackToLogin}
                            className={`w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                                derivedIsBackgroundVer5
                                    ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                                    : derivedIsBackgroundCmcData
                                        ? 'bg-white/5 border border-white/45 hover:bg-white/10 backdrop-blur focus:ring-white/30 focus:ring-offset-transparent shadow-none'
                                        : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                            }`}
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Quay lại đăng nhập
                        </button>
                    </div>
                </div>
            </PageLayout>
        )
    }

    return (
        <PageLayout>
            {!embedded && <LogoHeader />}

            <div className="text-center">
                <h2 className={`text-2xl font-bold ${
                    embedded
                        ? (isBackgroundCmcData ? 'text-white' : (isBackgroundVer5 ? 'text-blue-900' : 'text-gray-900'))
                        : (derivedIsBackgroundVer5 ? 'text-blue-900' : (derivedIsBackgroundCmcData ? 'text-slate-900' : 'text-gray-900'))
                }`}>
                    Quên mật khẩu?
                </h2>
                <p className={`mt-2 text-sm ${
                    embedded
                        ? (isBackgroundCmcData ? 'text-white/85' : (isBackgroundVer5 ? 'text-blue-800' : 'text-gray-600'))
                        : (derivedIsBackgroundVer5 ? 'text-blue-800' : (derivedIsBackgroundCmcData ? 'text-slate-700' : 'text-gray-600'))
                }`}>
                    Nhập email để nhận hướng dẫn khôi phục
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className={`block text-sm font-medium mb-2 ${
                        embedded
                            ? (isBackgroundCmcData ? 'text-white' : (isBackgroundVer5 ? 'text-blue-900' : 'text-gray-700'))
                            : (derivedIsBackgroundVer5 ? 'text-blue-900' : (derivedIsBackgroundCmcData ? 'text-slate-800' : 'text-gray-700'))
                    }`}>
                        Địa chỉ email
                    </label>
                    <div className="relative">
                        <Mail
                            strokeWidth={embedded && isBackgroundCmcData ? 2.5 : 2}
                            className={`pointer-events-none absolute left-3 top-1/2 z-10 transform -translate-y-1/2 w-5 h-5 ${
                                embedded
                                    ? (isBackgroundCmcData ? 'text-white' : (isBackgroundVer5 ? 'text-blue-800' : 'text-gray-400'))
                                    : (derivedIsBackgroundVer5 ? 'text-blue-800' : (derivedIsBackgroundCmcData ? 'text-slate-700' : 'text-gray-400'))
                            }`}
                        />
                        <input
                            type="email"
                            autoFocus
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value)
                                setError('')
                            }}
                            placeholder="Nhập địa chỉ email"
                            className={`w-full pl-10 pr-4 py-3 border focus:outline-none focus:ring-2 transition-colors ${
                                embedded && isBackgroundVer5
                                    ? 'rounded-2xl bg-white/35 border-white/40 backdrop-blur-md text-slate-900 placeholder-blue-700 focus:border-blue-500 focus:ring-blue-500/25'
                                    : embedded && isBackgroundCmcData
                                        ? 'rounded-2xl bg-white/10 border-white/30 backdrop-blur-md text-white placeholder-white/70 focus:border-white/60 focus:ring-white/25'
                                        : !embedded && derivedIsBackgroundVer5
                                            ? 'rounded-2xl bg-white/35 border-white/40 backdrop-blur-md text-slate-900 placeholder-blue-700 focus:border-blue-500 focus:ring-blue-500/25'
                                            : !embedded && derivedIsBackgroundCmcData
                                                ? 'rounded-2xl bg-white/10 border-white/30 backdrop-blur-md text-white placeholder-white/70 focus:border-white/60 focus:ring-white/25'
                                                : 'rounded-lg bg-white border-gray-300 text-gray-800 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500'
                            } ${error ? 'border-red-500' : ''}`}
                            required
                        />
                    </div>
                    {error && (
                        <p className="text-red-500 text-sm mt-2">{error}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className={`w-full flex justify-center py-3 px-4 border border-transparent shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all ${
                        embedded && isBackgroundVer5
                            ? 'rounded-2xl bg-blue-600 hover:bg-blue-700 focus:ring-blue-500 shadow-[0_14px_34px_rgba(37,99,235,0.35)]'
                            : embedded && isBackgroundCmcData
                                ? 'rounded-2xl bg-white/5 border border-white/45 hover:bg-white/10 backdrop-blur focus:ring-white/30 focus:ring-offset-transparent shadow-none'
                                : !embedded && derivedIsBackgroundVer5
                                    ? 'rounded-2xl bg-blue-600 hover:bg-blue-700 focus:ring-blue-500 shadow-[0_14px_34px_rgba(37,99,235,0.35)]'
                                    : !embedded && derivedIsBackgroundCmcData
                                        ? 'rounded-2xl bg-white/5 border border-white/45 hover:bg-white/10 backdrop-blur focus:ring-white/30 focus:ring-offset-transparent shadow-none'
                                        : 'rounded-lg bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                    }`}
                >
                    {loading ? (
                        <div className="flex items-center">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                            Đang gửi...
                        </div>
                    ) : (
                        'Gửi email khôi phục'
                    )}
                </button>

                <div className="text-center">
                    <button
                        type="button"
                        onClick={onBackToLogin}
                        className={`inline-flex items-center text-sm font-medium ${
                            embedded && isBackgroundVer5
                                ? 'text-blue-800 hover:text-blue-900'
                                : embedded && isBackgroundCmcData
                                    ? 'text-white/90 hover:text-white'
                                    : !embedded && derivedIsBackgroundVer5
                                        ? 'text-blue-800 hover:text-blue-900'
                                        : !embedded && derivedIsBackgroundCmcData
                                            ? 'text-teal-700 hover:text-teal-800'
                                            : 'text-blue-600 hover:text-blue-500'
                        }`}
                    >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        Quay lại đăng nhập
                    </button>
                </div>
            </form>
        </PageLayout>
    )
}