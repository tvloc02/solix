import {useEffect, useState} from 'react'
import {createPortal} from 'react-dom'

import {AlertCircle, Loader2, Send, Upload, X} from 'lucide-react'
import toast from 'react-hot-toast'
import {apiMethods} from '../../../services/api'

export default function EvidenceTreeTaskForm({
                                                 showAssignModal,
                                                 assignTarget,
                                                 assignReportType,
                                                 onClose,
                                                 onSubmit,
                                                 selectedEvidence,
                                                 onCloseFileManager,
                                                 onFileUpload
                                             }) {
    const [selectedUsers, setSelectedUsers] = useState([])
    const [availableUsers, setAvailableUsers] = useState([])
    const [isLoadingUsers, setIsLoadingUsers] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [uploadedFiles, setUploadedFiles] = useState([])
    const [existingFiles, setExistingFiles] = useState([])

    const [rejectionReason, setRejectionReason] = useState('')
    const [fileInput, setFileInput] = useState(null)
    const [taskDescription, setTaskDescription] = useState('')
    const [dueDate, setDueDate] = useState('')
    const [dueDateError, setDueDateError] = useState('')

    // Trạng thái cho popup xác nhận
    const [showConfirmModal, setShowConfirmModal] = useState(false)
    const [duplicateUsers, setDuplicateUsers] = useState([])
    const [pendingSubmitData, setPendingSubmitData] = useState(null)
    const [userSearch, setUserSearch] = useState('')

    const [mounted, setMounted] = useState(false)

    const reportTypeMap = {
        'tdg': 'overall_tdg',
        'standard': 'standard',
        'criteria': 'criteria'
    }

    const reportTypeLabelMap = {
        'tdg': 'TĐG',
        'overall_tdg': 'TĐG',
        'standard': 'Tiêu chuẩn',
        'criteria': 'Tiêu chí'
    }

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        if (showAssignModal && assignTarget) {
            const reportTypeLabel = reportTypeLabelMap[assignReportType] || assignReportType
            if (reportTypeLabel === 'TĐG') {
                setTaskDescription('Viết báo cáo TĐG')
            } else {
                setTaskDescription(`Viết báo cáo ${reportTypeLabel} cho ${assignTarget.code}: ${assignTarget.name}`)
            }
            setDueDate('')

            const fetchUsers = async () => {
                setIsLoadingUsers(true)
                try {
                    const response = await apiMethods.users.getAll({
                        role: 'reporter',
                        status: 'active',
                    })

                    let userList = response.data.data || []
                    if (userList && userList.users) {
                        userList = userList.users
                    }
                    if (Array.isArray(userList)) {
                        setAvailableUsers(userList)
                    } else {
                        setAvailableUsers([])
                    }
                } catch (error) {
                    toast.error('Lỗi khi tải danh sách Thành viên nhóm chuyên trách.')
                    console.error('Fetch reporters error:', error)
                    setAvailableUsers([])
                } finally {
                    setIsLoadingUsers(false)
                }
            }
            fetchUsers()
        }
    }, [showAssignModal, assignTarget, assignReportType])

    const handleToggleUser = (user) => {
        setSelectedUsers(prev => prev.some(u => u._id === user._id)
            ? prev.filter(u => u._id !== user._id)
            : [...prev, user]
        )
    }

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files || [])
        setUploadedFiles(prev => [...prev, ...files])
    }

    const handleRemoveFile = (index) => {
        setUploadedFiles(uploadedFiles.filter((_, i) => i !== index))
    }

    // ⭐️ Kiểm tra xem người dùng đã từng được giao nhiệm vụ này chưa
    const checkDuplicateAssignments = async (userIds) => {
        try {
            const standardId = assignTarget.standardId
            const criteriaId = assignTarget.criteriaId || null
            const reportType = reportTypeMap[assignReportType] || assignReportType

            // Tìm các task đã tồn tại với cùng standardId/criteriaId
            const response = await apiMethods.tasks.getAll({})

            const existingTasks = response.data.data || []
            const taskArray = Array.isArray(existingTasks) ? existingTasks : (existingTasks.tasks || [])

            return userIds.filter(userId => {
                return taskArray.some(task => {
                    const taskStandardMatch = task.standardId?._id?.toString() === standardId?.toString() ||
                        task.standardId?.toString() === standardId?.toString()
                    const taskCriteriaMatch = reportType === 'criteria'
                        ? (task.criteriaId?._id?.toString() === criteriaId?.toString() ||
                            task.criteriaId?.toString() === criteriaId?.toString())
                        : true

                    const taskReportTypeMatch = task.reportType === reportType

                    return taskArray.some(t => {
                        const assignedToIds = Array.isArray(t.assignedTo)
                            ? t.assignedTo.map(a => a._id || a)
                            : []
                        return assignedToIds.includes(userId)
                            && task.standardId?.toString() === standardId?.toString()
                            && taskReportTypeMatch
                            && (reportType !== 'criteria' || task.criteriaId?.toString() === criteriaId?.toString())
                    })
                })
            })
        } catch (error) {
            console.error('Error checking duplicates:', error)
            return []
        }
    }

    const handleAssignment = async () => {
        if (!taskDescription.trim()) {
            toast.error('Mô tả nhiệm vụ là bắt buộc.')
            return
        }
        if (selectedUsers.length === 0) {
            toast.error('Vui lòng chọn ít nhất một người được giao.')
            return
        }
        if (!dueDate) {
            setDueDateError('Hạn hoàn thành là bắt buộc.')
            toast.error('Vui lòng chọn hạn hoàn thành.')
            return
        } else if (dueDateError) {
            setDueDateError('')
        }

        if (!assignTarget.standardId) {
            toast.error('Tiêu chuẩn không xác định. Vui lòng thử lại.')
            return
        }
        if (!assignTarget.programSubCycleId) {
            toast.error('Giai đoạn không xác định. Vui lòng chọn giai đoạn và thử lại.')
            return
        }
        if (assignReportType === 'criteria' && !assignTarget.criteriaId) {
            toast.error('Tiêu chí là bắt buộc cho báo cáo tiêu chí.')
            return
        }

        // ⭐️ Kiểm tra xem có người dùng nào đã từng được giao trước đó
        const userIds = selectedUsers.map(u => u._id)
        const duplicates = await checkDuplicateAssignments(userIds)

        if (duplicates.length > 0) {
            // Lấy tên của các người bị trùng
            const duplicateNames = selectedUsers
                .filter(u => duplicates.includes(u._id))
                .map(u => u.fullName)
                .join(', ')

            setDuplicateUsers(duplicateNames)
            setPendingSubmitData({
                description: taskDescription.trim(),
                assignedTo: userIds,
                programSubCycleId: String(assignTarget.programSubCycleId),
                standardId: assignTarget.standardId,
                criteriaId: assignTarget.criteriaId || null,
                reportType: reportTypeMap[assignReportType] || assignReportType,
                dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
                rejectionReason: rejectionReason
            })
            setShowConfirmModal(true)
            return
        }

        await submitAssignment({
            description: taskDescription.trim(),
            assignedTo: userIds,
            programSubCycleId: String(assignTarget.programSubCycleId),
            standardId: assignTarget.standardId,
            criteriaId: assignTarget.criteriaId || null,
            reportType: reportTypeMap[assignReportType] || assignReportType,
            dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
            rejectionReason: rejectionReason
        })
    }

    const submitAssignment = async (submitData) => {
        setIsSubmitting(true)
        try {
            await onSubmit(submitData)
            toast.success(`Đã giao nhiệm vụ cho ${selectedUsers.length} người.`)
            handleCloseModal()
            setShowConfirmModal(false)
        } catch (error) {
            console.error('❌ Error creating task:', error)
            const errorMsg = error.message || 'Lỗi khi giao nhiệm vụ'
            toast.error(errorMsg)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleCloseModal = () => {
        setSelectedUsers([])
        setAvailableUsers([])
        setRejectionReason('')
        setTaskDescription('')
        setDueDate('')
        setDueDateError('')

        setPendingSubmitData(null)
        setDuplicateUsers([])
        onClose()
    }

    const loadExistingFiles = async (evidenceId) => {
        if (!evidenceId) return
        try {
            const response = await apiMethods.files.getByEvidence(evidenceId)
            const data = response.data?.data || response.data
            setExistingFiles(data?.files || data || [])
        } catch (error) {
            console.error('Load existing files error:', error)
            setExistingFiles([])
        }
    }

    useEffect(() => {
        if (selectedEvidence?.id) {
            loadExistingFiles(selectedEvidence.id)
        } else {
            setExistingFiles([])
        }
    }, [selectedEvidence])

    const handleUploadFiles = async () => {
        if (uploadedFiles.length === 0) {
            toast.error('Vui lòng chọn ít nhất một file')
            return
        }
        setIsSubmitting(true)
        try {
            await onFileUpload(uploadedFiles)
            toast.success('Upload file thành công!')
            setUploadedFiles([])
            if (selectedEvidence?.id) {
                await loadExistingFiles(selectedEvidence.id)
            }
        } catch (error) {
            toast.error(error.message || 'Lỗi khi upload file')
        } finally {
            setIsSubmitting(false)
        }
    }

    // ⭐️ POPUP XÁC NHẬN
    if (showConfirmModal && pendingSubmitData) {
        if (!mounted || typeof document === 'undefined') return null
        return createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-200 dark:border-slate-700 animate-in zoom-in-95 duration-200">
                    <div className="flex items-center justify-center mb-4">
                        <div className="w-12 h-12 bg-sky-100 dark:bg-sky-500/10 rounded-full flex items-center justify-center">
                            <AlertCircle className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                        </div>
                    </div>
                    <h3 className="text-lg font-bold text-center text-gray-900 dark:text-slate-100 mb-2">
                        Xác nhận giao nhiệm vụ
                    </h3>
                    <p className="text-center text-gray-600 dark:text-slate-300 mb-4 text-sm leading-relaxed">
                        Bạn đã từng giao nhiệm vụ viết báo cáo cho <span className="font-semibold text-sky-600 dark:text-sky-400">{duplicateUsers}</span>, bạn vẫn muốn tiếp tục giao nhiệm vụ này chứ?
                    </p>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setShowConfirmModal(false)}
                            className="flex-1 px-4 py-2.5 border-2 border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-all font-semibold cursor-pointer"
                        >
                            Hủy
                        </button>
                        <button
                            onClick={() => submitAssignment(pendingSubmitData)}
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 transition-all font-semibold cursor-pointer"
                        >
                            {isSubmitting ? 'Đang giao...' : 'Tiếp tục'}
                        </button>
                    </div>
                </div>
            </div>,
            document.body
        )
    }

    // FORM GIAO NHIỆM VỤ
    if (showAssignModal && assignTarget) {
        if (!mounted || typeof document === 'undefined') return null

        const reportTypeLabel = reportTypeLabelMap[assignReportType] || assignReportType

        return createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
                <div className="my-8 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-gray-200 dark:border-white/30 animate-in zoom-in-95 duration-200">
                    {/* Header với gradient màu xanh da trời */}
                    <div className="flex shrink-0 items-center justify-between border-b-2 border-slate-100 dark:border-white/20 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 p-6">
                        <div className="flex items-center space-x-4 min-w-0">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-inner">
                                <Send className="h-6 w-6 text-white" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-xl font-bold text-white truncate" title={`Giao nhiệm vụ: ${assignTarget.name}`}>
                                    Giao nhiệm vụ: {assignTarget.name}
                                </h2>
                                <p className="text-sm text-sky-100 mt-0.5 truncate">
                                    {reportTypeLabel === 'TĐG'
                                        ? 'Phân công Thành viên nhóm chuyên trách viết báo cáo TĐG'
                                        : `Phân công Thành viên nhóm chuyên trách viết báo cáo ${reportTypeLabel} cho ${assignTarget.code || ''}`}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleCloseModal}
                            disabled={isSubmitting}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30 disabled:opacity-50 cursor-pointer ml-3"
                            title="Đóng"
                        >
                            <X size={22} />
                        </button>
                    </div>

                    {/* Nội dung form cuộn */}
                    <div className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-6">
                        <div className="bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 rounded-xl p-4">
                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                {reportTypeLabel === 'TĐG' ? (
                                    <>Phân công Thành viên nhóm chuyên trách viết báo cáo TĐG:</>
                                ) : (
                                    <>
                                        Phân công Thành viên nhóm chuyên trách viết báo cáo <span className="font-semibold text-sky-600 dark:text-sky-400">{reportTypeLabel}</span> cho <span className="font-semibold">{assignTarget.code}</span>
                                    </>
                                )}
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">
                                Mô tả nhiệm vụ <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={taskDescription}
                                onChange={(e) => setTaskDescription(e.target.value)}
                                placeholder="Nhập mô tả chi tiết nhiệm vụ..."
                                rows={3}
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 resize-none transition-colors bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 text-sm ${
                                    !taskDescription.trim()
                                        ? 'border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-500/10'
                                        : 'border-gray-200 dark:border-slate-700'
                                }`}
                            />
                            {!taskDescription.trim() && (
                                <p className="mt-1 text-xs text-red-600 dark:text-red-400">Mô tả là bắt buộc.</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">
                                Hạn hoàn thành (ngày và giờ) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="datetime-local"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                min={new Date().toISOString().slice(0, 16)}
                                step="1"
                                className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 transition-colors bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 text-sm ${
                                    dueDateError ? 'border-red-300 dark:border-red-500/50 bg-red-50 dark:bg-red-500/10' : 'border-gray-200 dark:border-slate-700'
                                }`}
                            />
                            {dueDateError && (
                                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{dueDateError}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">
                                Chọn Thành viên nhóm chuyên trách cần giao nhiệm vụ <span className="text-red-500">*</span>
                            </label>
                            <div className="border-2 border-gray-200 dark:border-slate-700 rounded-xl p-4 space-y-2 max-h-64 overflow-y-auto bg-gray-50 dark:bg-slate-800/50">
                                <div className="mb-3">
                                    <input
                                        type="text"
                                        value={userSearch}
                                        onChange={(e) => setUserSearch(e.target.value)}
                                        placeholder="Tìm theo tên hoặc email..."
                                        className="w-full px-3.5 py-2 text-sm border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
                                    />
                                </div>

                                {isLoadingUsers ? (
                                    <div className="flex items-center justify-center py-4">
                                        <Loader2 className="h-5 w-5 mr-2 animate-spin text-sky-500" />
                                        <span className="text-sm text-gray-600 dark:text-slate-400">Đang tải danh sách...</span>
                                    </div>
                                ) : (availableUsers || []).filter(user => {
                                    const term = userSearch.trim().toLowerCase()
                                    if (!term) return true
                                    return (
                                        (user.fullName || '').toLowerCase().includes(term) ||
                                        (user.email || '').toLowerCase().includes(term)
                                    )
                                }).length === 0 ? (
                                    <div className="flex items-center justify-center py-4">
                                        <AlertCircle className="h-5 w-5 mr-2 text-amber-500" />
                                        <span className="text-sm text-gray-600 dark:text-slate-400">Không tìm thấy Thành viên nhóm chuyên trách phù hợp.</span>
                                    </div>
                                ) : (
                                    (availableUsers || []).filter(user => {
                                        const term = userSearch.trim().toLowerCase()
                                        if (!term) return true
                                        return (
                                            (user.fullName || '').toLowerCase().includes(term) ||
                                            (user.email || '').toLowerCase().includes(term)
                                        )
                                    }).map(user => {
                                        const isSelected = selectedUsers.some(u => u._id === user._id)
                                        return (
                                            <label
                                                key={user._id}
                                                className={`flex items-center justify-between p-2.5 rounded-lg transition-colors cursor-pointer border ${
                                                    isSelected
                                                        ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700'
                                                        : 'bg-white dark:bg-slate-800 border-transparent hover:bg-slate-100 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                <span className="text-sm font-medium dark:text-slate-100">{user.fullName} ({user.email})</span>
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => handleToggleUser(user)}
                                                    className="h-4 w-4 text-sky-600 border-gray-300 dark:border-slate-600 rounded focus:ring-sky-500 cursor-pointer"
                                                />
                                            </label>
                                        )
                                    })
                                )}
                            </div>
                            <p className="text-xs text-gray-600 dark:text-slate-400 mt-2">
                                Đã chọn: <span className="font-semibold text-sky-600 dark:text-sky-400">{selectedUsers.length}</span> người
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">
                                Ghi chú <span className="text-gray-400 dark:text-slate-500 text-xs">(Tùy chọn)</span>
                            </label>
                            <textarea
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                placeholder="Nhập ghi chú hoặc hướng dẫn cho người được giao..."
                                rows={3}
                                maxLength={2000}
                                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 resize-none transition-colors bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 text-sm"
                            />
                            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                                {rejectionReason.length}/2000 ký tự
                            </p>
                        </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex shrink-0 space-x-3 p-6 pt-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/50">
                        <button
                            type="button"
                            onClick={handleCloseModal}
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-3 border-2 border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-all font-semibold cursor-pointer"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            onClick={handleAssignment}
                            disabled={isSubmitting || selectedUsers.length === 0 || !taskDescription.trim()}
                            className="flex-1 px-4 py-3 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold inline-flex items-center justify-center cursor-pointer"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                    Đang giao...
                                </>
                            ) : (
                                <>
                                    <Send className="h-5 w-5 mr-2" />
                                    Giao nhiệm vụ
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>,
            document.body
        )
    }

    // ⭐️ FORM UPLOAD FILES (hiện nút upload thay vì xem/sửa)
    if (selectedEvidence) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 p-6 h-fit sticky top-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">Upload Minh Chứng</h3>
                    <button
                        onClick={onCloseFileManager}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                    >
                        <X className="w-5 h-5 text-gray-500 dark:text-slate-400" />
                    </button>
                </div>

                <div className="space-y-4">
                    <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl p-3">
                        <p className="text-xs text-gray-600 dark:text-slate-400 mb-1">Minh chứng:</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-slate-100">{selectedEvidence.name}</p>
                        <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">Mã: {selectedEvidence.code}</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-slate-200 mb-2">Chọn files</label>
                        <div
                            className="border-2 border-dashed border-blue-300 dark:border-blue-500/50 rounded-xl p-6 text-center hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-all cursor-pointer"
                            onClick={() => fileInput?.click()}
                        >
                            <input
                                ref={setFileInput}
                                type="file"
                                multiple
                                onChange={handleFileSelect}
                                className="hidden"
                            />
                            <Upload className="h-8 w-8 text-blue-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-600 dark:text-slate-300 mb-1">Kéo files hoặc</p>
                            <button
                                type="button"
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm"
                            >
                                chọn từ máy tính
                            </button>
                        </div>
                    </div>

                    {uploadedFiles.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-gray-700 dark:text-slate-200">Files được chọn ({uploadedFiles.length})</p>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {uploadedFiles.map((file, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center justify-between p-2 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <div className="text-sm text-gray-600 dark:text-slate-300 truncate flex-1">
                                            {file.name}
                                            <span className="text-xs text-gray-500 dark:text-slate-400 ml-2">
                                                ({(file.size / 1024).toFixed(2)} KB)
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => handleRemoveFile(idx)}
                                            className="p-1 hover:bg-red-200 dark:hover:bg-red-500/20 rounded transition-all"
                                        >
                                            <X className="w-4 h-4 text-red-500" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {existingFiles.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-gray-700 dark:text-slate-200">Files đã upload ({existingFiles.length})</p>
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                {existingFiles.map((file) => (
                                    <div
                                        key={file._id || file.id}
                                        className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                    >
                                        <div className="flex flex-col text-sm text-gray-700 dark:text-slate-300 truncate flex-1">
                                            <span className="truncate" title={file.originalName || file.name}>{file.originalName || file.name}</span>
                                            {file.uploadedAt && (
                                                <span className="text-xs text-gray-500 dark:text-slate-400">{new Date(file.uploadedAt).toLocaleString()}</span>
                                            )}
                                        </div>
                                        {file.size && (
                                            <span className="ml-3 text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">{(file.size / 1024).toFixed(1)} KB</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <button
                        onClick={handleUploadFiles}
                        disabled={uploadedFiles.length === 0 || isSubmitting}
                        className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium inline-flex items-center justify-center"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                Đang upload...
                            </>
                        ) : (
                            <>
                                <Upload className="h-5 w-5 mr-2" />
                                Upload ({uploadedFiles.length})
                            </>
                        )}
                    </button>
                </div>
            </div>
        )
    }

    return null
}