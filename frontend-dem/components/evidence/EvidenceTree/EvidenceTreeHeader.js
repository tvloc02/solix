import { useEffect, useRef, useState } from 'react'
import {
    FolderOpen, Download, Upload, FileDown, Shield, ChevronDown
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader, { PageHeaderButton } from '../../common/PageHeader'

export default function EvidenceTreeHeader({
                                               onBack,
                                               onDownloadTemplate,
                                               onImport,
                                               importMode = 'create',
                                               onImportModeChange,
                                               onExport,
                                               onAssignTDG,
                                               loading,
                                               selectedProgram,
                                               selectedAcademicYearId,
                                               selectedProgramSubCycleId,
                                               userRole,
                                               userRoles = [],
                                               canManageAll,
                                               hasWritePermission = false,
                                           }) {

    const importMenuRef = useRef(null)
    const fileInputRef = useRef(null)
    const importModeRef = useRef(importMode)
    const [importMenuOpen, setImportMenuOpen] = useState(false)

    useEffect(() => {
        importModeRef.current = importMode
    }, [importMode])

    useEffect(() => {
        if (!importMenuOpen) return
        if (typeof document === 'undefined') return

        const onOutsideClick = (e) => {
            if (!importMenuRef.current) return
            if (importMenuRef.current.contains(e.target)) return
            setImportMenuOpen(false)
        }

        document.addEventListener('mousedown', onOutsideClick)
        return () => document.removeEventListener('mousedown', onOutsideClick)
    }, [importMenuOpen])

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0]
        if (file) {
            if (!selectedProgram) {
                toast.error('Vui lòng chọn Chuyên đề trước')
                e.target.value = ''

                return
            }

            if (!selectedAcademicYearId) {
                toast.error('Vui lòng chọn Chu kỳ trước')
                e.target.value = ''
                return
            }

            if (!selectedProgramSubCycleId) {
                toast.error('Vui lòng chọn Giai đoạn trước')
                e.target.value = ''
                return
            }

            onImport(file, importModeRef.current)
        }
    }

    const openFilePickerForMode = (mode) => {
        if (!selectedProgram) {
            toast.error('Vui lòng chọn Chuyên đề trước')
            return
        }

        if (!selectedAcademicYearId) {
            toast.error('Vui lòng chọn Chu kỳ trước')
            return
        }

        if (!selectedProgramSubCycleId) {
            toast.error('Vui lòng chọn Giai đoạn trước')
            return
        }

        importModeRef.current = mode
        onImportModeChange?.(mode)
        setImportMenuOpen(false)

        if (fileInputRef.current) {
            fileInputRef.current.value = ''
            fileInputRef.current.click()
        }
    }

    const normalizedRoles = Array.isArray(userRoles) ? userRoles : []
    const isAdmin = (normalizedRoles.includes('admin')
        && !normalizedRoles.some(r => ['manager', 'reporter', 'evaluator'].includes(r)))
        || userRole === 'admin'
    const isReporter = normalizedRoles.includes('reporter') || userRole === 'reporter'

    // ⭐️ LOGIC HIỂN THỊ NÚT IMPORT
    // - Admin: KHÔNG hiển thị Import
    // - Manager: hiển thị (canManageAll && !isAdmin)
    // - Reporter: hiển thị khi có hasWritePermission
    const showImportButton = (!isAdmin && canManageAll) || (isReporter && hasWritePermission)

    const importDisabled = !selectedProgram || !selectedAcademicYearId || !selectedProgramSubCycleId

    return (
        <div className="space-y-4">
            {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
            <PageHeader
                title="Cây Minh Chứng"
                icon={FolderOpen}
                actions={
                    <>
                        {/* NÚT 1: Download Template - ẨN CHO ADMIN */}
                        {!isAdmin && (
                            <PageHeaderButton
                                variant="secondary"
                                icon={FileDown}
                                label="File mẫu"
                                onClick={onDownloadTemplate}
                            />
                        )}

                        {/* NÚT 2: Import - CHỈ HIỂN THỊ KHI CÓ QUYỀN */}
                        {showImportButton ? (
                            <div className="relative" ref={importMenuRef}>
                                <input
                                    ref={fileInputRef}
                                    id="file-upload"
                                    type="file"
                                    accept=".xlsx,.xls"
                                    onChange={handleFileSelect}
                                    disabled={importDisabled}
                                    className="hidden"
                                />

                                <PageHeaderButton
                                    variant="secondary"
                                    icon={Upload}
                                    label="Import"
                                    disabled={importDisabled}
                                    onClick={() => setImportMenuOpen((v) => !v)}
                                >
                                    <ChevronDown className="h-4 w-4 ml-1" />
                                </PageHeaderButton>

                                {importMenuOpen && !importDisabled && (
                                    <div className="absolute right-0 mt-2 w-44 rounded-xl overflow-hidden shadow-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/20 z-50">
                                        <button
                                            type="button"
                                            onClick={() => openFilePickerForMode('create')}
                                            className="w-full px-4 py-2.5 text-left text-sm text-gray-900 dark:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-800"
                                        >
                                            Thêm mới
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openFilePickerForMode('update')}
                                            className="w-full px-4 py-2.5 text-left text-sm text-gray-900 dark:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-800"
                                        >
                                            Cập nhật
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : null}

                        {/* NÚT 3: Export - HIỂN THỊ CHO CẢ ADMIN, MANAGER, REPORTER */}
                        <PageHeaderButton
                            variant="secondary"
                            icon={Download}
                            label="Export"
                            disabled={!selectedProgram || !selectedAcademicYearId || !selectedProgramSubCycleId}
                            onClick={onExport}
                        />

                        {/* NÚT 4: Phân quyền BC TĐG - CHỈ MANAGER (ẨN CHO ADMIN) */}
                        {canManageAll && !isAdmin && (
                            <PageHeaderButton
                                variant="primary"
                                icon={Shield}
                                label="BC TĐG"
                                disabled={!selectedProgram || !selectedAcademicYearId || !selectedProgramSubCycleId}
                                onClick={onAssignTDG}
                            />
                        )}
                    </>
                }
            />
        </div>
    )
}