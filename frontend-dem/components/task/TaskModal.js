import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

import { X, Save, CheckSquare, Search, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { setSelectedAcademicYear as setSelectedAcademicYearHeader } from '../../utils/academicYear'

export default function TaskModal({ task, onClose, onSuccess, criteriaId = null, standardId = null, programId = null }) {
    const [loading, setLoading] = useState(false)
    const [academicYears, setAcademicYears] = useState([])
    const [programs, setPrograms] = useState([])
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [standards, setStandards] = useState([])
    const [criteria, setCriteria] = useState([])
    const [users, setUsers] = useState([])
    const [displayUsers, setDisplayUsers] = useState([])
    const [allLoadedUsers, setAllLoadedUsers] = useState([])
    const [loadingUsers, setLoadingUsers] = useState(false)
    const [userSearch, setUserSearch] = useState('')
    const [assigneeListOpen, setAssigneeListOpen] = useState(false)
    const [mounted, setMounted] = useState(false)

    const getInitialReportType = () => {
        if (criteriaId) return 'criteria'
        if (standardId) return 'standard'
        return ''
    }

    const [formData, setFormData] = useState({
        description: '',
        academicYearId: '',
        programId: programId || '',
        programSubCycleId: '',
        standardId: standardId || '',
        criteriaId: criteriaId || '',
        assignedTo: [],
        dueDate: '',
        reportType: getInitialReportType()
    })
    const [errors, setErrors] = useState({})

    const isEditingTask = !!task
    const isPrefilled = !!programId || !!standardId || !!criteriaId
    const isReportTypeLocked = isEditingTask || !!standardId || !!criteriaId
    const isOverallTdg = formData.reportType === 'overall_tdg'
    const isProgramLocked = (!isOverallTdg && isEditingTask) || !!programId
    const isProgramSubCycleLocked = isEditingTask

    const emitSelectChange = (name, value) => {
        handleChange({ target: { name, value } })
    }

    const SelectField = ({
        label,
        name,
        value,
        onChange,
        options,
        placeholder,
        disabled,
        required,
        error,
    }) => {
        const [open, setOpen] = useState(false)

        useEffect(() => {
            if (!open) return
            const onMouseDown = (e) => {
                if (!e.target?.closest?.(`[data-select-root="${name}"]`)) {
                    setOpen(false)
                }
            }
            const onKeyDown = (e) => {
                if (e.key === 'Escape') setOpen(false)
            }

            document.addEventListener('mousedown', onMouseDown)
            document.addEventListener('keydown', onKeyDown)
            return () => {
                document.removeEventListener('mousedown', onMouseDown)
                document.removeEventListener('keydown', onKeyDown)
            }
        }, [open, name])

        const selected = (options || []).find((opt) => String(opt?.value) === String(value))
        const display = selected?.label || ''

        return (
            <div data-select-root={name} className="relative">
                <label className="block text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
                <button
                    type="button"
                    onClick={() => {
                        if (disabled) return
                        setOpen((v) => !v)
                    }}
                    disabled={disabled}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all flex items-center justify-between gap-3 dark:text-slate-100 ${
                        error ? 'border-red-300 bg-red-50 dark:bg-red-500/10' : 'border-sky-200 dark:border-slate-700'
                    } ${disabled ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed' : 'bg-white dark:bg-slate-900'}`}
                >
                    <span className={`truncate text-left ${display ? '' : 'text-gray-500 dark:text-slate-400'}`}>
                        {display || placeholder}
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400 shrink-0" />
                </button>

                {open && !disabled && (
                    <div className="absolute left-0 right-0 mt-2 z-[999] rounded-xl overflow-hidden shadow-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/20">
                        <div className="max-h-64 overflow-y-auto custom-scrollbar">
                            {(options || []).length === 0 ? (
                                <div className="px-4 py-3 text-sm text-gray-500 dark:text-slate-400">
                                    Không có dữ liệu
                                </div>
                            ) : (
                                (options || []).map((opt) => {
                                    const active = String(opt?.value) === String(value)
                                    return (
                                        <button
                                            key={String(opt?.value)}
                                            type="button"
                                            onClick={() => {
                                                onChange(name, opt?.value)
                                                setOpen(false)
                                            }}
                                            className={`w-full px-4 py-3 text-left text-sm transition-colors ${
                                                active
                                                    ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300'
                                                    : 'text-gray-900 dark:text-slate-100 hover:bg-gray-100 dark:hover:bg-slate-800'
                                            }`}
                                        >
                                            <span className="block truncate">{opt?.label}</span>
                                        </button>
                                    )
                                })
                            )}
                        </div>
                    </div>
                )}

                {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
            </div>
        )
    }

    useEffect(() => {
        setMounted(true)
        loadAcademicYears()
        loadPrograms()
        loadUsers()

        if (task) {
            setFormData({
                description: task.description || '',
                academicYearId: task.academicYearId?._id || task.academicYearId || '',
                programId: task.programId?._id || task.programId || '',
                programSubCycleId: task.programSubCycleId?._id || task.programSubCycleId || '',
                standardId: task.standardId?._id || task.standardId || '',
                criteriaId: task.criteriaId?._id || task.criteriaId || task.criteria?._id || task.criteria || '',
                assignedTo: task.assignedTo?.map(u => u._id || u) || [],
                dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 19) : '',
                reportType: task.reportType || ''
            })

            if (Array.isArray(task.assignedTo)) {
                const prefilled = task.assignedTo.filter(u => u && typeof u === 'object' && (u._id || u.id))
                if (prefilled.length > 0) {
                    setAllLoadedUsers(prev => {
                        const map = new Map(prev.map(u => [String(u._id || u.id), u]))
                        prefilled.forEach(u => map.set(String(u._id || u.id), u))
                        return Array.from(map.values())
                    })
                }
            }
        } else {
            setFormData({
                description: '',
                academicYearId: '',
                programId: programId || '',
                programSubCycleId: '',
                standardId: standardId || '',
                criteriaId: criteriaId || '',
                assignedTo: [],
                dueDate: '',
                reportType: getInitialReportType()
            })
        }
    }, [task, criteriaId, standardId, programId])

    useEffect(() => {
        if (!mounted) return
        if (isEditingTask) return
        if (!formData.programId) return
        if (formData.academicYearId) return

        const prefillAcademicYear = async () => {
            try {
                const res = await apiMethods.academicYears.getCurrent()
                const current = res?.data?.data || res?.data || null
                const currentId = current?._id || current?.id
                if (currentId) {
                    setFormData((prev) => ({ ...prev, academicYearId: String(currentId) }))
                }
            } catch (e) {
                // ignore
            }
        }

        prefillAcademicYear()
    }, [mounted, isEditingTask, formData.programId, formData.academicYearId])

    useEffect(() => {
        if (!mounted) return
        const selected = academicYears.find((y) => String(y?._id || y?.id) === String(formData.academicYearId))
        if (selected) {
            setSelectedAcademicYearHeader(selected)
        } else {
            setSelectedAcademicYearHeader({ _id: formData.academicYearId })
        }
    }, [formData.academicYearId, academicYears])

    useEffect(() => {
        if (errors.assignedTo) {
            setAssigneeListOpen(true)
        }
    }, [errors.assignedTo])

    useEffect(() => {
        if (!formData.academicYearId) return
        if (!formData.programId) return
        loadProgramSubCycles()
    }, [formData.academicYearId, formData.programId])

    useEffect(() => {
        if (!mounted) return
        if (isEditingTask) return
        if (!formData.programId || !formData.academicYearId) return
        if (formData.programSubCycleId) return
        if (!Array.isArray(programSubCycles) || programSubCycles.length === 0) return

        const preferredSubCycle =
            programSubCycles.find((sc) => !!sc?.isCurrent) ||
            programSubCycles.find((sc) => (sc?.status || '') === 'active') ||
            programSubCycles[0]
        if (preferredSubCycle?._id) {
            setFormData((prev) => ({ ...prev, programSubCycleId: String(preferredSubCycle._id) }))
        }
    }, [mounted, isEditingTask, formData.programId, formData.academicYearId, formData.programSubCycleId, programSubCycles])

    useEffect(() => {
        if (!formData.programId || !formData.academicYearId) {
            setStandards([])
            setProgramSubCycles([])
            if (!isEditingTask) {
                setFormData(prev => ({ ...prev, programSubCycleId: '', standardId: '', criteriaId: '' }))
            }
        }
    }, [formData.programId, formData.academicYearId])

    useEffect(() => {
        if (!formData.programSubCycleId) {
            setStandards([])
            if (!isEditingTask) {
                setFormData((prev) => ({ ...prev, standardId: '', criteriaId: '' }))
            }
            return
        }

        loadStandards()
    }, [formData.programSubCycleId])

    useEffect(() => {
        if (formData.standardId && formData.programSubCycleId) {
            loadCriteria(formData.standardId, formData.criteriaId)
        } else {
            setCriteria([])
            if (!isEditingTask) {
                setFormData(prev => ({ ...prev, criteriaId: '' }))
            }
        }
    }, [formData.standardId, formData.programSubCycleId])

    useEffect(() => {
        if (userSearch.trim()) {
            const filtered = users.filter(u =>
                u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
                u.email.toLowerCase().includes(userSearch.toLowerCase())
            )
            setDisplayUsers(filtered)
        } else {
            setDisplayUsers(users)
        }
    }, [userSearch, users])

    useEffect(() => {
        if (isEditingTask) return

        let template = ''

        if (formData.reportType === 'overall_tdg') {
            template = 'Viết báo cáo TĐG'
        } else if (formData.reportType === 'standard') {
            const selectedStandard = standards.find(s => String(s._id) === String(formData.standardId))
            if (selectedStandard) {
                const label = selectedStandard.code ? `${selectedStandard.code} - ${selectedStandard.name}` : selectedStandard.name
                template = `Viết báo cáo Tiêu chuẩn cho ${label}`
            }
        } else if (formData.reportType === 'criteria') {
            const selectedCriteria = criteria.find(c => String(c._id) === String(formData.criteriaId))
            if (selectedCriteria) {
                const label = selectedCriteria.code ? `${selectedCriteria.code} - ${selectedCriteria.name}` : selectedCriteria.name
                template = `Viết báo cáo Tiêu chí cho ${label}`
            }
        }

        if (!template) return

        if (!formData.description.trim()) {
            setFormData(prev => ({
                ...prev,
                description: template
            }))
        }

    }, [formData.reportType, formData.standardId, formData.criteriaId, standards, criteria, isEditingTask])

    const loadPrograms = async () => {
        try {
            const response = await apiMethods.programs.getAll({  })
            setPrograms(response.data.data.programs || response.data.data || [])
        } catch (error) {
            console.error('Load programs error:', error)
        }
    }

    const loadAcademicYears = async () => {
        try {
            const response = await apiMethods.academicYears.getAllList()
            const list = response?.data?.data || response?.data || []
            setAcademicYears(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Load academic years error:', error)
        }
    }

    const loadProgramSubCycles = async () => {
        try {
            if (!formData.programId || !formData.academicYearId) {
                setProgramSubCycles([])
                return
            }
            const res = await apiMethods.programSubCycles.getAll({ programId: formData.programId, status: 'active' })
            const list = res?.data?.data || res?.data || []
            setProgramSubCycles(Array.isArray(list) ? list : [])
        } catch (error) {
            console.error('Load program sub cycles error:', error)
        }
    }

    const loadStandards = async () => {
        try {
            const response = await apiMethods.standards.getAll({
                programId: formData.programId,
                programSubCycleId: formData.programSubCycleId,
                status: 'active',
                
            })
            setStandards(response.data.data.standards || response.data.data || [])
        } catch (error) {
            console.error('Load standards error:', error)
        }
    }

    const loadCriteria = async (standardId, selectedCriteriaId = '') => {
        try {
            const params = {
                standardId,
                ...(formData.programSubCycleId ? { programSubCycleId: formData.programSubCycleId } : {}),
            }

            const response = await apiMethods.criteria.getAll(params)
            let list = response.data.data.criterias || response.data.data.criteria || response.data.data || []

            if (Array.isArray(list) && list.length === 0 && formData.programSubCycleId) {
                try {
                    const retry = await apiMethods.criteria.getAll({ standardId })
                    list = retry.data.data.criterias || retry.data.data.criteria || retry.data.data || []
                } catch {
                }
            }

            const normalized = Array.isArray(list) ? list : []
            const selectedId = selectedCriteriaId || formData.criteriaId
            const hasSelected = selectedId && normalized.some((c) => String(c?._id) === String(selectedId))

            if (selectedId && !hasSelected) {
                try {
                    const detailRes = await apiMethods.criteria.getById(selectedId)
                    const detail = detailRes?.data?.data || detailRes?.data || null
                    if (detail?._id) {
                        setCriteria([detail, ...normalized])
                        return
                    }
                } catch (e) {
                    // ignore
                }
            }

            setCriteria(normalized)
        } catch (error) {
            console.error('Load criteria error:', error)
        }
    }

    const loadUsers = async () => {
        setLoadingUsers(true)
        try {
            const params = {
                status: 'active',
                role: 'reporter',
                limit: 200,
            }
            const response = await apiMethods.users.getAll(params)
            let userList = response.data?.data || []

            if (Array.isArray(userList) && userList.length > 0 && userList[0]?.users) {
                userList = userList[0].users
            } else if (userList && userList.users) {
                userList = userList.users
            }

            if (!Array.isArray(userList)) {
                userList = []
            }

            // Lọc đúng người dùng có vai trò là thành viên nhóm chuyên trách (reporter)
            const reporterUsers = userList.filter(u => {
                const roles = Array.isArray(u.roles) ? u.roles : [u.role].filter(Boolean)
                return roles.includes('reporter')
            })

            setUsers(reporterUsers)
            setAllLoadedUsers(prev => {
                const map = new Map(prev.map(u => [String(u._id || u.id), u]))
                reporterUsers.forEach(u => map.set(String(u._id || u.id), u))
                return Array.from(map.values())
            })
            setDisplayUsers(reporterUsers)
        } catch (error) {
            console.error('Load users error:', error)
            setUsers([])
            setDisplayUsers([])
        } finally {
            setLoadingUsers(false)
        }
    }

    const handleChange = (e) => {
        const { name, value } = e.target

        setFormData(prev => {
            const newState = { ...prev, [name]: value };

            if (name === 'academicYearId') {
                newState.programSubCycleId = '';
                newState.standardId = '';
                newState.criteriaId = '';
            }

            if (name === 'programId') {
                newState.standardId = '';
                newState.criteriaId = '';
                newState.programSubCycleId = '';
            } else if (name === 'programSubCycleId') {
                newState.standardId = '';
                newState.criteriaId = '';
            } else if (name === 'standardId') {
                newState.criteriaId = '';
            }

            if (name === 'reportType') {
                if (value !== 'criteria') {
                    newState.criteriaId = '';
                }
                if (value === 'overall_tdg' || value === 'survey') {
                    newState.standardId = '';
                    newState.criteriaId = '';
                }
            }

            return newState;
        })

        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    const handleAssignedToChange = (userId) => {
        setFormData(prev => ({
            ...prev,
            assignedTo: prev.assignedTo.includes(userId)
                ? prev.assignedTo.filter(id => id !== userId)
                : [...prev.assignedTo, userId]
        }))
        if (errors.assignedTo) {
            setErrors(prev => ({ ...prev, assignedTo: '' }))
        }
    }

    const validate = () => {
        const newErrors = {}
        if (!formData.reportType) newErrors.reportType = 'Loai bao cao la bat buoc'
        if (!formData.description.trim()) newErrors.description = 'Mô tả là bắt buộc'
        if (!formData.academicYearId) newErrors.academicYearId = 'Chu kỳ là bắt buộc'
        if (!formData.programId) newErrors.programId = 'Chuyên đề là bắt buộc'
        if (!formData.programSubCycleId) newErrors.programSubCycleId = 'Giai đoạn là bắt buộc'
        if ((formData.reportType === 'standard' || formData.reportType === 'criteria') && !formData.standardId) {
            newErrors.standardId = 'Tiêu chuẩn là bắt buộc'
        }
        if (formData.reportType === 'criteria' && !formData.criteriaId) {
            newErrors.criteriaId = 'Tiêu chí là bắt buộc cho báo cáo tiêu chí'
        }
        if (formData.assignedTo.length === 0) newErrors.assignedTo = 'Phải chọn ít nhất một người được giao'
        if (!formData.dueDate) newErrors.dueDate = 'Hạn hoàn thành là bắt buộc'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!validate()) return

        try {
            setLoading(true)

            const submitData = { ...formData }
            if (formData.reportType === 'overall_tdg' || formData.reportType === 'survey') {
                submitData.standardId = null
                submitData.criteriaId = null
            } else if (formData.reportType === 'standard') {
                submitData.criteriaId = null
            }
            
            if (formData.dueDate) {
                submitData.dueDate = new Date(formData.dueDate).toISOString()
            }

            if (submitData.academicYearId) {
                setSelectedAcademicYearHeader({ _id: submitData.academicYearId })
            }

            if (task) {
                await apiMethods.tasks.update(task._id, submitData)
                toast.success('Cập nhật nhiệm vụ thành công')
            } else {
                await apiMethods.tasks.create(submitData)
                toast.success('Tạo nhiệm vụ thành công')
            }

            onSuccess()
        } catch (error) {
            toast.error(error.response?.data?.message || 'Có lỗi xảy ra')
        } finally {
            setLoading(false)
        }
    }

    const selectedUserNames = formData.assignedTo
        .map(id => allLoadedUsers.find(u => String(u._id || u.id) === String(id))?.fullName)
        .filter(Boolean)

    if (!mounted) {
        return null
    }

    const modalContent = (
        <div className="fixed inset-0 bg-black bg-opacity-30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-[999] p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                <div className="bg-gradient-to-r from-sky-500 to-sky-600 dark:from-slate-800 dark:to-slate-900 p-6 shrink-0">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <CheckSquare className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">
                                    {task ? 'Chỉnh sửa nhiệm vụ' : 'Giao nhiệm vụ mới'}
                                </h2>
                                <p className="text-sky-100 dark:text-slate-300 text-sm">
                                    {task ? 'Cập nhật thông tin nhiệm vụ' : 'Giao việc báo cáo cho reporter'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-10 h-10 bg-white bg-opacity-20 dark:bg-white/10 backdrop-blur-sm rounded-xl hover:bg-opacity-30 dark:hover:bg-white/20 transition-all flex items-center justify-center text-white"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
                    <SelectField
                        label="Loại báo cáo"
                        name="reportType"
                        value={formData.reportType}
                        onChange={emitSelectChange}
                        disabled={isReportTypeLocked}
                        error={errors.reportType}
                        required
                        placeholder="Chọn loại báo cáo"
                        options={[
                            { value: 'overall_tdg', label: 'Báo cáo Tự đánh giá (TĐG)' },
                            { value: 'standard', label: 'Báo cáo Tiêu chuẩn' },
                            { value: 'criteria', label: 'Báo cáo Tiêu chí' },
                            { value: 'survey', label: 'Khảo sát' },
                        ]}
                    />

                    <SelectField
                        label="Chuyên đề"
                        name="programId"
                        value={formData.programId}
                        onChange={emitSelectChange}
                        disabled={isProgramLocked}
                        required
                        placeholder="Chọn Chuyên đề"
                        error={errors.programId}
                        options={(programs || []).map((p) => ({ value: p._id, label: p.name }))}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SelectField
                            label="Chu kỳ"
                            name="academicYearId"
                            value={formData.academicYearId}
                            onChange={emitSelectChange}
                            disabled={isEditingTask || !formData.programId}
                            required
                            placeholder="Chọn Chu kỳ"
                            error={errors.academicYearId}
                            options={(academicYears || []).map((y) => ({
                                value: y._id || y.id,
                                label: y.code ? `${y.name} (${y.code})` : y.name,
                            }))}
                        />

                        <SelectField
                            label="Giai đoạn"
                            name="programSubCycleId"
                            value={formData.programSubCycleId}
                            onChange={emitSelectChange}
                            disabled={isProgramSubCycleLocked || !formData.programId || !formData.academicYearId}
                            required
                            placeholder="Chọn Giai đoạn"
                            error={errors.programSubCycleId}
                            options={(programSubCycles || []).map((sc) => ({
                                value: sc._id,
                                label: sc.name,
                            }))}
                        />
                    </div>

                    {(formData.reportType === 'standard' || formData.reportType === 'criteria') && (
                        <SelectField
                            label="Tiêu chuẩn"
                            name="standardId"
                            value={formData.standardId}
                            onChange={emitSelectChange}
                            disabled={isEditingTask || !!standardId || !formData.programId || !formData.programSubCycleId}
                            required
                            placeholder="Chọn tiêu chuẩn"
                            error={errors.standardId}
                            options={(standards || []).map((s) => ({
                                value: s._id,
                                label: s.code ? `${s.code} - ${s.name}` : s.name,
                            }))}
                        />
                    )}

                    {formData.reportType === 'criteria' && (
                        <SelectField
                            label="Tiêu chí"
                            name="criteriaId"
                            value={formData.criteriaId}
                            onChange={emitSelectChange}
                            disabled={isEditingTask || !!criteriaId || !formData.standardId || !formData.programSubCycleId}
                            required
                            placeholder="Chọn tiêu chí"
                            error={errors.criteriaId}
                            options={(criteria || []).map((c) => ({
                                value: c._id,
                                label: `${c.code} - ${c.name}`,
                            }))}
                        />
                    )}

                    <div>
                        <label className="block text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                            Mô tả <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows={4}
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all resize-none dark:text-slate-100 ${
                                errors.description ? 'border-red-300 bg-red-50 dark:bg-red-500/10' : 'border-sky-200 dark:border-slate-700'
                            } bg-white dark:bg-slate-900`}
                            placeholder="Nhập mô tả chi tiết về nhiệm vụ"
                        />
                        {errors.description && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <label className="block text-sm font-semibold text-gray-800 dark:text-slate-200">
                                Phân công cho <span className="text-red-500">*</span>
                            </label>
                            <span className="text-xs text-gray-500 dark:text-slate-400">
                                {users.length} người khả dụng
                            </span>
                        </div>
                        <div className="space-y-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm người được giao..."
                                    value={userSearch}
                                    onChange={(e) => {
                                        setUserSearch(e.target.value)
                                        if (!assigneeListOpen) setAssigneeListOpen(true)
                                    }}
                                    className="w-full pl-10 pr-12 py-2.5 border-2 border-sky-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all bg-white dark:bg-slate-900 dark:text-slate-100"
                                />

                                <button
                                    type="button"
                                    onClick={() => setAssigneeListOpen((v) => !v)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg border border-sky-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center"
                                >
                                    <ChevronDown
                                        className={`w-4 h-4 text-gray-500 dark:text-slate-400 transition-transform ${assigneeListOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>
                            </div>

                            {assigneeListOpen && (
                                <div className="border-2 border-sky-200 dark:border-slate-700 rounded-xl p-4 bg-sky-50 dark:bg-slate-800 space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                                    {loadingUsers ? (
                                        <div className="py-4 text-center text-xs text-gray-500 dark:text-slate-400">
                                            Đang tải danh sách người dùng...
                                        </div>
                                    ) : displayUsers.length === 0 ? (
                                        <p className="text-sm text-gray-500 dark:text-slate-400 text-center py-2">
                                            Không có Thành viên nhóm chuyên trách nào
                                        </p>
                                    ) : (
                                        displayUsers.map(user => (
                                            <label key={user._id} className="flex items-center gap-3 cursor-pointer hover:bg-white dark:hover:bg-slate-700 p-2 rounded-lg transition-colors">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.assignedTo.includes(user._id)}
                                                    onChange={() => handleAssignedToChange(user._id)}
                                                    className="w-4 h-4 text-sky-600 bg-gray-100 dark:bg-slate-900 border-sky-200 dark:border-slate-600 rounded focus:ring-sky-500 dark:focus:ring-offset-slate-800"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{user.fullName}</p>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{user.email}</p>
                                                </div>
                                            </label>
                                        ))
                                    )}
                                </div>
                            )}

                            {selectedUserNames.length > 0 && (
                                <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-sky-200 dark:border-slate-700">
                                    <p className="text-xs font-semibold text-gray-600 dark:text-slate-300 mb-2">Đã chọn ({selectedUserNames.length}):</p>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedUserNames.map(name => (
                                            <span key={name} className="px-2 py-1 text-xs bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 rounded border border-sky-200 dark:border-sky-500/20 font-medium">
                                                {name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        {errors.assignedTo && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.assignedTo}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-800 dark:text-slate-200 mb-2">
                            Hạn hoàn thành (ngày và giờ) <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="datetime-local"
                            name="dueDate"
                            value={formData.dueDate}
                            onChange={handleChange}
                            step="1"
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all dark:text-slate-100 ${
                                errors.dueDate ? 'border-red-300 bg-red-50 dark:bg-red-500/10' : 'border-sky-200 dark:border-slate-700'
                            } bg-white dark:bg-slate-900`}
                        />
                        {errors.dueDate && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.dueDate}</p>}
                    </div>
                </form>

                <div className="flex items-center justify-end gap-4 p-6 border-t border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900/50 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl transition-all disabled:opacity-50 font-medium"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-sky-400 to-sky-600 text-white rounded-xl hover:shadow-lg hover:shadow-sky-500/25 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all font-medium"
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>Đang lưu...</span>
                            </>
                        ) : (
                            <>
                                <Save size={20} />
                                <span>Lưu nhiệm vụ</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )

    return createPortal(modalContent, document.getElementById('portal-root'))
}
