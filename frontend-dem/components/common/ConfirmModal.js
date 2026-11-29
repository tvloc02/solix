import React, { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Trash2, HelpCircle, CheckCircle2, X } from 'lucide-react'

let localConfirmHandler = null

/**
 * Hiển thị popup xác nhận hiện đại, thẩm mỹ, có thể dùng ở bất kỳ đâu.
 * @param {string | { title?: string, message: string, confirmText?: string, cancelText?: string, type?: 'danger'|'warning'|'info' }} options 
 * @returns {Promise<boolean>}
 */
export const confirmModal = (options) => {
    let config = {}
    if (typeof options === 'string') {
        const text = options.toLowerCase()
        const isDelete = text.includes('xóa') || text.includes('delete') || text.includes('gỡ')
        const isWarning = text.includes('khóa') || text.includes('từ chối') || text.includes('hủy') || text.includes('cảnh báo')
        config = {
            message: options,
            title: isDelete ? 'Xác nhận xóa' : isWarning ? 'Xác nhận thay đổi' : 'Xác nhận hành động',
            type: isDelete ? 'danger' : isWarning ? 'warning' : 'info',
            confirmText: isDelete ? 'Xóa' : 'Xác nhận',
            cancelText: 'Hủy'
        }
    } else if (typeof options === 'object' && options !== null) {
        config = { ...options }
        if (!config.type) {
            const text = `${config.title || ''} ${config.message || ''}`.toLowerCase()
            config.type = (text.includes('xóa') || text.includes('delete') || text.includes('gỡ')) ? 'danger' : 'info'
        }
        if (!config.confirmText) {
            config.confirmText = config.type === 'danger' ? 'Xóa' : 'Xác nhận'
        }
        if (!config.cancelText) {
            config.cancelText = 'Hủy'
        }
        if (!config.title) {
            config.title = config.type === 'danger' ? 'Xác nhận xóa' : 'Xác nhận hành động'
        }
    }

    return new Promise((resolve) => {
        const openModal = (handler) => {
            handler({ ...config, resolve })
        }

        const activeHandler = localConfirmHandler || (typeof window !== 'undefined' ? window.__globalConfirmHandler : null)
        if (activeHandler) {
            openModal(activeHandler)
            return
        }

        if (typeof window !== 'undefined') {
            // Thử chờ container mount nếu gọi sớm
            let attempts = 0
            const checkTimer = setInterval(() => {
                attempts++
                const h = localConfirmHandler || window.__globalConfirmHandler
                if (h) {
                    clearInterval(checkTimer)
                    openModal(h)
                } else if (attempts > 15) {
                    clearInterval(checkTimer)
                    // Bắn custom event cho container bắt
                    window.dispatchEvent(new CustomEvent('__app_confirm_request', { detail: { ...config, resolve } }))
                }
            }, 30)
        } else {
            resolve(false)
        }
    })
}

export function ConfirmModalContainer() {
    const [dialogState, setDialogState] = useState(null)
    const [mounted, setMounted] = useState(false)
    const confirmBtnRef = useRef(null)

    useEffect(() => {
        setMounted(true)
        const handler = (state) => {
            setDialogState(state)
        }
        localConfirmHandler = handler
        if (typeof window !== 'undefined') {
            window.__globalConfirmHandler = handler
            window.confirmModal = confirmModal
        }

        const handleCustomEvent = (e) => {
            if (e?.detail) {
                setDialogState(e.detail)
            }
        }
        window.addEventListener('__app_confirm_request', handleCustomEvent)

        return () => {
            localConfirmHandler = null
            if (typeof window !== 'undefined') {
                if (window.__globalConfirmHandler === handler) {
                    window.__globalConfirmHandler = null
                }
                window.removeEventListener('__app_confirm_request', handleCustomEvent)
            }
        }
    }, [])

    useEffect(() => {
        if (!dialogState) return

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                handleClose(false)
            } else if (e.key === 'Enter') {
                e.preventDefault()
                handleClose(true)
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        const timer = setTimeout(() => {
            confirmBtnRef.current?.focus()
        }, 50)

        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            clearTimeout(timer)
        }
    }, [dialogState])

    const handleClose = (result) => {
        if (dialogState?.resolve) {
            dialogState.resolve(result)
        }
        setDialogState(null)
    }

    if (!mounted || !dialogState) return null

    const {
        title = 'Xác nhận',
        message = 'Bạn có chắc chắn muốn thực hiện hành động này?',
        confirmText = 'Xác nhận',
        cancelText = 'Hủy',
        type = 'danger'
    } = dialogState

    const renderIcon = () => {
        if (type === 'danger') {
            return (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 shadow-sm border border-red-200/50 dark:border-red-500/20">
                    <Trash2 className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
            )
        }
        if (type === 'warning') {
            return (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-sm border border-amber-200/50 dark:border-amber-500/20">
                    <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
            )
        }
        return (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-sm border border-blue-200/50 dark:border-blue-500/20">
                <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
        )
    }

    const getConfirmButtonClasses = () => {
        if (type === 'danger') {
            return 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-red-500/20 shadow-lg'
        }
        if (type === 'warning') {
            return 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white shadow-amber-500/20 shadow-lg'
        }
        return 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-blue-500/20 shadow-lg'
    }

    return createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
                onClick={() => handleClose(false)}
            />

            {/* Modal Dialog */}
            <div
                role="dialog"
                aria-modal="true"
                className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-gray-100 dark:border-white/10 z-10 animate-in fade-in zoom-in-95 duration-200"
            >
                {/* Close button */}
                <button
                    type="button"
                    onClick={() => handleClose(false)}
                    className="absolute top-4 right-4 p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="flex items-start gap-4">
                    {renderIcon()}
                    <div className="flex-1 pr-6">
                        <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-slate-100 leading-snug">
                            {title}
                        </h3>
                        <div className="mt-2 text-sm text-gray-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                            {message}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="mt-6 sm:mt-7 flex items-center justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={() => handleClose(false)}
                        className="px-5 py-2.5 rounded-xl font-semibold text-sm text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200/50 dark:border-white/5 transition-all"
                    >
                        {cancelText}
                    </button>
                    <button
                        ref={confirmBtnRef}
                        type="button"
                        onClick={() => handleClose(true)}
                        className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${getConfirmButtonClasses()}`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}

export default ConfirmModalContainer
