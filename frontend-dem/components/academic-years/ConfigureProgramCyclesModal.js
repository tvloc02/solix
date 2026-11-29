import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Plus, Trash2, X, RefreshCw, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { confirmModal } from '../common/ConfirmModal'

export default function ConfigureProgramCyclesModal({ open, year, onClose, canEdit }) {
    const [mounted, setMounted] = useState(false)

    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)

    const [globalPrograms, setGlobalPrograms] = useState([])
    const [cycles, setCycles] = useState([])
    const [selectedProgramIds, setSelectedProgramIds] = useState([])

    const [subCycles, setSubCycles] = useState([])
    const [subCyclesLoading, setSubCyclesLoading] = useState(false)
    const [subCycleSavingById, setSubCycleSavingById] = useState({})
    const [newSubCycle, setNewSubCycle] = useState({
        name: '',
        startDate: '',
        endDate: '',
        order: 1,
        status: 'active',
        isCurrent: false
    })

    useEffect(() => {
        setMounted(true)
    }, [])

    const academicYearHeaders = useMemo(() => {
        const yearId = year?._id || year?.id
        return yearId ? { 'x-academic-year': String(yearId) } : undefined
    }, [year])

    const attachedProgramIds = useMemo(() => {
        const ids = new Set()
        ;(Array.isArray(cycles) ? cycles : []).forEach((c) => {
            const programId = c?.programId?._id || c?.programId
            if (programId) ids.add(String(programId))
        })
        return ids
    }, [cycles])

    const availablePrograms = useMemo(() => {
        return (Array.isArray(globalPrograms) ? globalPrograms : []).filter((p) => {
            const id = p?._id || p?.id
            if (!id) return false
            return !attachedProgramIds.has(String(id))
        })
    }, [globalPrograms, attachedProgramIds])

    const fetchAll = async () => {
        if (!academicYearHeaders) return
        try {
            setLoading(true)
            const [programsRes, cyclesRes] = await Promise.all([
                apiMethods.programs.getGlobal(undefined, academicYearHeaders),
                apiMethods.programCycles.getAll(undefined, academicYearHeaders)
            ])

            const programsData = programsRes?.data?.data || []
            const cyclesData = cyclesRes?.data?.data || []

            setGlobalPrograms(Array.isArray(programsData) ? programsData : [])
            setCycles(Array.isArray(cyclesData) ? cyclesData : [])
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể tải cấu hình chuyên đề')
        } finally {
            setLoading(false)
        }
    }

    const fetchSubCycles = async () => {
        if (!academicYearHeaders) return
        try {
            setSubCyclesLoading(true)
            const res = await apiMethods.academicYearSubCycles.getAll(undefined, academicYearHeaders)
            const list = res?.data?.data || []
            setSubCycles(Array.isArray(list) ? list : [])
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể tải giai đoạn')
            setSubCycles([])
        } finally {
            setSubCyclesLoading(false)
        }
    }

    useEffect(() => {
        if (!open || !year) return
        fetchAll()
        fetchSubCycles()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, year?._id])

    const handleAttachPrograms = async () => {
        if (!canEdit) return
        if (!Array.isArray(selectedProgramIds) || selectedProgramIds.length === 0) {
            toast.error('Chọn ít nhất 1 Chuyên đề để gắn')
            return
        }
        if (!academicYearHeaders) return

        try {
            setSaving(true)
            await apiMethods.programCycles.createBulk({ programIds: selectedProgramIds, status: 'active' }, academicYearHeaders)
            toast.success('Đã gắn Chuyên đề vào Chu kỳ')
            setSelectedProgramIds([])
            await fetchAll()
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể gắn Chuyên đề')
        } finally {
            setSaving(false)
        }
    }

    const handleDetachCycle = async (cycleId) => {
        if (!canEdit) return
        if (!cycleId) return
        const confirmed = await confirmModal({
            title: 'Gỡ Chuyên đề khỏi Chu kỳ',
            message: 'Bạn có chắc chắn muốn gỡ Chuyên đề này khỏi Chu kỳ?',
            confirmText: 'Gỡ Chuyên đề',
            type: 'warning'
        })
        if (!confirmed) return
        if (!academicYearHeaders) return

        try {
            setSaving(true)
            await apiMethods.programCycles.delete(String(cycleId), academicYearHeaders)
            toast.success('Đã gỡ Chuyên đề khỏi Chu kỳ')

            await fetchAll()
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể gỡ Chuyên đề')
        } finally {
            setSaving(false)
        }
    }

    const handleCreateSubCycle = async () => {
        if (!canEdit) return
        if (!academicYearHeaders) return

        if (!String(newSubCycle.name || '').trim()) {
            toast.error('Nhập tên giai đoạn')
            return
        }

        try {
            setSaving(true)
            await apiMethods.academicYearSubCycles.create(
                {
                    name: String(newSubCycle.name || '').trim(),
                    startDate: newSubCycle.startDate || undefined,
                    endDate: newSubCycle.endDate || undefined,
                    order: newSubCycle.order || 1,
                    status: newSubCycle.status || 'active',
                    isCurrent: !!newSubCycle.isCurrent
                },
                academicYearHeaders
            )

            toast.success('Đã tạo giai đoạn')

            setNewSubCycle({
                name: '',
                startDate: '',
                endDate: '',
                order: 1,
                status: 'active',
                isCurrent: false
            })

            await fetchSubCycles()
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể tạo giai đoạn')
        } finally {
            setSaving(false)
        }
    }

    const handleDeleteSubCycle = async (subCycleId) => {
        if (!canEdit) return
        if (!subCycleId) return
        const confirmed = await confirmModal({
            title: 'Xác nhận xóa giai đoạn',
            message: 'Bạn có chắc chắn muốn xóa giai đoạn này? Hành động này không thể hoàn tác.',
            confirmText: 'Xóa giai đoạn',
            type: 'danger'
        })
        if (!confirmed) return
        if (!academicYearHeaders) return

        try {
            setSaving(true)
            await apiMethods.academicYearSubCycles.delete(String(subCycleId), academicYearHeaders)
            toast.success('Đã xóa giai đoạn')
            await fetchSubCycles()
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể xóa giai đoạn')
        } finally {
            setSaving(false)
        }
    }

    const handleUpdateSubCycleField = (subCycleId, field, value) => {
        const scId = String(subCycleId)
        setSubCycles((prev) => {
            const list = Array.isArray(prev) ? prev : []
            return list.map((it) => {
                const id = String(it?._id || it?.id || '')
                if (id !== scId) return it
                if (field === 'isCurrent') {
                    return { ...it, isCurrent: id === scId }
                }
                return { ...it, [field]: value }
            })
        })
    }

    const handleSaveSubCycle = async (subCycle) => {
        if (!canEdit) return
        if (!academicYearHeaders) return
        const scId = String(subCycle?._id || subCycle?.id || '')
        if (!scId) return

        const payload = {
            name: String(subCycle?.name || '').trim(),
            startDate: subCycle?.startDate || undefined,
            endDate: subCycle?.endDate || undefined,
            order: subCycle?.order || 1,
            status: subCycle?.status || 'active',
            isCurrent: !!subCycle?.isCurrent
        }

        try {
            setSubCycleSavingById((prev) => ({ ...prev, [scId]: true }))
            await apiMethods.academicYearSubCycles.update(scId, payload, academicYearHeaders)
            toast.success('Đã lưu giai đoạn')
            await fetchSubCycles()
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Không thể lưu giai đoạn')
        } finally {
            setSubCycleSavingById((prev) => ({ ...prev, [scId]: false }))
        }
    }

    if (!mounted || typeof document === 'undefined') return null
    if (!open || !year) return null

    return createPortal(
        <div className="fixed inset-0 bg-black bg-opacity-30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 my-auto border border-transparent dark:border-white/40">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-slate-800 dark:to-slate-900 p-6 shrink-0 border-b border-transparent dark:border-white/40">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <BookOpen className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">Cấu hình Chuyên đề trong Chu kỳ</h2>
                                <p className="text-blue-100 dark:text-slate-300 text-sm">{year?.name || ''}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={fetchAll}
                                disabled={loading}
                                className="w-10 h-10 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl hover:bg-opacity-30 dark:hover:bg-white/20 transition-all flex items-center justify-center text-white disabled:opacity-60"
                                title="Làm mới"
                            >
                                <RefreshCw size={20} />
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-10 h-10 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl hover:bg-opacity-30 dark:hover:bg-white/20 transition-all flex items-center justify-center text-white"
                            >
                                <X size={24} />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-slate-950 rounded-xl border border-gray-200 dark:border-white/40 overflow-hidden">
                            <div className="px-5 py-4 border-b border-gray-200 dark:border-white/40 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100">Giai đoạn</h3>
                                <span className="text-xs text-gray-500 dark:text-slate-400">{(Array.isArray(subCycles) ? subCycles.length : 0)} mục</span>
                            </div>

                            <div className="p-5 space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Tên giai đoạn</label>
                                        <input
                                            type="text"
                                            value={newSubCycle.name}
                                            onChange={(e) => setNewSubCycle((prev) => ({ ...prev, name: e.target.value }))}
                                            className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            placeholder="VD: Đợt 1"
                                            disabled={!canEdit || saving}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Ngày bắt đầu</label>
                                        <input
                                            type="date"
                                            value={newSubCycle.startDate}
                                            onChange={(e) => setNewSubCycle((prev) => ({ ...prev, startDate: e.target.value }))}
                                            className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                            disabled={!canEdit || saving}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Ngày kết thúc</label>
                                        <input
                                            type="date"
                                            value={newSubCycle.endDate}
                                            onChange={(e) => setNewSubCycle((prev) => ({ ...prev, endDate: e.target.value }))}
                                            className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                            disabled={!canEdit || saving}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Thứ tự</label>
                                        <input
                                            type="number"
                                            min={1}
                                            value={newSubCycle.order || 1}
                                            onChange={(e) => setNewSubCycle((prev) => ({ ...prev, order: Number(e.target.value || 1) }))}
                                            className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                            disabled={!canEdit || saving}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Trạng thái</label>
                                        <select
                                            value={newSubCycle.status || 'active'}
                                            onChange={(e) => setNewSubCycle((prev) => ({ ...prev, status: e.target.value }))}
                                            className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                            disabled={!canEdit || saving}
                                        >
                                            <option value="draft">Nháp</option>
                                            <option value="active">Hoạt động</option>
                                            <option value="inactive">Không hoạt động</option>
                                            <option value="archived">Lưu trữ</option>
                                        </select>
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="mb-3 flex items-center gap-2 rounded-xl border border-blue-200 dark:border-white/40 bg-blue-50 dark:bg-slate-900 px-4 py-3 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={!!newSubCycle.isCurrent}
                                                onChange={(e) => setNewSubCycle((prev) => ({ ...prev, isCurrent: e.target.checked }))}
                                                className="w-4 h-4 text-blue-600"
                                                disabled={!canEdit || saving}
                                            />
                                            <span className="text-sm font-medium text-blue-700 dark:text-slate-200">
                                                Chọn làm giai đoạn hiện tại của chu kỳ này
                                            </span>
                                        </label>
                                        <button
                                            type="button"
                                            disabled={!canEdit || saving}
                                            onClick={handleCreateSubCycle}
                                            className="w-full h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all font-semibold disabled:opacity-50"
                                        >
                                            <Plus size={18} /> Tạo giai đoạn
                                        </button>
                                    </div>
                                </div>

                                <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                                    {subCyclesLoading ? (
                                        <div className="text-sm text-gray-500 dark:text-slate-400 text-center py-6">Đang tải...</div>
                                    ) : (
                                        <div className="space-y-2">
                                            {(Array.isArray(subCycles) ? subCycles : []).map((sc) => {
                                                const scId = String(sc?._id || sc?.id || '')
                                                const isSavingRow = Boolean(subCycleSavingById?.[scId])
                                                return (
                                                    <div key={scId} className="p-3 rounded-xl border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 space-y-3">
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                            <div className="md:col-span-2">
                                                                <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Tên</label>
                                                                <input
                                                                    type="text"
                                                                    value={sc?.name || ''}
                                                                    onChange={(e) => handleUpdateSubCycleField(scId, 'name', e.target.value)}
                                                                    className="w-full px-3 py-2 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                                    disabled={!canEdit || saving || isSavingRow}
                                                                />
                                                            </div>

                                                            <div>
                                                                <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Ngày bắt đầu</label>
                                                                <input
                                                                    type="date"
                                                                    value={sc?.startDate ? String(sc.startDate).slice(0, 10) : ''}
                                                                    onChange={(e) => handleUpdateSubCycleField(scId, 'startDate', e.target.value)}
                                                                    className="w-full px-3 py-2 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                                    disabled={!canEdit || saving || isSavingRow}
                                                                />
                                                            </div>

                                                            <div>
                                                                <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Ngày kết thúc</label>
                                                                <input
                                                                    type="date"
                                                                    value={sc?.endDate ? String(sc.endDate).slice(0, 10) : ''}
                                                                    onChange={(e) => handleUpdateSubCycleField(scId, 'endDate', e.target.value)}
                                                                    className="w-full px-3 py-2 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                                    disabled={!canEdit || saving || isSavingRow}
                                                                />
                                                            </div>

                                                            <div>
                                                                <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Thứ tự</label>
                                                                <input
                                                                    type="number"
                                                                    min={1}
                                                                    value={sc?.order || 1}
                                                                    onChange={(e) => handleUpdateSubCycleField(scId, 'order', Number(e.target.value || 1))}
                                                                    className="w-full px-3 py-2 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                                    disabled={!canEdit || saving || isSavingRow}
                                                                />
                                                            </div>

                                                            <div>
                                                                <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Trạng thái</label>
                                                                <select
                                                                    value={sc?.status || 'active'}
                                                                    onChange={(e) => handleUpdateSubCycleField(scId, 'status', e.target.value)}
                                                                    className="w-full px-3 py-2 border-2 border-gray-200 dark:border-white/40 rounded-xl bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100"
                                                                    disabled={!canEdit || saving || isSavingRow}
                                                                >
                                                                    <option value="draft">Nháp</option>
                                                                    <option value="active">Hoạt động</option>
                                                                    <option value="inactive">Không hoạt động</option>
                                                                    <option value="archived">Lưu trữ</option>
                                                                </select>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center justify-between gap-3">
                                                            <label className="flex items-center gap-2 text-sm text-blue-700 dark:text-slate-200 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={!!sc?.isCurrent}
                                                                    onChange={(e) => handleUpdateSubCycleField(scId, 'isCurrent', e.target.checked)}
                                                                    className="w-4 h-4 text-blue-600"
                                                                    disabled={!canEdit || saving || isSavingRow}
                                                                />
                                                                <span>Giai đoạn hiện tại</span>
                                                            </label>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSaveSubCycle(sc)}
                                                                disabled={!canEdit || saving || isSavingRow}
                                                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all disabled:opacity-50"
                                                            >
                                                                <Save size={16} /> Lưu
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={!canEdit || saving}
                                                                onClick={() => handleDeleteSubCycle(scId)}
                                                                className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all disabled:opacity-50"
                                                            >
                                                                <Trash2 size={16} /> Xóa
                                                            </button>
                                                        </div>
                                                    </div>
                                                )
                                            })}

                                            {(!subCycles || subCycles.length === 0) && (
                                                <div className="text-sm text-gray-500 dark:text-slate-400 text-center py-6">Chưa có giai đoạn.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-slate-950 rounded-xl border border-gray-200 dark:border-white/40 overflow-hidden">
                            <div className="px-5 py-4 border-b border-gray-200 dark:border-white/40 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100">Gắn Chuyên đề</h3>
                                <span className="text-xs text-gray-500 dark:text-slate-400">Tự động gắn toàn bộ giai đoạn</span>
                            </div>

                            <div className="p-5 space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-1">Chọn Chuyên đề (có thể chọn nhiều)</label>
                                    <select
                                        multiple
                                        value={selectedProgramIds}
                                        onChange={(e) => {
                                            const values = Array.from(e.target.selectedOptions).map((opt) => String(opt.value))
                                            setSelectedProgramIds(values)
                                        }}
                                        className="w-full min-h-[240px] px-4 py-3 border-2 border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                        disabled={!canEdit || saving}
                                    >
                                        {availablePrograms.map((p) => {
                                            const id = String(p?._id || p?.id || '')
                                            const label = `${p?.code || ''} - ${p?.name || ''}`.trim()
                                            return (
                                                <option key={id} value={id}>{label}</option>
                                            )
                                        })}
                                    </select>
                                    <div className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                                        Đã gắn: {(Array.isArray(cycles) ? cycles.length : 0)} Chuyên đề
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    disabled={!canEdit || saving || selectedProgramIds.length === 0}
                                    onClick={handleAttachPrograms}
                                    className="w-full h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all font-semibold disabled:opacity-50"
                                >
                                    <Plus size={18} /> Gắn Chuyên đề
                                </button>

                                <div className="border-t border-gray-200 dark:border-white/10 pt-4">
                                    <div className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-2">Chuyên đề đang được gắn</div>
                                    <div className="space-y-2">
                                        {(Array.isArray(cycles) ? cycles : []).map((cycle) => {
                                            const cycleId = String(cycle?._id || '')
                                            const program = cycle?.programId
                                            const title = program ? `${program.code || ''} - ${program.name || ''}`.trim() : cycleId
                                            return (
                                                <div key={cycleId} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 dark:border-white/40 bg-white dark:bg-slate-950">
                                                    <div className="text-sm text-gray-900 dark:text-slate-100 truncate">{title}</div>
                                                    <button
                                                        type="button"
                                                        disabled={!canEdit || saving}
                                                        onClick={() => handleDetachCycle(cycleId)}
                                                        className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all flex items-center justify-center disabled:opacity-50"
                                                        title="Gỡ Chuyên đề khỏi Chu kỳ"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            )
                                        })}
                                        {!loading && (!cycles || cycles.length === 0) && (
                                            <div className="text-sm text-gray-500 dark:text-slate-400 text-center py-6">Chưa có Chuyên đề nào được gắn.</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end p-6 border-t-2 border-gray-100 dark:border-white/40 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-slate-900 dark:to-slate-900 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-white/40 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-xl transition-all font-medium"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}
