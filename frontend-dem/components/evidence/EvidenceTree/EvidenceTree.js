import { useState, useEffect, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/router'
import { apiMethods } from '../../../services/api'
import toast from 'react-hot-toast'
import { useAuth } from '../../../contexts/AuthContext'
import { useApp } from '../../../contexts/AppContext'
import { FileText, X } from 'lucide-react'
import { setSelectedAcademicYear as setSelectedAcademicYearHeader } from '../../../utils/academicYear'

import EvidenceTreeHeader from './EvidenceTreeHeader'
import EvidenceTreeStatistics from './EvidenceTreeStatistics'
import EvidenceTreeMain from './EvidenceTreeMain'
import EvidenceTreeTaskForm from './EvidenceTreeTaskForm'
import AiProposalBanner from '../../ai/AiProposalBanner'

const StandardModal = lazy(() => import('../../structure/StandardModal'))
const CriteriaModal = lazy(() => import('../../structure/CriteriaModal'))

let XLSX = null
const loadXLSX = async () => {
    if (!XLSX) {
        XLSX = await import('xlsx')
    }
    return XLSX
}

export default function EvidenceTree() {
    const router = useRouter()

    const { user } = useAuth()
    const { state: appState } = useApp()

    const [loading, setLoading] = useState(true)
    const [treeData, setTreeData] = useState([])
    const [expandedNodes, setExpandedNodes] = useState({})
    const [programs, setPrograms] = useState([])
    const [standards, setStandards] = useState([])
    const [selectedProgram, setSelectedProgram] = useState('')
    const [academicYears, setAcademicYears] = useState([])
    const [selectedAcademicYearId, setSelectedAcademicYearId] = useState('')
    const [programSubCycles, setProgramSubCycles] = useState([])
    const [selectedProgramSubCycleId, setSelectedProgramSubCycleId] = useState('')
    const [statistics, setStatistics] = useState(null)
    const [selectedEvidence, setSelectedEvidence] = useState(null)
    const [aiProposal, setAiProposal] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const current = window.__demActiveAiProposal || (sessionStorage.getItem('dem_active_ai_proposal') ? JSON.parse(sessionStorage.getItem('dem_active_ai_proposal')) : null)
                if (current?.items?.length && (current.actionType === 'create_evidences' || current.actionType === 'create_standards_and_criteria')) {
                    return current
                }
            } catch (e) {}
        }
        return null
    })
    const [userRole, setUserRole] = useState('')

    const [userRoles, setUserRoles] = useState([])
    const [userPermissions, setUserPermissions] = useState({
        canEditStandard: () => false,
        canEditCriteria: () => false,
        canUploadEvidence: () => false,
        canAssignReporters: () => false,
    })
    const [academicYearId, setAcademicYearId] = useState('')
    const [hasWritePermission, setHasWritePermission] = useState(false)

    const [showAssignModal, setShowAssignModal] = useState(false)
    const [assignTarget, setAssignTarget] = useState(null)
    const [assignReportType, setAssignReportType] = useState('criteria')

    const [draggedEvidence, setDraggedEvidence] = useState(null)

    const [currentStandard, setCurrentStandard] = useState(null)
    const [currentCriteria, setCurrentCriteria] = useState(null)

    const [importSummary, setImportSummary] = useState(null)
    const [importErrors, setImportErrors] = useState([])
    const [importMode, setImportMode] = useState('create')

    const [editingEvidence, setEditingEvidence] = useState(null)
    const [showEditEvidenceModal, setShowEditEvidenceModal] = useState(false)
    const [editEvidenceForm, setEditEvidenceForm] = useState({
        name: '',
        documentNumber: '',
        description: '',
        status: ''
    })

    const rolesFromContext = Array.isArray(user?.roles) ? user.roles : []
    const effectiveRoles = userRoles.length > 0 ? userRoles : rolesFromContext

    const isAdminFromRoles = effectiveRoles.includes('admin')
    const isReporterFromRoles = effectiveRoles.includes('reporter')
    const isEvaluatorFromRoles = effectiveRoles.includes('evaluator')

    const isAdminOnlyFromRoles = effectiveRoles.includes('admin')
        && !effectiveRoles.some(r => ['manager', 'reporter', 'evaluator'].includes(r))

    const canManageAllFromRoles = effectiveRoles.includes('manager')

    const primaryRoleFromRoles = canManageAllFromRoles
        ? 'manager'
        : (isAdminOnlyFromRoles ? 'admin' : (effectiveRoles.find(r => ['reporter', 'evaluator'].includes(r)) || ''))

    const effectiveUserRole = primaryRoleFromRoles || userRole

    const programLocked = typeof router.query?.programId === 'string' && router.query.programId.length > 0

    useEffect(() => {
        if (!router.isReady) return

        const fromQuery = typeof router.query?.programId === 'string' ? router.query.programId : ''
        const targetProgId = fromQuery || appState?.selectedProgramId || getStoredSelectedProgramId() || ''
        if (!targetProgId) return

        if (String(targetProgId) !== String(selectedProgram || '')) {
            setSelectedProgram(String(targetProgId))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query?.programId, appState?.selectedProgramId])

    const getStoredSelectedProgramId = () => {
        if (typeof window === 'undefined') return ''
        try {
            return window.localStorage.getItem('selectedProgramId') || ''
        } catch {
            return ''
        }
    }

    const getStoredSelectedAcademicYearId = (programId) => {
        if (typeof window === 'undefined') return ''
        try {
            if (!programId) return ''
            return window.localStorage.getItem(`selectedAcademicYearId_${programId}`) || ''
        } catch {
            return ''
        }
    }

    const getStoredSelectedProgramSubCycleId = (programId, academicYearId) => {
        if (typeof window === 'undefined') return ''
        try {
            if (!programId || !academicYearId) return ''
            return window.localStorage.getItem(`selectedProgramSubCycleId_${programId}_${academicYearId}`) || ''
        } catch {
            return ''
        }
    }

    useEffect(() => {
        if (!router.isReady) return
        fetchUserInfo()
        fetchPrograms()
        fetchFullStandardList()
    }, [router.isReady])

    useEffect(() => {
        if (!selectedProgram) return
        if (typeof window === 'undefined') return
        try {
            window.localStorage.setItem('selectedProgramId', String(selectedProgram))
        } catch {
        }
    }, [selectedProgram])

    useEffect(() => {
        if (!selectedProgram) return
        if (!selectedAcademicYearId) return
        if (typeof window === 'undefined') return
        try {
            window.localStorage.setItem(`selectedAcademicYearId_${selectedProgram}`, String(selectedAcademicYearId))
        } catch {
        }
    }, [selectedProgram, selectedAcademicYearId])

    useEffect(() => {
        if (!selectedProgram) return
        if (!selectedAcademicYearId) return
        if (!selectedProgramSubCycleId) return
        if (typeof window === 'undefined') return
        try {
            window.localStorage.setItem(
                `selectedProgramSubCycleId_${selectedProgram}_${selectedAcademicYearId}`,
                String(selectedProgramSubCycleId)
            )
        } catch {
        }
    }, [selectedProgram, selectedAcademicYearId, selectedProgramSubCycleId])

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.__demCurrentProgramId = selectedProgram || ''
            window.__demCurrentAcademicYearId = selectedAcademicYearId || ''
            window.__demCurrentProgramSubCycleId = selectedProgramSubCycleId || ''
        }
    }, [selectedProgram, selectedAcademicYearId, selectedProgramSubCycleId])

    useEffect(() => {
        const handleDataRefresh = (e) => {
            if (!e?.detail || ['tree', 'standards', 'criteria', 'all'].includes(e.detail.type)) {
                fetchTreeData()
                fetchFullStandardList()
            }
        }
        const handleAiProposalUpdate = (e) => {
            const detail = e?.detail
            if (detail?.items && detail.items.length > 0) {
                if (detail.actionType === 'create_evidences' || detail.actionType === 'create_standards_and_criteria') {
                    setAiProposal(detail)
                } else {
                    setAiProposal(null)
                }
            } else if (detail?.action === 'clear' || detail?.action === 'discarded' || detail?.action === 'saved') {
                setAiProposal(null)
            }
        }

        window.addEventListener('dem:data-refresh', handleDataRefresh)
        window.addEventListener('dem:ai-proposal-update', handleAiProposalUpdate)
        return () => {
            window.removeEventListener('dem:data-refresh', handleDataRefresh)
            window.removeEventListener('dem:ai-proposal-update', handleAiProposalUpdate)
        }
    }, [selectedProgram, selectedAcademicYearId, selectedProgramSubCycleId])

    useEffect(() => {
        setExpandedNodes({})
        setTreeData([])
        setStatistics(null)
        setSelectedEvidence(null)
        setAcademicYears([])
        setSelectedAcademicYearId('')
        setProgramSubCycles([])
        setSelectedProgramSubCycleId('')

        if (!selectedProgram) {
            return
        }

        fetchAcademicYearsByProgram(selectedProgram)
    }, [selectedProgram])

    useEffect(() => {
        if (!selectedAcademicYearId) return
        const selected = (Array.isArray(academicYears) ? academicYears : []).find(
            (y) => String(y?._id || y?.id) === String(selectedAcademicYearId)
        )
        if (selected) {
            try {
                setSelectedAcademicYearHeader(selected)
            } catch {
            }
        }
    }, [selectedAcademicYearId, academicYears])

    useEffect(() => {
        if (!selectedProgram || !selectedAcademicYearId) {
            setProgramSubCycles([])
            setSelectedProgramSubCycleId('')
            return
        }

        fetchProgramSubCycles(selectedProgram, selectedAcademicYearId)
    }, [selectedProgram, selectedAcademicYearId])

    useEffect(() => {
        if (selectedProgram && selectedAcademicYearId && selectedProgramSubCycleId) {
            fetchTreeData()
        } else {
            setTreeData([])
            setStatistics(null)
        }
    }, [selectedProgram, selectedAcademicYearId, selectedProgramSubCycleId])

    const fetchProgramSubCycles = async (programId, academicYearId) => {
        try {
            if (!programId || !academicYearId) {
                setProgramSubCycles([])
                setSelectedProgramSubCycleId('')
                return
            }

            const yearHeaders = { 'x-academic-year': String(academicYearId) }

            const [pscRes, ayscRes] = await Promise.all([
                apiMethods.programSubCycles.getAll({
                    academicYearId,
                    programId,
                    status: 'active'
                }, yearHeaders).catch(() => ({ data: { data: [] } })),
                apiMethods.academicYearSubCycles.getAll(undefined, yearHeaders).catch(() => ({ data: { data: [] } }))
            ])

            let pscItems = Array.isArray(pscRes?.data?.data) ? pscRes.data.data : []
            const ayscItems = Array.isArray(ayscRes?.data?.data) ? ayscRes.data.data : []

            if (ayscItems.length > 0) {
                const existingNames = new Set(pscItems.map((p) => String(p.name || '').trim().toLowerCase()))
                const missingInPsc = ayscItems.filter((sc) => sc.name && !existingNames.has(String(sc.name).trim().toLowerCase()))

                if (missingInPsc.length > 0) {
                    try {
                        const cycleRes = await apiMethods.programCycles.getAll(undefined, yearHeaders)
                        const cycles = cycleRes?.data?.data || []
                        const matchingCycle = cycles.find((c) => {
                            const pid = String(typeof c?.programId === 'object' ? (c?.programId?._id || c?.programId?.id) : c?.programId || '')
                            return pid === String(programId)
                        })

                        if (matchingCycle?._id) {
                            for (const m of missingInPsc) {
                                const createdRes = await apiMethods.programSubCycles.create({
                                    programCycleId: matchingCycle._id,
                                    name: m.name,
                                    startDate: m.startDate || undefined,
                                    endDate: m.endDate || undefined,
                                    order: m.order || 1,
                                    status: m.status || 'active',
                                    isCurrent: !!m.isCurrent
                                }, yearHeaders).catch(() => null)

                                if (createdRes?.data?.data) {
                                    pscItems.push(createdRes.data.data)
                                } else {
                                    pscItems.push({
                                        _id: m._id,
                                        name: m.name,
                                        order: m.order,
                                        status: m.status,
                                        isCurrent: m.isCurrent
                                    })
                                }
                            }
                        } else {
                            missingInPsc.forEach((m) => {
                                pscItems.push({
                                    _id: m._id,
                                    name: m.name,
                                    order: m.order,
                                    status: m.status,
                                    isCurrent: m.isCurrent
                                })
                            })
                        }
                    } catch (syncErr) {
                        missingInPsc.forEach((m) => {
                            pscItems.push({
                                _id: m._id,
                                name: m.name,
                                order: m.order,
                                status: m.status,
                                isCurrent: m.isCurrent
                            })
                        })
                    }
                }
            }

            pscItems.sort((a, b) => (Number(a.order) || 1) - (Number(b.order) || 1))
            setProgramSubCycles(pscItems)

            // Tự động chọn Giai đoạn theo cấu hình (isCurrent = true, hoặc storedId, hoặc item đầu tiên)
            const currentSubCycle = pscItems.find((s) => s?.isCurrent)
            const storedId = getStoredSelectedProgramSubCycleId(programId, academicYearId)
            const preferredId = (currentSubCycle ? (currentSubCycle._id || currentSubCycle.id) : null)
                || (storedId && pscItems.some((s) => String(s?._id || s?.id) === String(storedId)) ? storedId : '')
                || (pscItems[0]?._id || pscItems[0]?.id || '')

            setSelectedProgramSubCycleId(preferredId ? String(preferredId) : '')
        } catch (error) {
            console.error('Fetch program sub-cycles error:', error)
            setProgramSubCycles([])
            setSelectedProgramSubCycleId('')
        }
    }

    const canWriteReportAPI = async (reportType, academicYearId, standardId, criteriaId = null) => {
        if (isAdminOnlyFromRoles) return false
        const canManageAll = canManageAllFromRoles
        if (canManageAll) return true

        try {
            const response = await apiMethods.permissions.canWriteReport(reportType, academicYearId, standardId, criteriaId)
            return response.data?.data?.canWrite || false
        } catch (error) {
            console.error(`Check canWriteReport for ${reportType} error:`, error)
            return false
        }
    }

    const fetchUserInfo = async () => {
        try {
            const response = await apiMethods.users.getProfile()
            const userData = response.data.data

            const rolesFromApi = Array.isArray(userData?.roles) ? userData.roles : []
            const mergedRoles = (rolesFromContext.length > 0 ? rolesFromContext : rolesFromApi)

            const hasManagerRole = mergedRoles.includes('manager')
            const isAdminOnly = mergedRoles.includes('admin')
                && !mergedRoles.some(r => ['manager', 'reporter', 'evaluator'].includes(r))
            const isReporter = mergedRoles.includes('reporter')

            const userRole = hasManagerRole
                ? 'manager'
                : (isAdminOnly ? 'admin' : (isReporter ? 'reporter' : ''))

            const currentAcademicYearId = userData?.currentAcademicYearId

            setUserRole(userRole)
            setUserRoles(mergedRoles)
            setAcademicYearId(currentAcademicYearId)

            const canManageAll = hasManagerRole

            let hasWrite = false
            try {
                const permResponse = await apiMethods.permissions.hasWritePermission()
                hasWrite = permResponse.data?.data?.hasWritePermission || false
                console.log('✅ hasWritePermission:', hasWrite)
            } catch (error) {
                console.error('❌ Check hasWritePermission error:', error)
                hasWrite = false
            }

            setHasWritePermission(hasWrite)

            const showImportButton = canManageAll || (isReporter && hasWrite)

            console.log('showImportButton:', {
                canManageAll,
                userRole,
                hasWrite,
                result: showImportButton
            })

            setUserPermissions({
                canEditStandard: async (standardId) => {
                    if (canManageAll) return true
                    if (isAdminOnly) return false
                    try {
                        const res = await apiMethods.permissions.canEditStandard(standardId, currentAcademicYearId)
                        return res.data?.data?.canEdit || false
                    } catch (e) {
                        return false
                    }
                },
                canEditCriteria: async (criteriaId) => {
                    if (canManageAll) return true
                    if (isAdminOnly) return false
                    try {
                        const res = await apiMethods.permissions.canEditCriteria(criteriaId, currentAcademicYearId)
                        return res.data?.data?.canEdit || false
                    } catch (e) {
                        return false
                    }
                },
                canUploadEvidence: async (criteriaId) => {
                    if (canManageAll) return true
                    if (isAdminOnly) return false
                    try {
                        const res = await apiMethods.permissions.canUploadEvidence(criteriaId, currentAcademicYearId)
                        return res.data?.data?.canUpload || false
                    } catch (e) {
                        return false
                    }
                },
                canAssignReporters: async (standardId, criteriaId) => {
                    if (canManageAll) return true
                    if (isAdminOnly) return false
                    try {
                        const res = await apiMethods.permissions.canAssignReporters(standardId, criteriaId, currentAcademicYearId)
                        return res.data?.data?.canAssign || false
                    } catch (e) {
                        return false
                    }
                },
            })

        } catch (error) {
            console.error('❌ Fetch user info error:', error)
            setHasWritePermission(false)
        }
    }

    const fetchPrograms = async () => {
        try {
            const response = await apiMethods.programs.getAll()
            const programsData = response.data.data.programs || response.data.data || []
            setPrograms(programsData)

            const fromQuery = typeof router.query?.programId === 'string' ? router.query.programId : ''
            const fromStorage = getStoredSelectedProgramId()
            const preferred = fromQuery || selectedProgram || fromStorage
            const preferredExists = preferred && programsData.some(p => (p?._id || p?.id) === preferred)

            if (preferredExists) {
                setSelectedProgram(preferred)
            } else if (programsData.length > 0) {
                const firstId = programsData[0]?._id || programsData[0]?.id
                if (firstId) {
                    setSelectedProgram(firstId)
                }
            }
        } catch (error) {
            console.error('Fetch programs error:', error)
            toast.error('Lỗi khi tải danh sách Chuyên đề')
        }
    }

    const fetchAcademicYearsByProgram = async (programId) => {
        try {
            const response = await apiMethods.academicYears.getByProgram(programId)
            const items = response?.data?.success
                ? (Array.isArray(response.data.data) ? response.data.data : [])
                : []

            setAcademicYears(items)

            const storedId = getStoredSelectedAcademicYearId(programId)
            // Ưu tiên chu kỳ theo cấu hình (isCurrent = true), rồi đến academicYearId từ profile, rồi storedId, rồi item đầu tiên
            const currentYear = items.find((y) => y?.isCurrent)
            const preferredId = (currentYear ? (currentYear._id || currentYear.id) : null)
                || (academicYearId && items.some((y) => String(y?._id || y?.id) === String(academicYearId)) ? academicYearId : '')
                || (storedId && items.some((y) => String(y?._id || y?.id) === String(storedId)) ? storedId : '')
                || (items[0]?._id || items[0]?.id || '')

            setSelectedAcademicYearId(preferredId ? String(preferredId) : '')
        } catch (error) {
            console.error('Fetch academic years by program error:', error)
            setAcademicYears([])
            setSelectedAcademicYearId('')
        }
    }

    const fetchFullStandardList = async () => {
        try {
            const stdRes = await apiMethods.standards.getAll()
            const data = stdRes?.data?.data
            const list = data?.standards || data || []
            setStandards(Array.isArray(list) ? list : [])
        } catch (e) {
            console.error('Fetch Standards list error:', e)
        }
    }

    const computeStatisticsFromTree = (tree) => {
        if (!Array.isArray(tree) || tree.length === 0) {
            return {
                totalStandards: 0,
                totalCriteria: 0,
                totalEvidences: 0,
                totalFiles: 0,
            }
        }

        let totalStandards = 0
        let totalCriteria = 0
        let totalEvidences = 0
        let totalFiles = 0

        tree.forEach((standard) => {
            if (!standard) return
            totalStandards += 1

            const criteriaList = standard.criteria || []
            totalCriteria += criteriaList.length

            criteriaList.forEach((criteria) => {
                if (!criteria) return
                const evidences = criteria.evidences || []
                totalEvidences += evidences.length

                evidences.forEach((evidence) => {
                    if (!evidence) return

                    let fileCount = 0

                    if (evidence.fileCount !== undefined && evidence.fileCount !== null) {
                        const parsed = Number(evidence.fileCount)
                        fileCount = Number.isFinite(parsed) ? parsed : 0
                    } else if (Array.isArray(evidence.files)) {
                        fileCount = evidence.files.length
                    }
                    totalFiles += fileCount
                })
            })
        })

        return {
            totalStandards,
            totalCriteria,
            totalEvidences,
            totalFiles,
        }
    }

    const fetchTreeData = async () => {
        try {
            setLoading(true)
            if (!selectedProgram || !selectedAcademicYearId) {
                setTreeData([])
                setStatistics(null)
                return
            }

            let response = await apiMethods.evidences.getFullTree(
                selectedProgram,
                selectedProgramSubCycleId,
                selectedAcademicYearId
            )

            let payload = response?.data
            let tree = Array.isArray(payload?.data?.tree) ? payload.data.tree : []

            // Nếu lọc theo selectedProgramSubCycleId nhưng không có kết quả (do dữ liệu cũ trong DB chưa được gán programSubCycleId)
            if (tree.length === 0 && selectedProgramSubCycleId) {
                const fallbackResponse = await apiMethods.evidences.getFullTree(
                    selectedProgram,
                    undefined,
                    selectedAcademicYearId
                ).catch(() => null)
                if (fallbackResponse?.data?.success && Array.isArray(fallbackResponse.data?.data?.tree) && fallbackResponse.data.data.tree.length > 0) {
                    payload = fallbackResponse.data
                    tree = payload.data.tree
                }
            }

            if (!payload?.success && tree.length === 0) {
                throw new Error(payload?.message || 'Lỗi khi tải cây minh chứng')
            }

            const apiStats = payload?.data?.statistics || {}
            const computedStats = computeStatisticsFromTree(tree)

            setTreeData(tree)
            setStatistics({
                ...apiStats,
                ...computedStats,
            })
        } catch (error) {
            console.error('Fetch tree data error:', error)
            toast.error(error.response?.data?.message || error.message || 'Lỗi khi tải cây minh chứng')
            setTreeData([])
            setStatistics(null)
        } finally {
            setLoading(false)
        }
    }

    const toggleNode = (nodeKey) => {
        setExpandedNodes((prev) => ({
            ...prev,
            [nodeKey]: !prev[nodeKey],
        }))
    }

    const expandAll = () => {
        const allNodes = {}
        treeData.forEach((standard, stdIdx) => {
            allNodes[`std-${stdIdx}`] = true
            standard.criteria?.forEach((criteria, critIdx) => {
                allNodes[`std-${stdIdx}-crit-${critIdx}`] = true
            })
        })
        setExpandedNodes(allNodes)
    }

    const collapseAll = () => {
        setExpandedNodes({})
    }

    const handleDragStart = (e, evidence, standardId, criteriaId) => {
        setDraggedEvidence({ evidence, standardId, criteriaId })
        e.dataTransfer.effectAllowed = 'move'
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
    }

    const confirmPopup = ({
        title,
        message,
        confirmText = 'Xác nhận',
        cancelText = 'Hủy',
        confirmVariant = 'danger',
    }) => {
        return new Promise((resolve) => {
            let resolved = false
            const finalize = (result) => {
                if (resolved) return
                resolved = true
                resolve(result)
            }

            toast.custom(
                (t) => {
                    const confirmClass = confirmVariant === 'primary'
                        ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                        : 'bg-red-600 hover:bg-red-700 focus:ring-red-500'

                    const content = (
                        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
                            <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <div className="text-base font-semibold text-gray-900 dark:text-slate-100">
                                            {title}
                                        </div>
                                        <div className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap text-sm text-gray-700 dark:text-slate-200">
                                            {message}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            toast.dismiss(t.id)
                                            finalize(false)
                                        }}
                                        className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                        aria-label="Close"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <div className="mt-5 flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            toast.dismiss(t.id)
                                            finalize(false)
                                        }}
                                        className="rounded-xl border-2 border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-white/20 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                                    >
                                        {cancelText}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            toast.dismiss(t.id)
                                            finalize(true)
                                        }}
                                        className={`rounded-xl px-4 py-2 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-950 ${confirmClass}`}
                                    >
                                        {confirmText}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )

                    if (typeof document === 'undefined') return null
                    return createPortal(content, document.body)
                },
                { duration: Infinity }
            )
        })
    }

    const handleDrop = async (e, targetStandardId, targetCriteriaId) => {
        e.preventDefault()
        if (!draggedEvidence) return
        if (draggedEvidence.standardId === targetStandardId &&
            draggedEvidence.criteriaId === targetCriteriaId) {
            toast.info('Minh chứng đã ở vị trí này')
            setDraggedEvidence(null)
            return
        }

        const standard = treeData.find(s => s.id === targetStandardId)
        const criteria = standard?.criteria.find(c => c.id === targetCriteriaId)
        if (!standard || !criteria) {
            toast.error('Không tìm thấy tiêu chuẩn/tiêu chí đích')
            setDraggedEvidence(null)
            return
        }

        const currentCode = draggedEvidence.evidence.code
        const currentCodeParts = currentCode.split('.')
        const prefixAndBox = currentCodeParts[0]
        const newStandardCode = String(standard.code).padStart(2, '0')
        const newCriteriaCode = String(criteria.code).padStart(2, '0')
        const sequenceNumber = currentCodeParts[3]
        const newCode = `${prefixAndBox}.${newStandardCode}.${newCriteriaCode}.${sequenceNumber}`

        const confirmed = await confirmPopup({
            title: 'Xác nhận di chuyển',
            message: `Di chuyển "${draggedEvidence.evidence.name}" sang Tiêu chí ${criteria.code}?\nMã mới: ${newCode}`,
            confirmText: 'Di chuyển',
            cancelText: 'Hủy',
            confirmVariant: 'primary',
        })

        if (!confirmed) {
            setDraggedEvidence(null)
            return
        }

        try {
            await apiMethods.evidences.move(draggedEvidence.evidence.id, {
                targetStandardId,
                targetCriteriaId,
                newCode
            })
            toast.success('Di chuyển minh chứng thành công')
            await fetchTreeData()
            setSelectedEvidence(null)
        } catch (error) {
            console.error('Move evidence error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi di chuyển minh chứng')
        } finally {
            setDraggedEvidence(null)
        }
    }

    const downloadTemplate = async () => {
        try {
            const XLSXLib = await loadXLSX()

            const requirementCount = 5
            const requirementHeaders = Array.from({ length: requirementCount }, (_, idx) => `Yêu cầu ${idx + 1}`)

            const rows = [['STT', 'Mã', 'Tên', ...requirementHeaders]]
            let tt = 1

            if (Array.isArray(treeData) && treeData.length > 0) {
                treeData.forEach((standard) => {
                    if (!standard) return

                    const stdCode = standard.code !== undefined && standard.code !== null
                        ? String(parseInt(String(standard.code), 10) || '')
                        : ''

                    rows.push([tt++, stdCode, standard.name || '', ...Array.from({ length: requirementCount }, () => '')])

                    const criteriaList = Array.isArray(standard.criteria) ? standard.criteria : []
                    criteriaList.forEach((criteria) => {
                        if (!criteria) return

                        const critCode = criteria.code !== undefined && criteria.code !== null
                            ? String(parseInt(String(criteria.code), 10) || '')
                            : ''

                        const rawRequirements = String(criteria.requirements || '')
                        const requirementParts = rawRequirements
                            .split(/\r?\n/)
                            .map((s) => String(s || '').trim())
                            .filter(Boolean)

                        rows.push([
                            tt++,
                            `${stdCode}.${critCode}`.replace(/^\./, ''),
                            criteria.name || '',
                            ...Array.from({ length: requirementCount }, (_, idx) => requirementParts[idx] || '')
                        ])

                        const evidences = Array.isArray(criteria.evidences) ? criteria.evidences : []
                        evidences.forEach((ev) => {
                            if (!ev) return
                            rows.push([tt++, ev.code || '', ev.name || '', ...Array.from({ length: requirementCount }, () => '')])
                        })
                    })
                })
            } else {
                rows.push([tt++, '03', 'Cấu trúc và nội dung chương trình dạy học', ...Array.from({ length: requirementCount }, () => '')])
                rows.push([tt++, '03.01', 'CTĐT được thiết kế dựa trên CĐR', 'Yêu cầu 1 (nếu có)', 'Yêu cầu 2 (nếu có)', '', '', ''])
                rows.push([tt++, '', 'Yêu cầu bổ sung (dòng dưới tiêu chí)', 'Yêu cầu 3 (nếu có)', '', '', '', ''])
                rows.push([tt++, 'H3.03.01.01', 'Quy chế hoạt động / văn bản liên quan', ...Array.from({ length: requirementCount }, () => '')])
            }

            const ws = XLSXLib.utils.aoa_to_sheet(rows)
            ws['!cols'] = [
                { wch: 6 },
                { wch: 22 },
                { wch: 70 },
                ...Array.from({ length: requirementCount }, () => ({ wch: 45 })),
            ]

            if (ws['!ref']) {
                ws['!autofilter'] = { ref: ws['!ref'] }
            }

            const guideRows = [
                ['HƯỚNG DẪN IMPORT CÂY MINH CHỨNG'],
                [''],
                ['1) Không đổi tên cột tiêu đề (STT, Mã, Tên, Yêu cầu 1..5).'],
                ['2) Dòng Tiêu chuẩn: Mã = 1-2 chữ số (VD: 03).'],
                ['3) Dòng Tiêu chí: Mã = <tiêu chuẩn>.<tiêu chí> (VD: 03.01).'],
                ['4) Dòng Minh chứng: Mã = <Ký hiệu hộp>.<TC>.<TChi>.<STT> (VD: H3.03.01.01).'],
                ['5) Các cột "Yêu cầu 1..5" chỉ áp dụng cho dòng Tiêu chí.'],
                ['6) Nếu 1 tiêu chí có nhiều yêu cầu hơn, có thể thêm dòng ngay dưới tiêu chí và để trống cột "Mã".'],
                [''],
                ['VÍ DỤ'],
                ['STT', 'Mã', 'Tên', ...requirementHeaders],
                ['1', '03', 'Cấu trúc và nội dung chương trình dạy học', ...Array.from({ length: requirementCount }, () => '')],
                ['2', '03.01', 'CTĐT được thiết kế dựa trên CĐR', 'Yêu cầu 1', 'Yêu cầu 2', '', '', ''],
                ['3', '', 'Yêu cầu bổ sung (dòng dưới tiêu chí)', 'Yêu cầu 3', '', '', '', ''],
                ['4', 'H3.03.01.01', 'Quy chế hoạt động / văn bản liên quan', ...Array.from({ length: requirementCount }, () => '')],
            ]

            const wsGuide = XLSXLib.utils.aoa_to_sheet(guideRows)
            wsGuide['!cols'] = [
                { wch: 18 },
                { wch: 22 },
                { wch: 70 },
                ...Array.from({ length: requirementCount }, () => ({ wch: 45 })),
            ]

            const wb = XLSXLib.utils.book_new()
            XLSXLib.utils.book_append_sheet(wb, ws, 'Import')
            XLSXLib.utils.book_append_sheet(wb, wsGuide, 'Hướng dẫn')
            XLSXLib.writeFile(wb, 'template-import-cay-minh-chung.xlsx')

            toast.success('Đã tải file mẫu Excel')
        } catch (error) {
            console.error('Download template error:', error)
            toast.error('Không thể tạo file mẫu Excel')
        }
    }

    const handleImport = async (file, modeOverride) => {
        if (!selectedProgram) {
            toast.error('Vui lòng chọn Chuyên đề')
            return
        }

        if (!selectedAcademicYearId) {
            toast.error('Vui lòng chọn Chu kỳ')
            return
        }

        if (!selectedProgramSubCycleId) {
            toast.error('Vui lòng chọn Giai đoạn')
            return
        }

        try {
            const formData = new FormData()
            formData.append('file', file)
            formData.append('programId', selectedProgram)
            formData.append('programSubCycleId', selectedProgramSubCycleId)
            formData.append('mode', modeOverride || importMode)

            const response = await apiMethods.evidences.import(formData)

            if (response.data.success) {
                const data = response.data.data || {}
                const errors = data?.details?.errors || []
                const summaryFromApi = data?.summary

                let message = response.data.message || 'Import hoàn tất!'
                if (errors.length > 0) {
                    message += ` (${errors.length} lỗi)`
                    toast.error(message, { duration: 8000 })
                } else {
                    toast.success(message, { duration: 6000 })
                }

                const summaryToShow = summaryFromApi || {
                    standardsSuccess: 0,
                    standardsFailed: 0,
                    criteriaSuccess: 0,
                    criteriaFailed: 0,
                    evidencesSuccess: 0,
                    evidencesFailed: errors.length || 0,
                }

                setImportSummary(summaryToShow)
                setImportErrors(errors)

                setTimeout(() => fetchTreeData(), 500)
            } else {
                toast.error(response.data.message || 'Import thất bại')
            }
        } catch (error) {
            console.error('Import error:', error)
            toast.error('Lỗi khi import: ' + (error.response?.data?.message || error.message))
        }
    }

    const handleExport = async () => {
        try {
            if (!selectedProgram) {
                toast.error('Vui lòng chọn Chuyên đề')
                return
            }

            if (!selectedAcademicYearId) {
                toast.error('Vui lòng chọn Chu kỳ')
                return
            }

            if (!selectedProgramSubCycleId) {
                toast.error('Vui lòng chọn Giai đoạn')
                return
            }

            toast.loading('Đang xuất dữ liệu...')

            let response = await apiMethods.evidences.exportTree({
                programId: selectedProgram,
                academicYearId: selectedAcademicYearId,
                programSubCycleId: selectedProgramSubCycleId,
            }).catch(() => null)

            if (!response || !response.data || response.data.size === 0) {
                response = await apiMethods.evidences.exportTree({
                    programId: selectedProgram,
                    academicYearId: selectedAcademicYearId,
                })
            }

            if (!response || !response.data) {
                throw new Error('Không nhận được dữ liệu từ máy chủ')
            }

            const blob = new Blob([response.data], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `cay-minh-chung-${new Date().toISOString().split('T')[0]}.xlsx`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)

            toast.dismiss()
            toast.success('Xuất dữ liệu thành công!')
        } catch (error) {
            console.error('Export error:', error)
            toast.dismiss()
            toast.error(error.response?.data?.message || error.message || 'Lỗi khi export')
        }
    }

    const handleAssignClick = (type, node, reportType) => {
        const assignData = {
            type: type,
            id: node.id,
            code: node.code,
            name: node.name,
            programId: selectedProgram,
            programSubCycleId: selectedProgramSubCycleId,
            standardId: node.standardId,
            criteriaId: node.criteriaId
        }

        setAssignTarget(assignData)
        setAssignReportType(reportType)
        setShowAssignModal(true)
    }

    const handleAssignSubmit = async (data) => {
        try {
            await apiMethods.tasks.create(data)
            toast.success('Giao nhiệm vụ thành công')
            setShowAssignModal(false)
            setAssignTarget(null)
        } catch (error) {
            throw new Error(error.response?.data?.message || 'Lỗi khi giao nhiệm vụ')
        }
    }

    const handleFileUpload = async (files) => {
        if (!selectedEvidence) return
        try {
            await apiMethods.files.uploadMultiple(files, selectedEvidence.id)
            toast.success('Upload file thành công')
            fetchTreeData()
        } catch (error) {
            console.error('Upload file error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi upload file')
        }
    }

    const handleOpenStandardModal = (standard, isView) => {
        const programId = standard?.programId?._id || standard?.programId || selectedProgram

        setCurrentStandard({
            ...standard,
            programId,
            isViewMode: isView,
        })
    }

    const handleOpenCriteriaModal = async (criteria, standard, isView) => {
        if (!criteria || !standard) return

        const criteriaId = criteria?._id || criteria?.id
        let criteriaData = criteria

        if (criteriaId) {
            try {
                const res = await apiMethods.criteria.getById(criteriaId)
                criteriaData = res?.data?.data || res?.data || criteria
            } catch (error) {
                console.error('Fetch criteria detail error:', error)
            }
        }

        setCurrentCriteria({
            ...criteriaData,
            standardId: standard.id || standard._id || standard,
            isViewMode: isView,
        })
    }

    const handleViewEvidenceDetail = (evidenceId) => {
        router.push(`/evidence/files?evidenceId=${evidenceId}`)
    }

    const handleOpenEditEvidence = async (evidenceId) => {
        try {
            const res = await apiMethods.evidences.getById(evidenceId)
            const data = res.data?.data || res.data
            if (!data) return

            setEditingEvidence(data)
            setEditEvidenceForm({
                name: data.name || '',
                documentNumber: data.documentNumber || '',
                description: data.description || '',
                status: data.status || 'new'
            })
            setShowEditEvidenceModal(true)
        } catch (error) {
            console.error('Fetch evidence detail error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tải thông tin minh chứng')
        }
    }

    const handleEditEvidenceChange = (e) => {
        const { name, value } = e.target
        setEditEvidenceForm(prev => ({ ...prev, [name]: value }))
    }

    const handleEditEvidenceSubmit = async (e) => {
        e.preventDefault()
        if (!editingEvidence) return

        try {
            const payload = {
                name: editEvidenceForm.name?.trim(),
                documentNumber: editEvidenceForm.documentNumber?.trim() || undefined,
                description: editEvidenceForm.description?.trim() || undefined,
                status: editEvidenceForm.status
            }

            await apiMethods.evidences.update(editingEvidence._id || editingEvidence.id, payload)
            toast.success('Cập nhật minh chứng thành công')
            setShowEditEvidenceModal(false)
            setEditingEvidence(null)
            await fetchTreeData()
        } catch (error) {
            console.error('Update evidence error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi cập nhật minh chứng')
        }
    }

    const handleDeleteEntity = async (type, entity) => {
        if (!entity) return

        const entityId = entity._id || entity.id
        if (!entityId) {
            toast.error('Không tìm thấy ID để xóa')
            return
        }

        const label = type === 'standard'
            ? 'Tiêu chuẩn'
            : (type === 'criteria' ? 'Tiêu chí' : 'Minh chứng')

        if (type === 'standard') {
            const isStandardInUse = Boolean(
                (Array.isArray(entity.criteria) && entity.criteria.length > 0) ||
                entity.hasEvidence ||
                entity.isInUse ||
                entity.canDelete === false
            )
            if (isStandardInUse) {
                toast.error('Không thể xóa tiêu chuẩn đang được sử dụng')
                return
            }
        } else if (type === 'criteria') {
            const isCriteriaInUse = Boolean(
                (Array.isArray(entity.evidences) && entity.evidences.length > 0) ||
                entity.hasEvidence ||
                entity.isInUse ||
                entity.canDelete === false
            )
            if (isCriteriaInUse) {
                toast.error('Không thể xóa tiêu chí đang được sử dụng')
                return
            }
        }

        const code = entity.code ? ` ${entity.code}` : ''
        const name = entity.name ? ` - ${entity.name}` : ''

        const confirmed = await confirmPopup({
            title: `Xác nhận xóa ${label.toLowerCase()}`,
            message: `Bạn có chắc chắn muốn xóa ${label}${code}${name}?`,
            confirmText: 'Xóa',
            cancelText: 'Hủy',
            confirmVariant: 'danger',
        })

        if (!confirmed) return

        try {
            if (type === 'standard') {
                await apiMethods.standards.delete(entityId)
                toast.success('Xóa tiêu chuẩn thành công')
            } else if (type === 'criteria') {
                await apiMethods.criteria.delete(entityId)
                toast.success('Xóa tiêu chí thành công')
            } else if (type === 'evidence') {
                await apiMethods.evidences.delete(entityId)
                toast.success('Xóa minh chứng thành công')
            } else {
                toast.error('Loại dữ liệu không hỗ trợ')
                return
            }

            setSelectedEvidence(null)
            await fetchTreeData()
        } catch (error) {
            console.error(`Delete ${type} error:`, error)
            toast.error(error.response?.data?.message || `Lỗi khi xóa ${label.toLowerCase()}`)
        }
    }

    const handleWriteReportClick = ({ reportType, standardId, criteriaId, programId }) => {
        const query = {
            reportType,
            standardId,
            programId,
        }

        if (selectedProgramSubCycleId) {
            query.programSubCycleId = selectedProgramSubCycleId
        }

        if (criteriaId) {
            query.criteriaId = criteriaId
        }

        query.returnUrl = router.asPath

        router.push({
            pathname: '/reports/create',
            query,
        })
    }

    const canManageAll = canManageAllFromRoles

    const canWriteReport = async (reportType, standardId, criteriaId = null) => {
        return await canWriteReportAPI(reportType, selectedAcademicYearId || academicYearId, standardId, criteriaId)
    }

    const checkCanEditStandard = async (standardId) => {
        if (canManageAll) return true
        try {
            return await userPermissions.canEditStandard(standardId)
        } catch (e) {
            return false
        }
    }

    const checkCanEditCriteria = async (criteriaId) => {
        if (canManageAll) return true
        try {
            return await userPermissions.canEditCriteria(criteriaId)
        } catch (e) {
            return false
        }
    }

    const checkCanUploadEvidence = async (criteriaId) => {
        if (canManageAll) return true
        try {
            return await userPermissions.canUploadEvidence(criteriaId)
        } catch (e) {
            return false
        }
    }

    const checkCanAssignReporters = async (standardId, criteriaId) => {
        if (canManageAll) return true
        try {
            return await userPermissions.canAssignReporters(standardId, criteriaId)
        } catch (e) {
            return false
        }
    }

    return (
        <div className="space-y-6">
            <EvidenceTreeHeader
                onBack={() => router.push('/evidence-management')}

                onDownloadTemplate={downloadTemplate}
                onImport={handleImport}
                importMode={importMode}
                onImportModeChange={setImportMode}
                onExport={handleExport}
                onAssignTDG={() => {

                    const firstStandard = treeData[0]

                    if (!firstStandard) {
                        toast.error('Không tìm thấy Tiêu chuẩn nào trong Chuyên đề hiện tại. Vui lòng tạo Tiêu chuẩn trước.')
                        return
                    }

                    handleAssignClick('tdg', {
                        id: selectedProgram,
                        code: 'TĐG',
                        name: 'Báo cáo Tự đánh giá',
                        standardId: firstStandard.id,
                        criteriaId: null
                    }, 'overall_tdg')
                }}
                loading={loading}
                selectedProgram={selectedProgram}
                selectedAcademicYearId={selectedAcademicYearId}
                selectedProgramSubCycleId={selectedProgramSubCycleId}
                userRole={effectiveUserRole}
                userRoles={userRoles}
                canManageAll={canManageAll}
                hasWritePermission={hasWritePermission}
            />

            {/* Bảng Đề xuất Tiêu chuẩn & Tiêu chí từ Trợ lý AI */}
            {aiProposal && (
                <AiProposalBanner
                    proposal={aiProposal}
                    contextData={{
                        programId: selectedProgram,
                        academicYearId: selectedAcademicYearId,
                        programSubCycleId: selectedProgramSubCycleId
                    }}
                    onApproveSuccess={() => {
                        setAiProposal(null)
                        fetchTreeData()
                        fetchFullStandardList()
                    }}
                    onDiscard={() => {
                        setAiProposal(null)
                    }}
                />
            )}

            <EvidenceTreeStatistics
                statistics={statistics}
                selectedProgram={selectedProgram}
                programs={programs}
                onProgramChange={setSelectedProgram}
                selectedAcademicYearId={selectedAcademicYearId}
                academicYears={academicYears}
                onAcademicYearChange={setSelectedAcademicYearId}
                selectedProgramSubCycleId={selectedProgramSubCycleId}
                programSubCycles={programSubCycles}
                onProgramSubCycleChange={setSelectedProgramSubCycleId}
                programLocked={programLocked}
            />

            <div className="grid grid-cols-12 gap-6">
                <div className={`${selectedEvidence ? 'col-span-12 lg:col-span-7' : 'col-span-12'} transition-all duration-300`}>
                    <EvidenceTreeMain
                        treeData={treeData}

                        loading={loading}
                        expandedNodes={expandedNodes}
                        onToggleNode={toggleNode}
                        onExpandAll={expandAll}
                        onCollapseAll={collapseAll}
                        onSelectEvidence={setSelectedEvidence}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        userRole={effectiveUserRole}
                        userRoles={userRoles}
                        canManageAll={canManageAll}

                        canWriteReport={canWriteReport}
                        canEditStandard={checkCanEditStandard}
                        canEditCriteria={checkCanEditCriteria}
                        canUploadEvidence={checkCanUploadEvidence}
                        canAssignReporters={checkCanAssignReporters}
                        onAssignClick={handleAssignClick}
                        onWriteReportClick={handleWriteReportClick}
                        selectedProgram={selectedProgram}

                        onViewStandard={handleOpenStandardModal}
                        onEditStandard={(std) => handleOpenStandardModal(std, false)}

                        onViewCriteria={(crit, std) => handleOpenCriteriaModal(crit, std, true)}
                        onEditCriteria={(crit, std) => handleOpenCriteriaModal(crit, std, false)}

                        onViewEvidence={handleViewEvidenceDetail}
                        onEditEvidence={handleOpenEditEvidence}

                        onDeleteStandard={(std) => handleDeleteEntity('standard', std)}
                        onDeleteCriteria={(crit) => handleDeleteEntity('criteria', crit)}
                        onDeleteEvidence={(ev) => handleDeleteEntity('evidence', ev)}
                    />
                </div>

                {selectedEvidence && (
                    <div className="col-span-12 lg:col-span-5">
                        <EvidenceTreeTaskForm
                            showAssignModal={false}
                            assignTarget={null}
                            selectedEvidence={selectedEvidence}
                            onCloseFileManager={() => setSelectedEvidence(null)}
                            onFileUpload={handleFileUpload}
                            onClose={() => setShowAssignModal(false)}
                            onSubmit={handleAssignSubmit}
                        />
                    </div>
                )}
            </div>

            <EvidenceTreeTaskForm
                showAssignModal={showAssignModal}
                assignTarget={assignTarget}
                assignReportType={assignReportType}
                onClose={() => setShowAssignModal(false)}
                onSubmit={handleAssignSubmit}
                onCloseFileManager={() => setSelectedEvidence(null)}
            />

            {showEditEvidenceModal && editingEvidence && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col border border-gray-200 dark:border-white/30 animate-in zoom-in-95 duration-200 my-8">
                        {/* Header với gradient màu xanh da trời */}
                        <div className="bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 p-6 shrink-0 border-b border-transparent dark:border-white/20">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4 min-w-0">
                                    <div className="w-12 h-12 shrink-0 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-inner">
                                        <FileText className="w-6 h-6 text-white" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-xl font-bold text-white truncate" title={`Chỉnh sửa minh chứng: ${editingEvidence.code}`}>
                                            Chỉnh sửa minh chứng
                                        </h2>
                                        <p className="text-sky-100 text-sm mt-0.5 truncate">
                                            Mã: <span className="font-semibold text-white">{editingEvidence.code}</span>
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditEvidenceModal(false)
                                        setEditingEvidence(null)
                                    }}
                                    className="w-10 h-10 shrink-0 bg-white/20 text-white backdrop-blur-sm rounded-xl hover:bg-white/30 transition-all flex items-center justify-center cursor-pointer ml-3"
                                    title="Đóng"
                                >
                                    <X size={22} />
                                </button>
                            </div>
                        </div>

                        {/* Form Body */}
                        <form onSubmit={handleEditEvidenceSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 custom-scrollbar">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                    Tên minh chứng <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={editEvidenceForm.name}
                                    onChange={handleEditEvidenceChange}
                                    required
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                        Số hiệu văn bản
                                    </label>
                                    <input
                                        type="text"
                                        name="documentNumber"
                                        value={editEvidenceForm.documentNumber}
                                        onChange={handleEditEvidenceChange}
                                        placeholder="Nhập số hiệu..."
                                        className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                        Trạng thái <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        name="status"
                                        value={editEvidenceForm.status}
                                        onChange={handleEditEvidenceChange}
                                        className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 transition-all cursor-pointer"
                                    >
                                        <option value="new">Tạo mới</option>
                                        <option value="in_progress">Đang thực hiện</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                    Mô tả
                                </label>
                                <textarea
                                    name="description"
                                    value={editEvidenceForm.description}
                                    onChange={handleEditEvidenceChange}
                                    placeholder="Nhập mô tả minh chứng..."
                                    rows={3}
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 text-sm resize-none bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 transition-all"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditEvidenceModal(false)
                                        setEditingEvidence(null)
                                    }}
                                    className="px-5 py-2.5 border-2 border-gray-300 dark:border-slate-600 rounded-xl text-sm font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all cursor-pointer"
                                >
                                    Lưu thay đổi
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {currentStandard && (
                <Suspense fallback={
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-slate-900 rounded-xl p-8">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    </div>
                }>
                    <StandardModal
                        standard={currentStandard}
                        programs={programs}
                        currentProgramId={selectedProgram}
                        programSubCycles={programSubCycles}
                        currentProgramSubCycleId={selectedProgramSubCycleId}
                        academicYearId={selectedAcademicYearId || academicYearId}
                        onClose={() => setCurrentStandard(null)}
                        onSuccess={() => {
                            setCurrentStandard(null)
                            fetchTreeData()
                            fetchFullStandardList()
                        }}
                    />
                </Suspense>
            )}

            {currentCriteria && (
                <Suspense fallback={
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-slate-900 rounded-xl p-8">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    </div>
                }>
                    <CriteriaModal
                        criteria={currentCriteria}
                        standards={standards}
                        programs={programs}
                        academicYearId={selectedAcademicYearId || academicYearId}
                        onClose={() => setCurrentCriteria(null)}
                        onSuccess={() => {
                            setCurrentCriteria(null)
                            fetchTreeData()
                        }}
                    />
                </Suspense>
            )}

            {importSummary && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full mx-4 p-6 border border-blue-200 dark:border-blue-500/30">
                        <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300 mb-4">Kết quả import minh chứng</h3>

                        <div className="overflow-hidden rounded-xl border border-blue-100 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10">
                            <table
                                className="w-full border-collapse bg-blue-50 text-sm text-blue-900 dark:bg-blue-500/10 dark:text-blue-200"
                                style={{ borderCollapse: 'collapse', borderSpacing: 0 }}
                            >
                                <thead className="bg-blue-50 dark:bg-blue-500/10">
                                    <tr>
                                        <th className="px-4 py-2 text-left font-semibold w-16">STT</th>
                                        <th className="px-4 py-2 text-left font-semibold">Nội dung</th>
                                        <th className="px-4 py-2 text-right font-semibold w-32">Số lượng</th>
                                    </tr>
                                </thead>

                                <tbody className="bg-blue-50 dark:bg-blue-500/10">
                                    <tr className="border-t border-blue-100 dark:border-blue-500/20">
                                        <td className="px-4 py-2">1</td>
                                        <td className="px-4 py-2">Tiêu chuẩn import thành công</td>
                                        <td className="px-4 py-2 text-right">{importSummary.standardsSuccess ?? 0}</td>
                                    </tr>
                                    <tr className="border-t border-blue-100 dark:border-blue-500/20">
                                        <td className="px-4 py-2">2</td>
                                        <td className="px-4 py-2">Tiêu chuẩn import thất bại</td>
                                        <td className="px-4 py-2 text-right">{importSummary.standardsFailed ?? 0}</td>
                                    </tr>
                                    <tr className="border-t border-blue-100 dark:border-blue-500/20">
                                        <td className="px-4 py-2">3</td>
                                        <td className="px-4 py-2">Tiêu chí import thành công</td>
                                        <td className="px-4 py-2 text-right">{importSummary.criteriaSuccess ?? 0}</td>
                                    </tr>
                                    <tr className="border-t border-blue-100 dark:border-blue-500/20">
                                        <td className="px-4 py-2">4</td>
                                        <td className="px-4 py-2">Tiêu chí import thất bại</td>
                                        <td className="px-4 py-2 text-right">{importSummary.criteriaFailed ?? 0}</td>
                                    </tr>
                                    <tr className="border-t border-blue-100 dark:border-blue-500/20">
                                        <td className="px-4 py-2">5</td>
                                        <td className="px-4 py-2">Minh chứng import thành công</td>
                                        <td className="px-4 py-2 text-right">{importSummary.evidencesSuccess ?? 0}</td>
                                    </tr>
                                    <tr className="border-t border-blue-100 dark:border-blue-500/20">
                                        <td className="px-4 py-2">6</td>
                                        <td className="px-4 py-2">Minh chứng import thất bại</td>
                                        <td className="px-4 py-2 text-right">{importSummary.evidencesFailed ?? 0}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-4 text-xs text-gray-600 dark:text-slate-400">
                            <p className="font-semibold mb-1">Một số loại lỗi có thể xảy ra:</p>
                            <ul className="list-disc list-inside space-y-0.5">
                                <li>Sai cấu hình mã minh chứng (không đúng dạng Hn.ab.cd.ef)</li>
                                <li>Không tìm thấy mã tiêu chuẩn / tiêu chí tương ứng trong hệ thống</li>
                                <li>Trùng mã minh chứng đã tồn tại trong Chu kỳ Đánh giá</li>
                                <li>Thiếu tên tiêu chuẩn / tiêu chí / minh chứng để tạo mới</li>
                            </ul>
                        </div>

                        <div className="mt-6 flex justify-between items-center">
                            {Array.isArray(importErrors) && importErrors.length > 0 && (
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            if (!XLSX) {
                                                await loadXLSX()
                                            }

                                            const header = ['STT', 'Dòng Excel', 'Mã', 'Loại', 'Thông báo lỗi']
                                            const rows = importErrors.map((err, index) => [
                                                index + 1,
                                                err.row ?? '',
                                                err.code ?? '',
                                                err.entityType ?? '',
                                                err.message ?? '',
                                            ])

                                            const ws = XLSX.utils.aoa_to_sheet([header, ...rows])
                                            const wb = XLSX.utils.book_new()
                                            XLSX.utils.book_append_sheet(wb, ws, 'Loi import')
                                            XLSX.writeFile(wb, 'chi-tiet-loi-import-minh-chung.xlsx')
                                        } catch (error) {
                                            console.error('Export import errors error:', error)
                                            toast.error('Không thể xuất file lỗi import')
                                        }
                                    }}
                                    className="inline-flex items-center px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-500/10 text-blue-800 dark:text-blue-300 text-xs font-medium hover:bg-blue-200 dark:hover:bg-blue-500/20 border border-blue-300 dark:border-blue-500/30"
                                >
                                    Tải file Excel lỗi
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => {
                                    setImportSummary(null)
                                    setImportErrors([])
                                }}
                                className="inline-flex items-center px-5 py-2.5 rounded-full bg-emerald-600 text-white text-sm font-medium shadow hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                            >
                                OK
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    )
}