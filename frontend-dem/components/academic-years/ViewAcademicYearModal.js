import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, X, Clock, CheckCircle2, BookOpen, Layers } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

const ViewAcademicYearModal = ({ open, year, onClose }) => {
    const [loadingSubCycles, setLoadingSubCycles] = useState(false)
    const [subCycles, setSubCycles] = useState([])
    const [loadingPrograms, setLoadingPrograms] = useState(false)
    const [programs, setPrograms] = useState([])

    const yearId = useMemo(() => year?._id || year?.id, [year])
    const academicYearHeaders = useMemo(
        () => (yearId ? { 'x-academic-year': String(yearId) } : undefined),
        [yearId]
    )

    useEffect(() => {
        if (!open || !yearId) return

        // 1. Tải danh sách chuyên đề
        const loadPrograms = async () => {
            if (Array.isArray(year.programs) && year.programs.length > 0) {
                setPrograms(year.programs)
            }
            if (academicYearHeaders) {
                try {
                    setLoadingPrograms(true)
                    const res = await apiMethods.programCycles.getAll(undefined, academicYearHeaders)
                    const cycles = res?.data?.data || []
                    const progs = cycles
                        .map((c) => {
                            const p = c?.programId
                            if (!p) return null
                            if (typeof p === 'object') {
                                return {
                                    _id: String(p._id || p.id || ''),
                                    code: p.code || '',
                                    name: p.name || ''
                                }
                            }
                            return { _id: String(p), code: '', name: '' }
                        })
                        .filter(Boolean)
                    if (progs.length > 0 || !year.programs?.length) {
                        setPrograms(progs)
                    }
                } catch (err) {
                    console.error('Không thể tải chuyên đề của chu kỳ:', err)
                } finally {
                    setLoadingPrograms(false)
                }
            }
        }

        // 2. Tải danh sách giai đoạn
        const loadSubCycles = async () => {
            if (Array.isArray(year.subCycles) && year.subCycles.length > 0) {
                setSubCycles(year.subCycles)
            }
            if (academicYearHeaders) {
                try {
                    setLoadingSubCycles(true)
                    const res = await apiMethods.academicYearSubCycles.getAll(
                        {
                            academicYearId: String(yearId),
                            academicYearCode: year?.code
                        },
                        academicYearHeaders
                    )
                    const items = res?.data?.data || []
                    if (items.length > 0 || !year.subCycles?.length) {
                        setSubCycles(Array.isArray(items) ? items : [])
                    }
                } catch (error) {
                    console.error('Không thể tải giai đoạn:', error)
                } finally {
                    setLoadingSubCycles(false)
                }
            }
        }

        loadPrograms()
        loadSubCycles()
    }, [open, yearId, academicYearHeaders, year?.code, year?.programs, year?.subCycles])

    if (!open || !year) return null

    const formatDate = (dateString) => {
        if (!dateString) return ''
        return new Date(dateString).toLocaleDateString('vi-VN')
    }

    const modal = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/30 p-4 backdrop-blur-sm">
            <div className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/40 bg-white shadow-2xl">
                <div className="shrink-0 border-b border-white/40 bg-gradient-to-r from-blue-500 to-blue-600 p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                                <Calendar className="h-7 w-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">Thông tin Chu kỳ Đánh giá</h2>
                                <p className="text-sm text-blue-100">Xem chi tiết cấu hình Chu kỳ Đánh giá</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white transition hover:bg-white/30"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-6">
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <label className="mb-4 flex items-center text-sm font-semibold text-slate-800">
                            <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-blue-500 text-xs text-white">1</div>
                            Thông tin chung
                        </label>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div className="rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
                                <p className="mb-1 text-xs font-semibold uppercase text-blue-500">Mã Chu kỳ Đánh giá</p>
                                <p className="text-lg font-bold text-slate-900">{year.code || '---'}</p>
                            </div>
                            <div className="rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
                                <p className="mb-1 text-xs font-semibold uppercase text-blue-500">Khoảng năm</p>
                                <p className="text-lg font-bold text-slate-900">{year.startYear} - {year.endYear}</p>
                            </div>
                            <div className="rounded-xl border border-blue-100 bg-white p-4 shadow-sm md:col-span-2">
                                <p className="mb-1 text-xs font-semibold uppercase text-blue-500">Tên hiển thị</p>
                                <p className="font-medium text-slate-900">{year.name}</p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <label className="mb-4 flex items-center text-sm font-semibold text-slate-800">
                            <Clock className="mr-2 h-5 w-5 text-emerald-500" />
                            Thời gian hiệu lực
                        </label>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                <p className="mb-1 text-xs font-semibold uppercase text-emerald-600">Ngày bắt đầu</p>
                                <p className="font-medium text-slate-900">{formatDate(year.startDate)}</p>
                            </div>
                            <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
                                <p className="mb-1 text-xs font-semibold uppercase text-emerald-600">Ngày kết thúc</p>
                                <p className="font-medium text-slate-900">{formatDate(year.endDate)}</p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <label className="mb-4 flex items-center text-sm font-semibold text-slate-800">
                            <CheckCircle2 className="mr-2 h-5 w-5 text-purple-500" />
                            Trạng thái hiện tại
                        </label>
                        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-purple-100 bg-white p-4 shadow-sm">
                            <div className={`inline-flex items-center rounded-lg border px-4 py-2 ${
                                year.status === 'active'
                                    ? 'border-green-200 bg-green-50 text-green-700'
                                    : year.status === 'draft'
                                        ? 'border-gray-200 bg-gray-50 text-gray-700'
                                        : 'border-blue-200 bg-blue-50 text-blue-700'
                            }`}>
                                <span className={`mr-2 h-2 w-2 rounded-full ${
                                    year.status === 'active'
                                        ? 'bg-green-500'
                                        : year.status === 'draft'
                                            ? 'bg-gray-500'
                                            : 'bg-blue-500'
                                }`}></span>
                                <span className="text-sm font-medium">
                                    {year.status === 'draft' && 'Nháp'}
                                    {year.status === 'active' && 'Đang hoạt động'}
                                    {year.status === 'completed' && 'Đã hoàn thành'}
                                    {year.status === 'archived' && 'Đã lưu trữ'}
                                </span>
                            </div>

                            {year.isCurrent && (
                                <div className="inline-flex items-center rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-2 text-white shadow-md">
                                    <CheckCircle2 size={16} className="mr-2" />
                                    <span className="text-sm font-bold">Chu kỳ Đánh giá hiện tại</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Phần 3: Chuyên đề áp dụng */}
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <label className="mb-4 flex items-center text-sm font-semibold text-slate-800">
                            <BookOpen className="mr-2 h-5 w-5 text-sky-500" />
                            Chuyên đề áp dụng
                            <span className="ml-2 text-xs font-normal text-slate-500">
                                ({programs.length} chuyên đề)
                            </span>
                        </label>
                        {loadingPrograms ? (
                            <div className="rounded-xl border border-sky-100 bg-white p-4 text-sm text-slate-500 shadow-sm">
                                Đang tải chuyên đề...
                            </div>
                        ) : programs.length === 0 ? (
                            <div className="rounded-xl border border-sky-100 bg-white p-4 text-sm text-slate-400 italic shadow-sm">
                                Chưa có chuyên đề nào được áp dụng cho chu kỳ này.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {programs.map((p) => (
                                    <div
                                        key={p._id || p.code || p.name}
                                        className="flex items-center gap-2.5 p-3 bg-white rounded-xl border border-sky-100 shadow-sm"
                                    >
                                        <span className="px-2 py-0.5 text-xs font-bold rounded bg-sky-100 text-sky-800">
                                            {p.code || '---'}
                                        </span>
                                        <span className="text-sm font-medium text-slate-800 truncate flex-1">
                                            {p.name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Phần 4: Giai đoạn */}
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <label className="mb-4 flex items-center text-sm font-semibold text-slate-800">
                            <Layers className="mr-2 h-5 w-5 text-indigo-500" />
                            Giai đoạn
                            <span className="ml-2 text-xs font-normal text-slate-500">
                                ({subCycles.length} giai đoạn)
                            </span>
                        </label>

                        {loadingSubCycles ? (
                            <div className="rounded-xl border border-indigo-100 bg-white p-4 text-sm text-slate-500 shadow-sm">
                                Đang tải...
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {(Array.isArray(subCycles) ? subCycles : []).map((sc) => {
                                    const scId = String(sc?._id || sc?.id || '')
                                    return (
                                        <div key={scId} className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
                                            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                                <div className="truncate text-sm font-semibold text-slate-900">{sc?.name || '---'}</div>
                                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                                    <span>Thứ tự: {sc?.order || 1}</span>
                                                    <span className="inline-flex items-center rounded-full border border-slate-200 px-2.5 py-1">
                                                        {sc?.status || 'active'}
                                                    </span>
                                                    {sc?.isCurrent && (
                                                        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                                                            Giai đoạn hiện tại
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}

                                {(!subCycles || subCycles.length === 0) && (
                                    <div className="rounded-xl border border-indigo-100 bg-white p-4 text-sm text-slate-500 shadow-sm">
                                        Chưa có giai đoạn.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex shrink-0 items-center justify-end border-t-2 border-slate-100 bg-gradient-to-r from-slate-50 to-slate-50 p-6">
                    <button
                        onClick={onClose}
                        className="rounded-xl border-2 border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    )

    if (typeof document === 'undefined') return null
    return createPortal(modal, document.body)
}

export default ViewAcademicYearModal
