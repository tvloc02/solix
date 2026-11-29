import React from 'react'

/**
 * Component Loading hiện đại chuẩn nhận diện CMC
 * Mô phỏng chính xác mẫu thiết kế với logo trung tâm, 
 * 2 vòng cung xoay mượt mà và hiệu ứng chữ + 3 dấu chấm động.
 */
export default function Loading({
    message = 'Đang tải dữ liệu',
    title = 'HỆ THỐNG',
    subtitle = 'QUẢN LÝ MINH CHỨNG',
    fullScreen = false,
    size = 'md',
    className = ''
}) {
    // Kích thước container theo size
    const sizeConfig = {
        sm: {
            box: 'w-24 h-24',
            logo: 'w-10 h-10',
            titleWrap: 'mt-3',
            topTitle: 'text-[9px] tracking-[0.25em]',
            subTitle: 'text-[11px] tracking-[0.18em]',
            message: 'text-xs',
            divider: 'w-32 my-2'
        },
        md: {
            box: 'w-36 h-36',
            logo: 'w-16 h-16',
            titleWrap: 'mt-4',
            topTitle: 'text-[11px] sm:text-xs tracking-[0.3em]',
            subTitle: 'text-xs sm:text-sm tracking-[0.22em]',
            message: 'text-sm sm:text-base',
            divider: 'w-48 my-3'
        },
        lg: {
            box: 'w-44 h-44',
            logo: 'w-20 h-20',
            titleWrap: 'mt-5',
            topTitle: 'text-xs tracking-[0.35em]',
            subTitle: 'text-sm sm:text-base tracking-[0.25em]',
            message: 'text-base sm:text-lg',
            divider: 'w-60 my-3.5'
        }
    }

    const currentSize = sizeConfig[size] || sizeConfig.md

    const content = (
        <div className={`flex flex-col items-center justify-center select-none ${className}`}>
            {/* Visual: Logo trung tâm & 2 vòng cung xoay đôi */}
            <div className={`relative ${currentSize.box} flex items-center justify-center`}>
                {/* Vùng hào quang phát sáng mềm mại phía sau */}
                <div className="absolute inset-0 bg-gradient-to-tr from-sky-400/20 via-indigo-400/15 to-transparent dark:from-sky-500/20 dark:via-indigo-500/15 blur-2xl rounded-full scale-110 pointer-events-none" />

                {/* Vòng cung xoay SVG */}
                <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 128 128"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        {/* Gradient vòng cung trong (xanh da trời sáng) */}
                        <linearGradient id="cmc-loading-inner" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity="1" />
                            <stop offset="70%" stopColor="#0284c7" stopOpacity="0.8" />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.15" />
                        </linearGradient>

                        {/* Gradient vòng cung ngoài (từ xanh da trời sang tím indigo) */}
                        <linearGradient id="cmc-loading-outer" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#0284c7" stopOpacity="1" />
                            <stop offset="40%" stopColor="#38bdf8" stopOpacity="1" />
                            <stop offset="85%" stopColor="#6366f1" stopOpacity="1" />
                            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
                        </linearGradient>
                    </defs>

                    {/* Vòng cung trong (xoay thuận chiều kim đồng hồ) */}
                    <circle
                        cx="64"
                        cy="64"
                        r="42"
                        stroke="url(#cmc-loading-inner)"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray="160 110"
                        className="animate-[spin_2.6s_linear_infinite] origin-center"
                    />

                    {/* Vòng cung ngoài (xoay nhẹ nhàng hơi lệch tốc độ) */}
                    <circle
                        cx="64"
                        cy="64"
                        r="55"
                        stroke="url(#cmc-loading-outer)"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray="210 140"
                        className="animate-[spin_3.6s_linear_infinite] origin-center"
                    />
                </svg>

                {/* Logo CMC ở tâm với hiệu ứng nhịp thở nhẹ */}
                <div className="relative z-10 flex items-center justify-center transition-transform">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/images/CMC_logo_ver01.png"
                        alt="CMC Logo"
                        className={`${currentSize.logo} object-contain drop-shadow-sm select-none animate-[pulse_3s_ease-in-out_infinite]`}
                    />
                </div>
            </div>

            {/* Tiêu đề 2 dòng: HỆ THỐNG / QUẢN LÝ MINH CHỨNG */}
            {(title || subtitle) && (
                <div className={`flex flex-col items-center text-center ${currentSize.titleWrap}`}>
                    {title && (
                        <p className={`${currentSize.topTitle} font-semibold text-slate-400 dark:text-slate-500 uppercase`}>
                            {title}
                        </p>
                    )}
                    {subtitle && (
                        <p className={`${currentSize.subTitle} font-bold text-slate-600 dark:text-slate-300 uppercase mt-0.5`}>
                            {subtitle}
                        </p>
                    )}
                </div>
            )}

            {/* Đường kẻ phân cách mờ dần 2 đầu */}
            {(title || subtitle) && message && (
                <div className={`${currentSize.divider} h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-700 to-transparent`} />
            )}

            {/* Dòng trạng thái đang tải với 3 dấu chấm nhảy động */}
            {message && (
                <div className={`${currentSize.message} font-medium text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1`}>
                    <span>{message}</span>
                    <span className="inline-flex items-center gap-1 ml-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce" />
                    </span>
                </div>
            )}
        </div>
    )

    if (fullScreen) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-b from-slate-50/70 via-sky-50/30 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
                {content}
            </div>
        )
    }

    return content
}

export function LoadingScreen({ message, subtitle, className = '' }) {
    return (
        <Loading
            fullScreen
            size="md"
            message={message}
            subtitle={subtitle}
            className={className}
        />
    )
}
