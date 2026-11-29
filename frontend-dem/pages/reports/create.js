import { useState, useEffect, useRef, useCallback, useMemo } from 'react'

import { createPortal } from 'react-dom'

import { useRouter } from 'next/router'

import { useAuth } from '../../contexts/AuthContext'

import Layout from '../../components/common/Layout'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'

import TinyMCEEditor from '../../components/reports/TinyMCE'

import ReportEvidencePicker from '../../components/reports/ReportEvidencePicker'

import EvidenceViewer from '../../components/reports/EvidenceViewer'

import ReportSelectionModal from '../../components/reports/ReportSelectionModal'

import toast from 'react-hot-toast'
import { confirmModal } from '../../components/common/ConfirmModal'

import {

    FileText, Save, ArrowLeft, Eye, BookOpen,

    Layers, Hash, FileType, AlignLeft, Tag, X, AlertCircle,

    RefreshCw, Plus, FilePlus, Lock, Check, Maximize2, Minimize2,

    ChevronDown, Upload, File, Sparkles

} from 'lucide-react'



import reportService from '../../services/reportService'

import { apiMethods } from '../../services/api'



import { default as BaseLayout } from '../../components/common/Layout'

import NewEvidenceModal from '../../components/reports/NewEvidenceModal'

import { getLocalStorage } from '../../utils/helpers'

import { setSelectedAcademicYear as setSelectedAcademicYearHeader } from '../../utils/academicYear'



const getReportTypeLabel = (type) => {

    const typeMap = {

        'criteria': 'Báo cáo tiêu chí',

        'standard': 'Báo cáo tiêu chuẩn',

        'overall_tdg': 'Báo cáo tổng hợp TĐG',

        'survey': 'Báo cáo khảo sát',

    }

    return typeMap[type] || type

}



function RoundedSelect({ value, onChange, options, error, placeholder, getLabel, disabled, onOpen }) {

    const [open, setOpen] = useState(false)

    const containerRef = useRef(null)

    const buttonRef = useRef(null)

    const dropdownRef = useRef(null)

    const [dropdownRect, setDropdownRect] = useState(null)



    useEffect(() => {

        const handleClickOutside = (event) => {
            const target = event.target
            if (containerRef.current && containerRef.current.contains(target)) return
            if (dropdownRef.current && dropdownRef.current.contains(target)) return
            setOpen(false)
        }

        document.addEventListener('mousedown', handleClickOutside)

        return () => document.removeEventListener('mousedown', handleClickOutside)

    }, [])

    useEffect(() => {
        if (!open) return

        const updateRect = () => {
            const el = buttonRef.current
            if (!el || typeof el.getBoundingClientRect !== 'function') return
            const r = el.getBoundingClientRect()
            setDropdownRect({ left: r.left, top: r.bottom, width: r.width })
        }

        updateRect()

        window.addEventListener('scroll', updateRect, true)
        window.addEventListener('resize', updateRect)
        return () => {
            window.removeEventListener('scroll', updateRect, true)
            window.removeEventListener('resize', updateRect)
        }
    }, [open])



    const labelFn = getLabel || ((o) => o.name)

    const selected = options.find(o => o._id === value)



    const handleSelect = (id) => {

        if (disabled) return

        onChange(id)

        setOpen(false)



    }



    return (

        <div className="relative" ref={containerRef}>

            <button

                ref={buttonRef}

                type="button"

                onClick={() => {

                    if (disabled) return

                    setOpen((prev) => {

                        const next = !prev

                        if (next && typeof onOpen === 'function') {

                            onOpen()

                        }

                        return next

                    })

                }}

                disabled={disabled}

                className={`w-full px-4 py-3 border rounded-xl text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-900 ${

                    disabled

                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed dark:border-white/20 dark:bg-slate-800 dark:text-slate-400'

                        : error

                            ? 'border-red-300 bg-red-50 dark:border-red-400/40 dark:bg-red-500/10'

                            : 'border-gray-200 dark:border-white/20'

                }`}

            >

                <span className={`flex-1 min-w-0 pr-2 truncate ${selected ? 'text-gray-900 dark:text-slate-100' : 'text-gray-400 dark:text-slate-400'}`}>

                    {selected ? labelFn(selected) : (placeholder || 'Chọn nhiệm vụ')}

                </span>

                <ChevronDown className="ml-2 w-4 h-4 text-gray-400 dark:text-slate-400 flex-shrink-0" />

            </button>



            {open && !disabled && (

                typeof document !== 'undefined' && dropdownRect

                    ? createPortal(

                        <div
                            ref={dropdownRef}
                            className="fixed z-[10050] bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-white/20 max-h-60 overflow-auto"
                            style={{ left: dropdownRect.left, top: dropdownRect.top + 8, width: dropdownRect.width }}
                        >
                            {options.map(option => (
                                <div
                                    key={option._id}
                                    onClick={() => handleSelect(option._id)}
                                    className={`px-4 py-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-white/10 transition-all text-sm ${
                                        option._id === value ? 'bg-blue-50 text-blue-700 dark:bg-white/10 dark:text-slate-100' : 'text-gray-700 dark:text-slate-200'
                                    }`}
                                >
                                    {labelFn(option)}
                                </div>
                            ))}
                        </div>,
                        document.body
                    )

                    : (

                        <div className="absolute z-[10003] mt-2 w-full bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-white/20 max-h-60 overflow-auto">
                            {options.map(option => (
                                <div
                                    key={option._id}
                                    onClick={() => handleSelect(option._id)}
                                    className={`px-4 py-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-white/10 transition-all text-sm ${
                                        option._id === value ? 'bg-blue-50 text-blue-700 dark:bg-white/10 dark:text-slate-100' : 'text-gray-700 dark:text-slate-200'
                                    }`}
                                >
                                    {labelFn(option)}
                                </div>
                            ))}
                        </div>

                    )

            )}

        </div>

    )

}



export default function CreateReportPage() {

    const { user, isLoading } = useAuth()

    const router = useRouter()

    const editorRef = useRef(null)

    const isAutoUpdatingContentRef = useRef(false)



    const [textPreviewModal, setTextPreviewModal] = useState({ open: false, title: '', content: '' })



    const openTextPreview = (title, content) => {

        const t = String(title || '').trim()

        const c = String(content || '').trim()

        if (!c) return

        setTextPreviewModal({ open: true, title: t || 'Xem chi tiết', content: c })

    }



    const escapeHtml = (unsafe) => {

        if (unsafe === null || unsafe === undefined) return ''

        return String(unsafe)

            .replace(/&/g, '&amp;')

            .replace(/</g, '&lt;')

            .replace(/>/g, '&gt;')

            .replace(/"/g, '&quot;')

            .replace(/'/g, '&#039;')

    }



    const stripCriteriaEvalHintsFromContent = (html) => {

        if (typeof document === 'undefined') return String(html || '')

        const wrapper = document.createElement('div')

        wrapper.innerHTML = String(html || '')

        wrapper.querySelectorAll('[data-criteria-hint="true"]').forEach((el) => el.remove())

        return wrapper.innerHTML

    }



    const normalizeCriteriaAnswerIndent = (html) => {

        if (typeof document === 'undefined') return String(html || '')

        const wrapper = document.createElement('div')

        wrapper.innerHTML = String(html || '')



        wrapper.querySelectorAll('[data-criteria-answer="true"]').forEach((el) => {

            if (!el || !el.style) return

            el.style.marginLeft = '0px'

            el.style.paddingLeft = '0px'

            el.style.textIndent = '0px'



            const margin = el.style.margin || ''

            if (margin && /18pt/i.test(margin)) {

                el.style.margin = '0 0 12px 0'

            }

        })



        return wrapper.innerHTML

    }



    const formatMultilineTextAsHtml = (text) => {

        const raw = String(text || '')

        const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)

        const isNumberedList = lines.length > 0 && lines.every(l => /^\d+\s*[\.|\)]\s+/.test(l))



        if (isNumberedList) {

            const items = lines

                .map(l => l.replace(/^\d+\s*[\.|\)]\s+/, ''))

                .map(l => `<li>${escapeHtml(l)}</li>`)

                .join('')

            return `<ol style="margin:0 0 10px 18pt; padding-left:0;">${items}</ol>`

        }



        const paragraphs = raw

            .split(/\r?\n\s*\r?\n/)

            .map(p => p.trim())

            .filter(Boolean)



        const blocks = paragraphs

            .map(p => {

                const hint = `<div data-criteria-hint=\"true\" data-mce-contenteditable=\"false\" contenteditable=\"false\" style=\"margin:0 0 6px 0; color:#6b7280; font-style:italic;\">${escapeHtml(p).replace(/\r?\n/g, '<br />')}</div>`

                const answer = `<p data-criteria-answer=\"true\" style=\"margin:0 0 12px 0; min-height:28px; color:#111827; font-style:normal;\"><br /></p>`

                return `${hint}${answer}`

            })

            .join('')



        return blocks

    }



    const buildCriteriaEvalBlockHtml = (detail) => {

        const parts = []



        parts.push(`<p data-criteria-hint="true" data-mce-contenteditable="false" contenteditable="false" style="margin:0 0 10px 0; color:#6b7280; font-style:italic;">Tiêu chí đánh giá</p>`)



        if (detail?.requirements) {

            const raw = String(detail.requirements || '')

            const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)

            const isNumberedList = lines.length > 0 && lines.every(l => /^\d+\s*[\.|\)]\s+/.test(l))



            if (isNumberedList) {

                const blocks = lines

                    .map((l, idx) => {

                        const item = l.replace(/^\d+\s*[\.|\)]\s+/, '')

                        const hint = (

                            `<div data-criteria-hint=\"true\" data-mce-contenteditable=\"false\" contenteditable=\"false\" ` +

                            `style=\"margin:0 0 6px 0; color:#6b7280; font-style:italic;\">` +

                            `<span style=\"display:inline-block; width:16pt;\">${idx + 1}.</span>` +

                            `${escapeHtml(item)}` +

                            `</div>`

                        )

                        const answer = (

                            `<p data-criteria-answer=\"true\" style=\"margin:0 0 12px 0; min-height:28px; color:#111827; font-style:normal;\"><br /></p>`

                        )

                        return `${hint}${answer}`

                    })

                    .join('')



                parts.push(blocks)

            } else {

                const paragraphs = raw

                    .split(/\r?\n\s*\r?\n/)

                    .map(p => p.trim())

                    .filter(Boolean)



                const blocks = paragraphs

                    .map(p => {

                        const hint = `<div data-criteria-hint=\"true\" data-mce-contenteditable=\"false\" contenteditable=\"false\" style=\"margin:0 0 6px 0; color:#6b7280; font-style:italic;\">${escapeHtml(p).replace(/\r?\n/g, '<br />')}</div>`

                        const answer = `<p data-criteria-answer=\"true\" style=\"margin:0 0 12px 0; min-height:28px; color:#111827; font-style:normal;\"><br /></p>`

                        return `${hint}${answer}`

                    })

                    .join('')



                parts.push(blocks)

            }

        }



        if (detail?.guidelines) {

            parts.push(`<p data-criteria-hint="true" data-mce-contenteditable="false" contenteditable="false" style="margin:10px 0 6px 0; color:#6b7280; font-style:italic;">Hướng dẫn</p>`)

            parts.push(`<div data-criteria-hint="true" data-mce-contenteditable="false" contenteditable="false" style="color:#6b7280; font-style:italic;">${formatMultilineTextAsHtml(detail.guidelines)}</div>`)

        }



        if (Array.isArray(detail?.indicators) && detail.indicators.length > 0) {

            const items = detail.indicators

                .map(ind => {

                    const name = escapeHtml(ind?.name || '')

                    const desc = ind?.description ? `<br /><span>${escapeHtml(ind.description)}</span>` : ''

                    return `<li>${name}${desc}</li>`

                })

                .join('')



            parts.push(`<p style="margin:10px 0 6px 0; color:#6b7280; font-style:italic;">Chỉ số</p>`)

            parts.push(`<ul style="margin:0 0 10px 18pt; padding-left:0;">${items}</ul>`)

        }



        if (!detail?.requirements && !detail?.guidelines && (!Array.isArray(detail?.indicators) || detail.indicators.length === 0)) {

            parts.push('<p><em>Chưa có tiêu chí đánh giá cho tiêu chí này.</em></p>')

        }



        return (

            `<div data-criteria-eval="true" data-criteria-id="${escapeHtml(detail?._id || '')}" style="margin:0 0 12px 0;">` +

            parts.join('') +

            `</div>`

        )

    }



    const removeCriteriaEvalBlockFromContent = (html) => {

        const current = String(html || '')

        const markerRe = /<div[^>]*data-criteria-eval="true"[^>]*>[\s\S]*?<\/div>(<p><br\s*\/?><\/p>)?/ig

        return current.replace(markerRe, '')

    }



    const upsertCriteriaEvalBlockIntoContent = (html, detail) => {

        const current = String(html || '')

        const block = buildCriteriaEvalBlockHtml(detail)

        const markerRe = /<div[^>]*data-criteria-eval="true"[^>]*>[\s\S]*?<\/div>/i

        const openTagRe = /<div[^>]*data-criteria-eval="true"[^>]*>/i



        if (markerRe.test(current)) {

            const openTag = current.match(openTagRe)?.[0] || ''

            const existingId = openTag.match(/data-criteria-id="([^"]*)"/i)?.[1] || ''

            const nextId = String(detail?._id || '')



            if (existingId && nextId && existingId === nextId) {

                const hasAnswerPlaceholders = /data-criteria-answer="true"/i.test(current)

                if (hasAnswerPlaceholders) {

                    const hasLockedWrapper = /contenteditable="false"/i.test(openTag) || /data-mce-contenteditable="false"/i.test(openTag)

                    const normalized = normalizeCriteriaAnswerIndent(current)

                    if (!hasLockedWrapper) return normalized



                    const unlockedOpenTag = `<div data-criteria-eval="true" data-criteria-id="${escapeHtml(nextId)}" style="margin:0 0 12px 0;">`

                    return normalized.replace(openTagRe, unlockedOpenTag)

                }



                return current.replace(markerRe, block)

            }

            return current.replace(markerRe, block)

        }



        if (!current.trim() || current.trim() === '<p><br></p>' || current.trim() === '<p><br /></p>') {

            return `${block}<p><br></p>`

        }



        return `${block}<p><br></p>${current}`

    }



    const [loading, setLoading] = useState(false)

    const [submitting, setSubmitting] = useState(false)

    const [message, setMessage] = useState({ type: '', text: '' })



    const [programs, setPrograms] = useState([])

    const [academicYears, setAcademicYears] = useState([])

    const [loadingAcademicYears, setLoadingAcademicYears] = useState(false)

    const [standards, setStandards] = useState([])

    const [criteria, setCriteria] = useState([])

    const [programSubCycles, setProgramSubCycles] = useState([])

    const [loadingProgramSubCycles, setLoadingProgramSubCycles] = useState(false)

    const [selectedAcademicYearId, setSelectedAcademicYearId] = useState('')

    const [isFromContext, setIsFromContext] = useState(false)

    const [showReportSelectionModal, setShowReportSelectionModal] = useState(false)

    const [hasHandledInitialModal, setHasHandledInitialModal] = useState(false)

    const [showCriteriaReportPicker, setShowCriteriaReportPicker] = useState(false)



    const [criteriaDetail, setCriteriaDetail] = useState(null)

    const [loadingCriteriaDetail, setLoadingCriteriaDetail] = useState(false)



    const [isContentDirty, setIsContentDirty] = useState(false)

    const [isFullscreen, setIsFullscreen] = useState(false)

    const [hideCriteriaEval, setHideCriteriaEval] = useState(false)

    const [isDataLoaded, setIsDataLoaded] = useState(false)

    const [isLocked, setIsLocked] = useState({})

    const [linkedCriteriaReports, setLinkedCriteriaReports] = useState([])



    const [showTaskSubmissionModal, setShowTaskSubmissionModal] = useState(false);

    const [taskSubmissionContext, setTaskSubmissionContext] = useState(null);



    const [assignedTasks, setAssignedTasks] = useState([])

    const [loadingAssignedTasks, setLoadingAssignedTasks] = useState(false)



    const [showNewEvidenceModal, setShowNewEvidenceModal] = useState(false)
    const [evidenceRefreshKey, setEvidenceRefreshKey] = useState(0)

    const [showEvidenceViewer, setShowEvidenceViewer] = useState(false)

    const [selectedEvidenceId, setSelectedEvidenceId] = useState(null)



    const [showTemplatePicker, setShowTemplatePicker] = useState(false)

    const [templates, setTemplates] = useState([])

    const [loadingTemplates, setLoadingTemplates] = useState(false)



    const [attachedFile, setAttachedFile] = useState(null)



    const [contextData, setContextData] = useState({

        programId: null,

        programSubCycleId: null,

        standardId: null,

        criteriaId: null,

        type: 'criteria',

        taskId: null

    })



    const [formData, setFormData] = useState({

        title: '',

        type: 'criteria',

        programId: '',

        programSubCycleId: '',

        standardId: '',

        criteriaId: '',

        content: '',

        summary: '',

        keywords: [],



        taskId: null

    })



    const [formErrors, setFormErrors] = useState({})

    const [keywordInput, setKeywordInput] = useState('')



    const breadcrumbItems = [

        { name: 'Báo cáo', icon: FileText, path: '/reports/reports' },

        { name: 'Tạo báo cáo mới', icon: Plus }

    ]



    const fetchInitialData = async () => {

        try {

            setLoading(true)

            const [programsRes] = await Promise.all([

                apiMethods.programs.getAll(),

            ])

            setPrograms(programsRes.data.data.programs || [])

        } catch (error) {

            console.error('Fetch initial data error:', error)

            setMessage({ type: 'error', text: 'Lỗi tải dữ liệu ban đầu' })

        } finally {

            setLoading(false)



        }

    }



    const fetchAcademicYearsByProgram = async (programId) => {

        if (!programId) {

            setAcademicYears([])

            setSelectedAcademicYearId('')

            return

        }



        try {

            setLoadingAcademicYears(true)

            const res = await apiMethods.academicYears.getByProgram(programId)

            const list = res?.data?.success

                ? (Array.isArray(res.data.data) ? res.data.data : [])

                : []



            setAcademicYears(list)



            const stored = getLocalStorage('selected_academic_year')

            const storedId = stored?._id || stored?.id || ''



            const preferredId = String(selectedAcademicYearId || storedId || '')

            const preferred = preferredId && list.find((y) => String(y?._id || y?.id) === preferredId)



            if (preferred) {

                setSelectedAcademicYearId(String(preferred?._id || preferred?.id))

                setSelectedAcademicYearHeader(preferred)

                return

            }



            if (list.length > 0) {

                const first = list[0]

                const firstId = first?._id || first?.id

                if (firstId) {

                    setSelectedAcademicYearId(String(firstId))

                    setSelectedAcademicYearHeader(first)

                }

            }

        } catch (e) {

            console.error('Fetch academic years by program error:', e)

            setAcademicYears([])

        } finally {

            setLoadingAcademicYears(false)

        }

    }



    const fetchStandards = async () => {

        if (!formData.programId) return

        try {

            const params = {

                programId: formData.programId,

                status: 'active'

            }

            if (formData.programSubCycleId) {

                params.programSubCycleId = formData.programSubCycleId

            }

            const response = await apiMethods.standards.getAll(params)

            const standardsData = response.data?.data?.standards || response.data?.data || []

            setStandards(Array.isArray(standardsData) ? standardsData : [])

        } catch (error) {

            console.error('Fetch standards error:', error)



            const serverMsg = error?.response?.data?.message

            const status = error?.response?.status

            if (status === 403 && serverMsg) {

                setMessage({ type: 'error', text: serverMsg })

            } else {

                setMessage({ type: 'error', text: serverMsg || 'Lỗi khi tải danh sách tiêu chuẩn' })

            }

            setStandards([])

        }

    }



    const fetchCriteria = async () => {

        if (!formData.standardId) return

        try {

            const params = {

                standardId: formData.standardId,

                status: 'active'

            }

            if (formData.programId) {

                params.programId = formData.programId

            }

            if (formData.programSubCycleId) {

                params.programSubCycleId = formData.programSubCycleId

            }



            const response = await apiMethods.criteria.getAll(params)

            let criteriaData = []

            if (response.data?.data) {



                if (Array.isArray(response.data.data.criterias)) {

                    criteriaData = response.data.data.criterias

                } else if (Array.isArray(response.data.data.criteria)) {

                    criteriaData = response.data.data.criteria

                } else if (Array.isArray(response.data.data)) {

                    criteriaData = response.data.data

                }

            }

            setCriteria(criteriaData)

        } catch (error) {

            console.error('Fetch criteria error:', error)

            const serverMsg = error?.response?.data?.message

            const status = error?.response?.status

            if (status === 403 && serverMsg) {

                setMessage({ type: 'error', text: serverMsg })

            } else if (status === 400 && serverMsg) {

                setMessage({ type: 'error', text: serverMsg })

            } else {

                setMessage({ type: 'error', text: serverMsg || 'Lỗi khi tải danh sách tiêu chí' })

            }

            setCriteria([])

        }

    }



    const fetchProgramSubCycles = async () => {

        if (!formData.programId) {

            setProgramSubCycles([])

            return

        }

        try {

            setLoadingProgramSubCycles(true)

            const params = {

                programId: formData.programId,

                status: 'active'

            }



            const selectedYearId = selectedAcademicYearId || (getLocalStorage('selected_academic_year')?._id || getLocalStorage('selected_academic_year')?.id)

            if (selectedYearId) {

                params.academicYearId = selectedYearId

            }



            const res = await apiMethods.programSubCycles.getAll(params)

            const list = res?.data?.data || res?.data || []

            setProgramSubCycles(Array.isArray(list) ? list : [])

        } catch (error) {

            console.error('Fetch program sub cycles error:', error)

            setProgramSubCycles([])

        } finally {

            setLoadingProgramSubCycles(false)

        }

    }



    const fetchAssignedTasks = async (ensureTaskId) => {

        try {

            setLoadingAssignedTasks(true)



            const params = {

                limit: 200,

                sortBy: 'createdAt',

                sortOrder: 'desc',

            }

            if (formData.type) {
                params.reportType = formData.type
            }

            if (formData.programId) {
                params.programId = formData.programId
            }

            if (formData.programSubCycleId) {
                params.programSubCycleId = formData.programSubCycleId
            }

            if ((formData.type === 'standard' || formData.type === 'criteria') && formData.standardId) {
                params.standardId = formData.standardId
            }

            if (formData.type === 'criteria' && formData.criteriaId) {
                params.criteriaId = formData.criteriaId
            }



            const selectedYearId = selectedAcademicYearId || (getLocalStorage('selected_academic_year')?._id || getLocalStorage('selected_academic_year')?.id)

            if (selectedYearId) {

                params.academicYearId = selectedYearId

            }



            const response = await apiMethods.tasks.getAssignedTasks(params)

            const payload = response?.data

            let list = Array.isArray(payload?.data) ? payload.data : (Array.isArray(payload) ? payload : [])

            list = Array.isArray(list) ? list : []



            const ensuredId = ensureTaskId ? String(ensureTaskId) : ''

            if (ensuredId && !list.some((t) => String(t?._id || t?.id) === ensuredId)) {

                try {

                    const taskRes = await apiMethods.tasks.getById(ensuredId)

                    const taskData = taskRes?.data?.data || taskRes?.data || null

                    if (taskData) {

                        list = [taskData, ...list]

                    }

                } catch (e) {

                    // ignore

                }

            }



            setAssignedTasks(list)

        } catch (error) {

            console.error('Fetch assigned tasks error:', error)

            setAssignedTasks([])

        } finally {

            setLoadingAssignedTasks(false)

        }

    }



    const applyTaskToForm = async (taskId) => {

        const resolvedTaskId = taskId ? String(taskId) : ''

        if (!resolvedTaskId) {

            setFormData((prev) => ({ ...prev, taskId: null }))

            return

        }



        try {

            const response = await apiMethods.tasks.getById(resolvedTaskId)

            const task = response?.data?.data || response?.data || null

            if (!task) return



            const nextTaskId = task?._id || resolvedTaskId

            const nextType = task?.reportType || formData.type

            const nextProgramId = task?.programId?._id || task?.programId || ''

            const nextProgramSubCycleId = task?.programSubCycleId?._id || task?.programSubCycleId || ''

            const nextStandardId = task?.standardId?._id || task?.standardId || ''

            const nextCriteriaId = task?.criteriaId?._id || task?.criteriaId || ''



            setContextData((prev) => ({

                ...prev,

                taskId: nextTaskId,

                type: nextType,

                programId: nextProgramId || prev.programId,

                programSubCycleId: nextProgramSubCycleId || prev.programSubCycleId,

                standardId: nextStandardId || prev.standardId,

                criteriaId: nextCriteriaId || prev.criteriaId,

            }))



            setFormData((prev) => ({

                ...prev,

                taskId: nextTaskId,

                type: nextType,

                programId: nextProgramId,

                programSubCycleId: nextProgramSubCycleId,

                standardId: nextStandardId,

                criteriaId: nextCriteriaId,

                content: '',

            }))



            setIsContentDirty(false)

            if (editorRef.current && editorRef.current.setContent) {

                editorRef.current.setContent('')

            }



            setIsLocked((prev) => ({

                ...prev,

                reportType: true,

                programId: true,

                programSubCycleId: true,

                standardId: Boolean(nextStandardId),

                criteriaId: Boolean(nextCriteriaId),

            }))

        } catch (error) {

            console.error('Apply task to form error:', error)

            toast.error(error?.response?.data?.message || 'Không thể tải chi tiết nhiệm vụ')

        }

    }



    useEffect(() => {

        if (!isLoading && !user) {

            router.replace('/login')

        } else if (user && router.isReady && !isDataLoaded) {

            fetchInitialData()



            const { taskId, reportType, type, standardId, criteriaId, programId, programSubCycleId, forceModal } = router.query

            const normalizedReportType = Array.isArray(reportType) ? reportType[0] : reportType

            const normalizedLegacyType = Array.isArray(type) ? type[0] : type

            const resolvedReportType = normalizedReportType || normalizedLegacyType

            const normalizedProgramId = Array.isArray(programId) ? programId[0] : programId

            const normalizedProgramSubCycleId = Array.isArray(programSubCycleId) ? programSubCycleId[0] : programSubCycleId

            const normalizedStandardId = Array.isArray(standardId) ? standardId[0] : standardId

            const normalizedCriteriaId = Array.isArray(criteriaId) ? criteriaId[0] : criteriaId

            const normalizedForceModal = Array.isArray(forceModal) ? forceModal[0] : forceModal



            const hasReportType = Boolean(resolvedReportType)

            const hasProgramId = Boolean(normalizedProgramId)

            const hasProgramSubCycleId = Boolean(normalizedProgramSubCycleId)

            const hasStandardId = Boolean(normalizedStandardId)

            const hasCriteriaId = Boolean(normalizedCriteriaId)



            if (taskId || hasReportType || hasProgramId || hasProgramSubCycleId || hasStandardId || hasCriteriaId) {

                setIsFromContext(true)



                const newContextData = {

                    taskId: taskId || null,

                    type: resolvedReportType || 'criteria',

                    standardId: normalizedStandardId || '',

                    criteriaId: normalizedCriteriaId || '',

                    programId: normalizedProgramId || '',

                    programSubCycleId: normalizedProgramSubCycleId || ''

                }



                setContextData(newContextData)



                setFormData(prev => ({

                    ...prev,

                    taskId: newContextData.taskId,

                    type: newContextData.type,

                    standardId: newContextData.standardId,

                    criteriaId: newContextData.criteriaId,

                    programId: newContextData.programId,

                    programSubCycleId: newContextData.programSubCycleId,

                }))



                const newIsLocked = {}

                if (hasReportType) {

                    newIsLocked.reportType = true

                }

                if (hasProgramId) {

                    newIsLocked.programId = true

                }

                if (hasProgramSubCycleId) {

                    newIsLocked.programSubCycleId = true

                }

                if (hasStandardId) {

                    newIsLocked.standardId = true

                }

                if (hasCriteriaId) {

                    newIsLocked.criteriaId = true

                }



                setIsLocked(newIsLocked)



                if ((!newContextData.programId || !newContextData.programSubCycleId) && (newContextData.standardId || newContextData.criteriaId)) {

                    (async () => {

                        try {

                            let resolvedProgramId = newContextData.programId

                            let resolvedProgramSubCycleId = newContextData.programSubCycleId

                            let standardIdForLookup = newContextData.standardId



                            if (!standardIdForLookup && newContextData.criteriaId) {

                                const criteriaRes = await apiMethods.criteria.getById(newContextData.criteriaId)

                                const criteriaData = criteriaRes.data?.data || criteriaRes.data

                                standardIdForLookup = criteriaData?.standardId?._id || criteriaData?.standardId || criteriaData?.standard?._id || criteriaData?.standard



                                if (!resolvedProgramSubCycleId) {

                                    resolvedProgramSubCycleId =

                                        criteriaData?.programSubCycleId?._id ||

                                        criteriaData?.programSubCycleId ||

                                        resolvedProgramSubCycleId

                                }

                            }



                            if (standardIdForLookup && (!resolvedProgramId || !resolvedProgramSubCycleId)) {

                                const standardRes = await apiMethods.standards.getById(standardIdForLookup)

                                const standardData = standardRes.data?.data || standardRes.data

                                resolvedProgramId = resolvedProgramId || standardData?.programId?._id || standardData?.programId



                                if (!resolvedProgramSubCycleId) {

                                    resolvedProgramSubCycleId =

                                        standardData?.programSubCycleId?._id ||

                                        standardData?.programSubCycleId ||

                                        resolvedProgramSubCycleId

                                }

                            }



                            if (resolvedProgramId || resolvedProgramSubCycleId) {

                                setContextData(prev => ({

                                    ...prev,

                                    ...(resolvedProgramId ? { programId: resolvedProgramId } : {}),

                                    ...(resolvedProgramSubCycleId ? { programSubCycleId: resolvedProgramSubCycleId } : {}),

                                }))

                                setFormData(prev => ({

                                    ...prev,

                                    ...(resolvedProgramId ? { programId: resolvedProgramId } : {}),

                                    ...(resolvedProgramSubCycleId ? { programSubCycleId: resolvedProgramSubCycleId } : {}),

                                }))

                                setIsLocked(prev => ({

                                    ...prev,

                                    ...(resolvedProgramId ? { programId: true } : {}),

                                    ...(resolvedProgramSubCycleId ? { programSubCycleId: true } : {}),

                                }))

                            }

                        } catch (error) {

                            console.error('Resolve program from context error:', error)

                        }

                    })()

                }



                if (newContextData.taskId) {

                    fetchAssignedTasks(newContextData.taskId);

                    (async () => {

                        try {

                            const taskRes = await apiMethods.tasks.getById(newContextData.taskId)

                            const taskData = taskRes.data?.data || taskRes.data || {}



                            const resolvedProgramId =

                                newContextData.programId ||

                                taskData.programId?._id ||

                                taskData.programId ||

                                ''



                            let resolvedProgramSubCycleId =

                                taskData.programSubCycleId?._id ||

                                taskData.programSubCycleId ||

                                ''



                            if (!resolvedProgramSubCycleId && (newContextData.criteriaId || taskData.criteriaId)) {

                                try {

                                    const criteriaIdForLookup = newContextData.criteriaId || taskData.criteriaId?._id || taskData.criteriaId

                                    if (criteriaIdForLookup) {

                                        const criteriaRes = await apiMethods.criteria.getById(criteriaIdForLookup)

                                        const criteriaData = criteriaRes.data?.data || criteriaRes.data

                                        resolvedProgramSubCycleId =

                                            criteriaData?.programSubCycleId?._id ||

                                            criteriaData?.programSubCycleId ||

                                            resolvedProgramSubCycleId

                                    }

                                } catch (e) {

                                    // ignore

                                }

                            }



                            if (resolvedProgramId || resolvedProgramSubCycleId) {

                                setContextData(prev => ({

                                    ...prev,

                                    programId: resolvedProgramId || prev.programId,

                                    programSubCycleId: resolvedProgramSubCycleId || prev.programSubCycleId,

                                }))



                                setFormData(prev => ({

                                    ...prev,

                                    programId: resolvedProgramId || prev.programId,

                                    programSubCycleId: resolvedProgramSubCycleId || prev.programSubCycleId,

                                }))



                                setIsLocked(prev => ({

                                    ...prev,

                                    ...(resolvedProgramId ? { programId: true } : {}),

                                    ...(resolvedProgramSubCycleId ? { programSubCycleId: true } : {}),

                                }))

                            }

                        } catch (error) {

                            console.error('Resolve program/subcycle from task error:', error)

                        }

                    })()

                }



                if (normalizedForceModal === 'true' && !hasHandledInitialModal) {

                    setShowReportSelectionModal(true)

                }

            }

            setIsDataLoaded(true)

        }

    }, [user, isLoading, router.isReady, isDataLoaded, hasHandledInitialModal])



    useEffect(() => {

        if (!formData.programId) {

            setAcademicYears([])

            setSelectedAcademicYearId('')

            setProgramSubCycles([])

            return

        }

        fetchAcademicYearsByProgram(formData.programId)

    }, [formData.programId])



    useEffect(() => {

        if (formData.programId) {

            fetchProgramSubCycles()

        } else {

            setProgramSubCycles([])

        }

    }, [formData.programId, selectedAcademicYearId])



    useEffect(() => {

        if (formData.programId) {

            fetchStandards()

        } else {

            setStandards([])

            setCriteria([])

        }

    }, [formData.programId, formData.programSubCycleId])



    useEffect(() => {

        if (formData.standardId) {

            fetchCriteria()

        } else {

            setCriteria([])

        }

    }, [formData.standardId, formData.programSubCycleId])



    useEffect(() => {

        const fetchCriteriaDetail = async () => {

            if (formData.type !== 'criteria' || !formData.criteriaId) {

                setCriteriaDetail(null)

                setLoadingCriteriaDetail(false)

                return

            }



            try {

                setCriteriaDetail(null)

                setLoadingCriteriaDetail(true)

                const res = await apiMethods.criteria.getById(formData.criteriaId)

                const data = res.data?.data || res.data

                setCriteriaDetail(data || null)

            } catch (error) {

                console.error('Fetch criteria detail error:', error)

                setCriteriaDetail(null)

            } finally {

                setLoadingCriteriaDetail(false)

            }

        }



        fetchCriteriaDetail()

    }, [formData.type, formData.criteriaId])



    useEffect(() => {

        if (loadingCriteriaDetail) return



        if (formData.type !== 'criteria') {

            const next = removeCriteriaEvalBlockFromContent(formData.content)

            if (next !== formData.content) {

                isAutoUpdatingContentRef.current = true

                setFormData(prev => ({ ...prev, content: next }))

                if (editorRef.current && editorRef.current.setContent) {

                    editorRef.current.setContent(next)

                }

            }

            return

        }



        if (formData.criteriaId && criteriaDetail) {

            const hasEvalBlock = /data-criteria-eval="true"/i.test(String(formData.content || ''))

            if (!hasEvalBlock) {

                const next = upsertCriteriaEvalBlockIntoContent(formData.content, criteriaDetail)

                if (next !== formData.content) {

                    isAutoUpdatingContentRef.current = true

                    setFormData(prev => ({ ...prev, content: next }))

                    if (editorRef.current && editorRef.current.setContent) {

                        editorRef.current.setContent(next)

                    }

                }

            }

        }

    }, [formData.type, formData.criteriaId, criteriaDetail, loadingCriteriaDetail, formData.content])



    const validateForm = () => {

        const errors = {};



        if (!formData.title.trim()) {

            errors.title = 'Tiêu đề báo cáo là bắt buộc';

        }



        if (!formData.programId) {

            errors.programId = 'Chuyên đề là bắt buộc';

        }



        if (

            (formData.type === 'standard' || formData.type === 'criteria') &&

            formData.programId &&

            Array.isArray(programSubCycles) &&

            programSubCycles.length > 0 &&

            !formData.programSubCycleId

        ) {

            errors.programSubCycleId = 'Giai đoạn là bắt buộc';

        }



        if ((formData.type === 'standard' || formData.type === 'criteria') && !formData.standardId) {

            errors.standardId = 'Tiêu chuẩn là bắt buộc';

        }



        if (formData.type === 'criteria' && !formData.criteriaId) {

            errors.criteriaId = 'Tiêu chí là bắt buộc';

        }



        const rawContent = editorRef.current?.getContent?.() || formData.content || '';

        const plainText = formData.type === 'criteria'

            ? stripCriteriaEvalHintsFromContent(rawContent)

            : rawContent;



        const tempDiv = document.createElement('div');

        tempDiv.innerHTML = plainText;

        const textContent = tempDiv.textContent || '';



        if (!textContent.trim()) {

            errors.content = 'Nội dung báo cáo là bắt buộc (tối thiểu một số ký tự)';

        }



        setFormErrors(errors);

        return Object.keys(errors).length === 0;

    };



    const handleSubmissionToTask = async (reportId, selectedTaskId) => {

        if (!selectedTaskId) {

            toast('Báo cáo đã được tạo (Draft). Bạn có thể liên kết Task sau.', { icon: '' });

            await router.push(`/reports/reports`);

            return;

        }



        try {

            const response = await apiMethods.reports.submitReportToTask(reportId, { taskId: selectedTaskId });

            toast.success(response.data?.message || `Nộp báo cáo thành công cho Task ID: ${selectedTaskId}`);

            await router.push(`/reports/reports`);

        } catch (error) {

            console.error('Submission to Task error:', error);

            toast.error(error.response?.data?.message || 'Lỗi khi nộp báo cáo cho nhiệm vụ. Đã lưu dưới dạng Draft.');

            await router.push(`/reports/reports`);

        } finally {

            setShowTaskSubmissionModal(false);

            setTaskSubmissionContext(null);

        }

    }



    const handleSubmit = async (e) => {

        e.preventDefault()



        if (!validateForm()) {

            setMessage({ type: 'error', text: 'Vui lòng điền đầy đủ thông tin' })

            return

        }



        try {

            setSubmitting(true)

            const submitData = {

                title: formData.title,

                type: formData.type,

                programId: formData.programId,

                programSubCycleId: formData.programSubCycleId,

                contentMethod: 'online_editor',

                summary: formData.summary,

                keywords: formData.keywords,

                taskId: formData.taskId || null,

                linkedCriteriaReports: linkedCriteriaReports.map(r => r._id)

            }



            if (formData.type === 'standard' || formData.type === 'criteria') {

                submitData.standardId = formData.standardId

                if (formData.type === 'criteria') {

                    submitData.criteriaId = formData.criteriaId

                }

            }



            if (formData.contentMethod === 'online_editor') {
                const latestEditorContent = editorRef.current?.getContent?.()
                submitData.content = (typeof latestEditorContent === 'string' && latestEditorContent.length > 0)
                    ? latestEditorContent
                    : (formData.content || '')
            } else {
                submitData.content = ''
            }



            const response = await reportService.createReport(submitData)



            if (response.success) {

                const reportId = response.data._id

                const userRoles = Array.isArray(user?.roles) ? user.roles : [];

                let successMessage = 'Tạo báo cáo thành công'



                if (attachedFile) {

                    try {

                        await apiMethods.reports.uploadFile(reportId, attachedFile)

                        successMessage += ' và đính kèm file thành công'

                    } catch (uploadError) {

                        console.error('Upload attached file khi tạo báo cáo lỗi:', uploadError)

                        toast.error(uploadError.response?.data?.message || 'Đã tạo báo cáo nhưng lỗi khi upload file đính kèm')

                    }

                }



                setMessage({ type: 'success', text: successMessage })



                if (userRoles.includes('reporter') && !formData.taskId) {

                    setTaskSubmissionContext({

                        reportId: reportId,

                        reportType: formData.type,

                        standardId: formData.standardId,

                        criteriaId: formData.criteriaId

                    });

                    setShowTaskSubmissionModal(true);

                } else {

                    await router.push(`/reports/reports`);

                }

            }

        } catch (error) {

            console.error('Submit error:', error)

            let errorMessage = 'Lỗi tạo báo cáo'

            if (error.response?.data?.message) {

                errorMessage = error.response.data.message

            } else if (error.message) {

                errorMessage = error.message

            }

            toast.error(errorMessage);

            setMessage({ type: 'error', text: errorMessage })

        } finally {

            setSubmitting(false)

        }

    }



    const handleAddKeyword = () => {

        if (keywordInput.trim() && !formData.keywords.includes(keywordInput.trim())) {

            setFormData({

                ...formData,

                keywords: [...formData.keywords, keywordInput.trim()]

            })

            setKeywordInput('')

        }

    }



    const handleRemoveKeyword = (keyword) => {

        setFormData({

            ...formData,

            keywords: formData.keywords.filter(k => k !== keyword)

        })

    }



    const handleAttachedFileSelect = (e) => {

        const file = e.target.files[0]



        if (file) {

            const maxSize = 50 * 1024 * 1024

            if (file.size > maxSize) {

                setMessage({ type: 'error', text: 'File không được vượt quá 50MB' })

                return

            }



            const allowedTypes = [

                'application/pdf',

                'application/msword',

                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

            ]



            if (!allowedTypes.includes(file.type)) {

                setMessage({ type: 'error', text: 'Chỉ chấp nhận file PDF hoặc Word' })

                return

            }



            setAttachedFile(file)

        }

    }



    const handleInsertEvidence = ({ id, code }) => {

        if (editorRef.current?.insertEvidenceLink) {

            const ok = editorRef.current.insertEvidenceLink({ id, code })

            if (ok) {

                toast.success(`Đã chèn minh chứng ${code}`)

            } else {

                toast.error('Không thể chèn minh chứng vào báo cáo')

            }

        }

    }



    const handleContentChange = useCallback((content) => {

        setFormData(prev => ({ ...prev, content }))



        if (isAutoUpdatingContentRef.current) {

            isAutoUpdatingContentRef.current = false

            return

        }



        const contentForDirty = formData.type === 'criteria'

            ? stripCriteriaEvalHintsFromContent(content)

            : content



        if (contentForDirty.trim() && !isContentDirty) {

            setIsContentDirty(true)

        } else if (!contentForDirty.trim() && isContentDirty) {

            setIsContentDirty(false)

        }

        if (formErrors.content) {

            setFormErrors(prev => ({ ...prev, content: '' }))

        }

    }, [isContentDirty, formErrors, formData.type])



    const handleChange = async (field, value) => {

        if (isLocked[field]) {

            return

        }



        if (isContentDirty && ['programId', 'programSubCycleId', 'standardId', 'criteriaId'].includes(field)) {

            const confirmChange = await confirmModal({
                title: 'Cảnh báo thay đổi cấu trúc',
                message: 'Nội dung báo cáo đã thay đổi. Thay đổi Tiêu chuẩn/Tiêu chí/Chuyên đề sẽ xóa nội dung hiện tại. Bạn có chắc chắn muốn tiếp tục?',
                confirmText: 'Tiếp tục',
                type: 'warning'
            })

            if (!confirmChange) return



            setFormData(prev => ({ ...prev, content: '' }))

            setIsContentDirty(false)

            if (editorRef.current && editorRef.current.setContent) {

                editorRef.current.setContent('')

            }

        }



        setFormData(prev => {

            const next = { ...prev, [field]: value }



            if (field === 'programId') {

                next.programSubCycleId = ''

                next.standardId = ''

                next.criteriaId = ''

            }



            if (field === 'programSubCycleId') {

                next.standardId = ''

                next.criteriaId = ''

            }



            if (field === 'standardId') {

                next.criteriaId = ''

            }



            return next

        })

        if (formErrors[field]) {

            setFormErrors(prev => ({ ...prev, [field]: '' }))

        }

    }



    const handleOpenNewEvidenceModal = () => {

        if (!formData.programId) {

            toast.error('Vui lòng chọn Chuyên đề trước khi tạo minh chứng mới.')

            return

        }

        const currentAcademicYearId = selectedAcademicYearId || (getLocalStorage('selected_academic_year')?._id || getLocalStorage('selected_academic_year')?.id)

        if (!currentAcademicYearId) {

            toast.error('Vui lòng chọn Chu kỳ trước khi tạo minh chứng mới.')

            return

        }

        if (!formData.programSubCycleId) {

            toast.error('Vui lòng chọn Giai đoạn trước khi tạo minh chứng mới.')

            return

        }

        if (!formData.standardId) {

            toast.error('Vui lòng chọn Tiêu chuẩn trước khi tạo minh chứng mới.')

            return

        }

        setShowNewEvidenceModal(true)

    }



    const fetchTemplates = async () => {

        try {

            setLoadingTemplates(true)

            const res = await apiMethods.reportTemplates.getAll()

            const data = res.data?.data || res.data

            setTemplates(Array.isArray(data) ? data : [])

        } catch (error) {

            console.error('Fetch report templates error:', error)

            toast.error('Không thể tải danh sách mẫu báo cáo')

            setTemplates([])

        } finally {

            setLoadingTemplates(false)

        }

    }



    const handleOpenTemplatePicker = async () => {

        await fetchTemplates()

        setShowTemplatePicker(true)

    }



    const applyTemplateContent = (template) => {

        if (!template || !template.content) return



        if (!editorRef.current || typeof editorRef.current.insertHTML !== 'function') {

            toast.error('Không thể chèn nội dung mẫu vào trình soạn thảo.')

            return

        }



        try {

            const success = editorRef.current.insertHTML(template.content)

            if (!success) {

                toast.error('Không thể chèn nội dung mẫu. Vui lòng thử lại.')

                return

            }



            const newContent = editorRef.current.getContent?.() || formData.content

            setFormData(prev => ({ ...prev, content: newContent }))

            toast.success('Đã chèn nội dung mẫu vào báo cáo')

        } catch (e) {

            console.error('applyTemplateContent insert error:', e)

            toast.error('Lỗi khi chèn nội dung mẫu báo cáo')

        }

    }



    const handleSelectExistingReport = (reportId) => {

        router.push(`/reports/reports`)

        setHasHandledInitialModal(true)

    }



    const handleCreateNewReport = () => {

        setShowReportSelectionModal(false)

        setHasHandledInitialModal(true)





        setFormData(prev => ({

            ...prev,

            title: '',



            content: '',

            type: contextData.type,

            standardId: contextData.standardId,

            criteriaId: contextData.criteriaId,

            programId: contextData.programId,

            taskId: contextData.taskId,

        }))

        setIsFromContext(false);

    }



    const sanitizeInsertedReportContent = (html) => {

        const raw = String(html || '')

        if (typeof document === 'undefined') return raw



        try {

            const wrapper = document.createElement('div')

            wrapper.innerHTML = raw



            // Loại bỏ hint elements nhưng giữ lại nội dung bên trong
            wrapper.querySelectorAll('[data-criteria-hint="true"]').forEach((el) => {
                const parent = el.parentNode
                if (parent) {
                    while (el.firstChild) {
                        parent.insertBefore(el.firstChild, el)
                    }
                    parent.removeChild(el)
                }
            })



            // Giữ lại eval blocks nhưng loại bỏ data attributes
            wrapper.querySelectorAll('[data-criteria-eval="true"]').forEach((block) => {
                block.removeAttribute('data-criteria-eval')
                block.removeAttribute('data-criteria-hint')
            })



            // Loại bỏ answer elements nếu trống
            wrapper.querySelectorAll('[data-criteria-answer="true"]').forEach((el) => {

                const text = String(el.textContent || '').trim()

                const hasRich = Boolean(el.querySelector('a, img, table, ul, ol'))

                const htmlInner = String(el.innerHTML || '').trim()

                const isOnlyBr = /^<br\s*\/?>(\s*)$/i.test(htmlInner)

                if (!hasRich && !text && isOnlyBr) {

                    el.remove()

                } else {
                    // Loại bỏ data attribute nhưng giữ lại nội dung
                    el.removeAttribute('data-criteria-answer')
                }

            })



            return wrapper.innerHTML

        } catch (e) {

            return raw

        }

    }



    const handleInsertCriteriaReports = (selectedReports) => {

        if (!editorRef.current) {

            toast.error('Lỗi: Không thể truy cập trình soạn thảo.')

            return

        }



        if (typeof editorRef.current.insertHTML !== 'function') {

            toast.error('Lỗi: Trình soạn thảo không có method insertHTML.')

            return

        }



        let htmlToInsert = ''



        selectedReports.forEach((report, index) => {

            htmlToInsert += sanitizeInsertedReportContent(report?.content)



            if (report?.attachedFile && report?._id) {

                const fileName = String(report.attachedFile.originalName || 'File đính kèm')

                htmlToInsert += `\n<p><strong>File đính kèm:</strong> <a href="/reports/${report._id}" target="_blank" rel="noopener noreferrer">${fileName}</a></p>`

            }

            if (index < selectedReports.length - 1) {

                htmlToInsert += '<p><br></p>'

            }

        })



        try {

            const success = editorRef.current.insertHTML(htmlToInsert)

            if (success) {

                setLinkedCriteriaReports(prev => [

                    ...prev,

                    ...selectedReports.filter(sr => !prev.some(p => p._id === sr._id))

                        .map(sr => ({ ...sr, _id: sr._id, name: sr.title, code: sr.code }))

                ])

                toast.success(`Đã chèn ${selectedReports.length} báo cáo`)

            } else {

                toast.error('Không thể chèn nội dung. Vui lòng thử lại.')

            }

        } catch (error) {

            console.error('Insert reports error:', error)

            toast.error(`Lỗi khi chèn: ${error.message}`)

        }

    }



    const requirementItems = useMemo(() => {

        const raw = String(criteriaDetail?.requirements || '').trim()

        if (!raw) return []



        const lines = raw

            .split(/\r?\n/)

            .map(l => l.trim())

            .filter(Boolean)

        const isNumbered = lines.length > 0 && lines.every(l => /^\d+\s*[\.|\)]\s+/.test(l))

        if (isNumbered) {

            return lines.map(l => l.replace(/^\d+\s*[\.|\)]\s+/, '').trim()).filter(Boolean)

        }



        const paragraphs = raw

            .split(/\r?\n\s*\r?\n/)

            .map(p => p.trim())

            .filter(Boolean)

        return paragraphs.length ? paragraphs : lines

    }, [criteriaDetail?.requirements])



    const [showCriteriaAiModal, setShowCriteriaAiModal] = useState(false)

    const [criteriaAiMode, setCriteriaAiMode] = useState('suggest')

    const [criteriaAiLoading, setCriteriaAiLoading] = useState(false)

    const [criteriaAiResult, setCriteriaAiResult] = useState(null)

    const [selectedRequirementIndex, setSelectedRequirementIndex] = useState(0)

    const [criteriaAiSuggestScope, setCriteriaAiSuggestScope] = useState('single')



    useEffect(() => {

        setCriteriaAiResult(null)

        setSelectedRequirementIndex(0)

    }, [formData.criteriaId])



    useEffect(() => {

        if (selectedRequirementIndex < 0) return

        if (selectedRequirementIndex >= requirementItems.length) {

            setSelectedRequirementIndex(0)

        }

    }, [selectedRequirementIndex, requirementItems.length])



    const normalizeRequirementText = (s) => {

        const raw = String(s || '').replace(/\s+/g, ' ').trim()

        return raw.replace(/^\d+\s*[\.|\)]\s+/, '').trim()

    }



    const extractRequirementAnswersFromHtml = (html) => {

        if (typeof document === 'undefined') return []

        const raw = String(html || '')

        if (!raw.trim()) return []



        const wrapper = document.createElement('div')

        wrapper.innerHTML = raw



        const container = wrapper.querySelector('[data-criteria-eval="true"]')

        if (!container) return []



        const targets = new Set((Array.isArray(requirementItems) ? requirementItems : []).map(normalizeRequirementText))

        const results = []



        const hints = Array.from(container.querySelectorAll('[data-criteria-hint="true"]'))

        for (const hintEl of hints) {

            const next = hintEl.nextElementSibling

            if (!next || next.getAttribute('data-criteria-answer') !== 'true') continue



            const requirementText = normalizeRequirementText(hintEl.textContent || '')

            if (!requirementText || !targets.has(requirementText)) continue



            const answerText = String(next.textContent || '').replace(/\s+/g, ' ').trim()

            const evidenceCodes = Array.from(next.querySelectorAll('a.evidence-link'))

                .map(a => (a.getAttribute('data-code') || '').trim())

                .filter(Boolean)



            results.push({ requirementText, answerText, evidenceCodes })

        }



        return results

    }



    const getPlainTextFromHtml = (html) => {

        if (typeof document === 'undefined') return String(html || '')

        const tempDiv = document.createElement('div')

        tempDiv.innerHTML = String(html || '')

        return String(tempDiv.textContent || '')

    }



    const handleOpenCriteriaAiSuggest = () => {

        setCriteriaAiMode('suggest')

        setCriteriaAiResult(null)

        setCriteriaAiSuggestScope('single')

        setShowCriteriaAiModal(true)

    }



    const handleOpenCriteriaAiEvaluate = () => {

        setCriteriaAiMode('evaluate')

        setCriteriaAiResult(null)

        setShowCriteriaAiModal(true)

    }



    const handleRunCriteriaAiSuggest = async () => {

        if (!formData.criteriaId) {

            toast.error('Vui lòng chọn Tiêu chí')

            return

        }

        const resolvedScope = String(criteriaAiSuggestScope || 'single')

        const runSingle = async (requirementText) => {
            const res = await apiMethods.criteriaAi.suggest({
                criteriaId: formData.criteriaId,
                requirementText,
                currentAnswer: '',
                programId: formData.programId,
                standardId: formData.standardId,
                evidenceLimit: 12,
            })
            const data = res.data?.data || res.data
            return data?.result || null
        }



        try {

            setCriteriaAiLoading(true)

            setCriteriaAiResult(null)

            if (resolvedScope === 'all') {

                const items = (Array.isArray(requirementItems) ? requirementItems : []).map((t) => String(t || '').trim()).filter(Boolean)

                if (items.length === 0) {

                    toast.error('Không tìm thấy mục tiêu chí đánh giá để gợi ý')

                    return

                }

                let combined = ''

                for (const reqText of items) {

                    const result = await runSingle(reqText)

                    const html = String(result?.answerDraftHtml || '').trim()

                    if (html) {

                        combined += html

                        combined += '\n'

                    }

                }

                setCriteriaAiResult({ answerDraftHtml: combined.trim() })

            } else {

                const requirementText = requirementItems[selectedRequirementIndex] || ''

                if (!String(requirementText).trim()) {

                    toast.error('Không tìm thấy mục tiêu chí đánh giá để gợi ý')

                    return

                }

                const result = await runSingle(requirementText)

                setCriteriaAiResult(result)

            }

        } catch (error) {

            console.error('criteria-ai suggest error:', error)

            toast.error(error.response?.data?.message || 'Lỗi khi AI gợi ý theo tiêu chí')

            setCriteriaAiResult(null)

        } finally {

            setCriteriaAiLoading(false)

        }

    }



    const handleRunCriteriaAiEvaluate = async () => {

        if (!formData.criteriaId) {

            toast.error('Vui lòng chọn Tiêu chí')

            return

        }



        try {

            setCriteriaAiLoading(true)

            setCriteriaAiResult(null)

            const rawContent = editorRef.current?.getContent?.() || formData.content || ''

            const requirementAnswers = extractRequirementAnswersFromHtml(rawContent)

            const cleaned = stripCriteriaEvalHintsFromContent(rawContent)

            const reportContentText = getPlainTextFromHtml(cleaned)



            const res = await apiMethods.criteriaAi.evaluate({

                criteriaId: formData.criteriaId,

                reportContentText,

                requirementAnswers,

                programId: formData.programId,

                standardId: formData.standardId,

                evidenceLimit: 12,

            })

            const data = res.data?.data || res.data

            setCriteriaAiResult(data?.result || null)

        } catch (error) {

            console.error('criteria-ai evaluate error:', error)

            toast.error(error.response?.data?.message || 'Lỗi khi AI kiểm tra theo tiêu chí')

            setCriteriaAiResult(null)

        } finally {

            setCriteriaAiLoading(false)

        }

    }



    const handleInsertCriteriaAiSuggestion = () => {

        const html = String(criteriaAiResult?.answerDraftHtml || '').trim()

        if (!html) {

            toast.error('Không có nội dung để chèn')

            return

        }

        if (!editorRef.current || typeof editorRef.current.insertHTML !== 'function') {

            toast.error('Không thể chèn nội dung vào trình soạn thảo')

            return

        }

        const ok = editorRef.current.insertHTML(html)

        if (ok) {

            const newContent = editorRef.current.getContent?.() || formData.content

            setFormData(prev => ({ ...prev, content: newContent }))

            toast.success('Đã chèn gợi ý AI vào báo cáo')

        } else {

            toast.error('Không thể chèn nội dung. Vui lòng thử lại.')

        }

    }



    const getBaoCaoTrangThai = (status) => {

        const key = String(status || '').toLowerCase()

        const map = {

            draft: 'Nháp',

            submitted: 'Đã nộp',

            approved: 'Đã duyệt',

            rejected: 'Bị từ chối',

            in_evaluation: 'Đang đánh giá',

            evaluated: 'Đã đánh giá',

            published: 'Đã công bố',

            public: 'Công khai',

        }

        return map[key] || (key ? key : '')

    }



    const getNhanBaoCaoTheoNhiemVu = (task) => {

        const maNhiemVu = task?.taskCode || task?._id || ''

        const report = task?.reportId



        if (!report) return maNhiemVu || 'Chưa có dữ liệu'
        if (!report) {

            return maNhiemVu ? `${maNhiemVu} (Chưa có báo cáo)` : 'Chưa có dữ liệu'

        }



        const maBaoCao = typeof report === 'object' ? (report?.code || '') : ''

        const trangThaiBaoCao = typeof report === 'object' ? getBaoCaoTrangThai(report?.status) : ''



        const suffix = maBaoCao

            ? `Báo cáo ${maBaoCao}${trangThaiBaoCao ? ` - ${trangThaiBaoCao}` : ''}`

            : (trangThaiBaoCao ? `Đã có báo cáo - ${trangThaiBaoCao}` : 'Đã có báo cáo')



        return maNhiemVu ? `${maNhiemVu} (${suffix})` : suffix

    }



    if (isLoading || loading) {

        return (

            <BaseLayout title="Đang tải..." breadcrumbItems={breadcrumbItems}>

                <div className="flex items-center justify-center py-12">

                    <div className="text-center">

                        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-4" />

                        <p className="text-gray-600">Đang tải dữ liệu...</p>

                    </div>

                </div>

            </BaseLayout>

        )

    }



    const showEvidencePicker = formData.programId && formData.type !== 'survey';



    const isEvidencePickerContextReady =

        formData.criteriaId ||

        (formData.type === 'standard' && formData.standardId) ||

        (formData.type === 'overall_tdg' && formData.programId);

    const canCreateEvidenceFromContext = Boolean(

        formData.programId &&

        (selectedAcademicYearId || (getLocalStorage('selected_academic_year')?._id || getLocalStorage('selected_academic_year')?.id)) &&

        formData.programSubCycleId &&

        formData.standardId

    );



    const selectedYear = (

        (Array.isArray(academicYears) ? academicYears : []).find((y) => String(y?._id || y?.id) === String(selectedAcademicYearId))

        || getLocalStorage('selected_academic_year')

    )

    const cycleLabel = selectedYear

        ? (selectedYear.code ? `${selectedYear.name} (${selectedYear.code})` : selectedYear.name)

        : '---'



    const sortedProgramSubCycles = (Array.isArray(programSubCycles) ? [...programSubCycles] : [])

        .sort((a, b) => (Number(a?.order || 0) - Number(b?.order || 0)))



    const getLockedProgramLabel = () => {

        const fromCriteria = criteriaDetail?.programId

        if (fromCriteria && typeof fromCriteria === 'object') {

            return String(fromCriteria?.name || '')

        }

        return String(programs.find(p => p._id === formData.programId)?.name || 'Đang tải...')

    }



    const getLockedStandardLabel = () => {

        const fromCriteria = criteriaDetail?.standardId

        if (fromCriteria && typeof fromCriteria === 'object') {

            const code = String(fromCriteria?.code || '')

            const name = String(fromCriteria?.name || '')

            return [code, name].filter(Boolean).join(' - ') || 'Đang tải...'

        }

        const s = standards.find(st => st._id === formData.standardId)

        const code = String(s?.code || '')

        const name = String(s?.name || '')

        return [code, name].filter(Boolean).join(' - ') || 'Đang tải...'

    }



    const getLockedCriteriaLabel = () => {

        if (criteriaDetail && typeof criteriaDetail === 'object') {

            const code = String(criteriaDetail?.code || '')

            const name = String(criteriaDetail?.name || '')

            return [code, name].filter(Boolean).join(' - ') || 'Đang tải...'

        }

        const c = criteria.find(cr => cr._id === formData.criteriaId)

        const code = String(c?.code || '')

        const name = String(c?.name || '')

        return [code, name].filter(Boolean).join(' - ') || 'Đang tải...'

    }



    return (

        <Layout title="" breadcrumbItems={breadcrumbItems}>

            {textPreviewModal?.open && (

                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10002] p-4">

                    <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">

                        <div className="px-6 py-4 border-b flex items-center justify-between">

                            <div className="text-lg font-bold text-gray-900">

                                {String(textPreviewModal.title || '')}

                            </div>

                            <button

                                type="button"

                                onClick={() => setTextPreviewModal({ open: false, title: '', content: '' })}

                                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"

                            >

                                <X className="w-5 h-5" />

                            </button>

                        </div>

                        <div className="p-6 overflow-y-auto">

                            <div className="text-sm text-gray-800 whitespace-pre-wrap break-words">

                                {String(textPreviewModal.content || '')}

                            </div>

                        </div>

                        <div className="px-6 py-4 border-t flex justify-end">

                            <button

                                type="button"

                                onClick={() => setTextPreviewModal({ open: false, title: '', content: '' })}

                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"

                            >

                                Đóng

                            </button>

                        </div>

                    </div>

                </div>

            )}

            {showCriteriaAiModal && formData.type === 'criteria' && (

                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10001] p-4">

                    <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">

                        <div className="px-6 py-4 border-b flex items-center justify-between">

                            <div className="flex items-center gap-2">

                                <Sparkles className="w-5 h-5 text-blue-600" />



                                <h3 className="text-lg font-bold text-gray-900">

                                    {criteriaAiMode === 'suggest' ? 'AI gợi ý theo tiêu chí' : 'AI kiểm tra theo tiêu chí'}

                                </h3>

                            </div>

                            <button

                                type="button"

                                onClick={() => {

                                    setShowCriteriaAiModal(false)

                                    setCriteriaAiResult(null)

                                }}

                                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"

                            >

                                <X className="w-5 h-5" />

                            </button>

                        </div>



                        <div className="p-6 space-y-4 overflow-y-auto flex-1">

                            {criteriaAiMode === 'suggest' && (

                                <div className="space-y-3">

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">

                                            Chế độ gợi ý

                                        </label>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">

                                            <button

                                                type="button"

                                                onClick={() => setCriteriaAiSuggestScope('all')}

                                                disabled={criteriaAiLoading}

                                                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all text-left ${

                                                    criteriaAiSuggestScope === 'all'

                                                        ? 'border-blue-600 bg-blue-50 text-blue-700'

                                                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'

                                                }`}

                                            >

                                                Viết theo tất cả tiêu chí

                                            </button>

                                            <button

                                                type="button"

                                                onClick={() => setCriteriaAiSuggestScope('single')}

                                                disabled={criteriaAiLoading}

                                                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all text-left ${

                                                    criteriaAiSuggestScope === 'single'

                                                        ? 'border-blue-600 bg-blue-50 text-blue-700'

                                                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'

                                                }`}

                                            >

                                                Viết theo từng tiêu chí đánh giá

                                            </button>

                                        </div>

                                    </div>

                                    {criteriaAiSuggestScope === 'single' && (

                                        <div>

                                            <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                Chọn mục tiêu chí đánh giá

                                            </label>

                                            <RoundedSelect

                                                value={String(selectedRequirementIndex)}

                                                onChange={(id) => setSelectedRequirementIndex(Number(id))}

                                                options={(requirementItems.length ? requirementItems : ['(Không có dữ liệu yêu cầu)']).map((item, idx) => ({

                                                    _id: String(idx),

                                                    name: String(item)

                                                }))}

                                                getLabel={(o) => String(o?.name || '').slice(0, 120)}

                                                placeholder="Chọn mục tiêu chí đánh giá"

                                                disabled={criteriaAiLoading}

                                            />

                                        </div>

                                    )}



                                    <button

                                        type="button"

                                        onClick={handleRunCriteriaAiSuggest}

                                        disabled={criteriaAiLoading || requirementItems.length === 0}

                                        className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"

                                    >

                                        {criteriaAiLoading ? (

                                            <>

                                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />

                                                Đang tạo gợi ý...

                                            </>

                                        ) : (

                                            <>

                                                <Sparkles className="w-4 h-4 mr-2" />

                                                Tạo gợi ý

                                            </>

                                        )}

                                    </button>



                                    {criteriaAiResult && (

                                        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-3">

                                            {criteriaAiResult?.answerDraftHtml && (

                                                <div

                                                    className="prose max-w-none text-sm"

                                                    dangerouslySetInnerHTML={{ __html: String(criteriaAiResult.answerDraftHtml) }}

                                                />

                                            )}



                                            <div className="flex items-center justify-end gap-3">

                                                <button

                                                    type="button"

                                                    onClick={() => setShowCriteriaAiModal(false)}

                                                    className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"

                                                >

                                                    Đóng

                                                </button>

                                                <button

                                                    type="button"

                                                    onClick={handleInsertCriteriaAiSuggestion}

                                                    className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white hover:bg-blue-700"

                                                >

                                                    Chèn vào báo cáo

                                                </button>

                                            </div>

                                        </div>

                                    )}

                                </div>

                            )}



                            {criteriaAiMode === 'evaluate' && (

                                <div className="space-y-3">

                                    <button

                                        type="button"

                                        onClick={handleRunCriteriaAiEvaluate}

                                        disabled={criteriaAiLoading}

                                        className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"

                                    >

                                        {criteriaAiLoading ? (

                                            <>

                                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />

                                                Đang kiểm tra...

                                            </>

                                        ) : (

                                            <>

                                                <Sparkles className="w-4 h-4 mr-2" />

                                                Kiểm tra theo tiêu chí

                                            </>

                                        )}

                                    </button>



                                    {criteriaAiResult?.overall && (

                                        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-2">

                                            <div className="text-sm font-semibold text-gray-900">

                                                Kết quả: {String(criteriaAiResult.overall.verdict || '')} ({Number(criteriaAiResult.overall.score || 0)}/100)

                                            </div>

                                            {criteriaAiResult.overall.summary && (

                                                <div className="text-sm text-gray-700">{String(criteriaAiResult.overall.summary)}</div>

                                            )}

                                        </div>

                                    )}



                                    {Array.isArray(criteriaAiResult?.requirements) && criteriaAiResult.requirements.length > 0 && (

                                        <div className="space-y-2">

                                            {criteriaAiResult.requirements.map((r, idx) => (

                                                <div key={idx} className="border border-gray-200 rounded-xl p-4 bg-white">

                                                    <div className="text-sm font-semibold text-gray-900 mb-1">

                                                        {String(r.coverage || '').toUpperCase()} - {String(r.requirementText || '').slice(0, 180)}

                                                    </div>

                                                    {Array.isArray(r.issues) && r.issues.length > 0 && (

                                                        <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">

                                                            {r.issues.slice(0, 5).map((it, i) => (

                                                                <li key={i}>{String(it)}</li>

                                                            ))}

                                                        </ul>

                                                    )}

                                                </div>

                                            ))}

                                        </div>

                                    )}



                                    <div className="flex items-center justify-end">

                                        <button

                                            type="button"

                                            onClick={() => setShowCriteriaAiModal(false)}

                                            className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"

                                        >

                                            Đóng

                                        </button>

                                    </div>

                                </div>

                            )}

                        </div>

                    </div>

                </div>

            )}

            {showCriteriaReportPicker && (

                <CriteriaReportPickerModal

                    isOpen={showCriteriaReportPicker}

                    reportType={formData.type}

                    standardId={formData.standardId}

                    programId={formData.programId}

                    programSubCycleId={formData.programSubCycleId}

                    initialReports={linkedCriteriaReports}

                    onClose={() => setShowCriteriaReportPicker(false)}

                    onSelectReports={(selected) => {

                        handleInsertCriteriaReports(selected);

                        setShowCriteriaReportPicker(false);

                    }}

                />

            )}



            {showNewEvidenceModal && (

                <NewEvidenceModal

                    initialCriteriaId={formData.criteriaId}

                    standardId={formData.standardId}

                    programId={formData.programId}

                    programSubCycleId={formData.programSubCycleId}

                    academicYearId={selectedAcademicYearId || (selectedYear?._id || selectedYear?.id || '')}

                    programName={programs.find(p => String(p?._id) === String(formData.programId))?.name || ''}

                    programSubCycleName={sortedProgramSubCycles.find(sc => String(sc?._id) === String(formData.programSubCycleId))?.name || ''}

                    academicYearName={cycleLabel !== '---' ? cycleLabel : ''}

                    onClose={() => setShowNewEvidenceModal(false)}

                    onSuccess={() => {
                        setShowNewEvidenceModal(false)
                        setEvidenceRefreshKey(k => k + 1)
                        toast.success('Minh chứng mới đã được tạo thành công và sẵn sàng để chèn.')
                    }}

                />

            )}



            {showTaskSubmissionModal && taskSubmissionContext && (

                <TaskSelectionModal

                    isOpen={showTaskSubmissionModal}

                    reportId={taskSubmissionContext.reportId}

                    reportType={taskSubmissionContext.reportType}

                    standardId={taskSubmissionContext.standardId}

                    criteriaId={taskSubmissionContext.criteriaId}

                    onClose={() => setShowTaskSubmissionModal(false)}

                    onSelectTask={handleSubmissionToTask}

                    onSkip={(id) => {

                        setShowTaskSubmissionModal(false);

                        toast('Báo cáo đã được tạo (Draft). Bạn có thể liên kết Task sau.', { icon: '' });

                        router.push(`/reports/reports`);

                    }}

                />

            )}



            {message.text && (

                <div className={`rounded-2xl border p-6 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300 mb-6 ${

                    message.type === 'success'

                        ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'

                        : 'bg-gradient-to-r from-red-50 to-pink-50 border-red-200'

                }`}>

                    <div className="flex items-start">

                        <div className="flex-shrink-0">

                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${

                                message.type === 'success' ? 'bg-green-100' : 'bg-red-100'

                            }`}>

                                <AlertCircle className={`w-7 h-7 ${

                                    message.type === 'success' ? 'text-green-600' : 'text-red-600'

                                }`} />

                            </div>

                        </div>

                        <div className="ml-4 flex-1">

                            <h3 className={`font-bold text-lg mb-1 ${

                                message.type === 'success' ? 'text-green-900' : 'text-red-900'

                            }`}>

                                {message.type === 'success' ? 'Thành công!' : 'Có lỗi xảy ra'}

                            </h3>

                            <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>

                                {message.text}

                            </p>

                        </div>

                        <button

                            onClick={() => setMessage({ type: '', text: '' })}

                            className="ml-4 text-gray-400 hover:text-gray-600"

                        >

                            <X className="w-5 h-5" />

                        </button>

                    </div>

                </div>

            )}



            <PageHeader
                title={formData.taskId ? 'Viết báo cáo từ nhiệm vụ' : 'Tạo báo cáo mới'}
                icon={FileText}
                actions={
                    <PageHeaderButton
                        variant="secondary"
                        icon={ArrowLeft}
                        label="Quay lại"
                        onClick={() => {
                            const { returnUrl } = router.query
                            if (returnUrl && typeof returnUrl === 'string') {
                                router.push(returnUrl)
                            } else {
                                router.back()
                            }
                        }}
                    />
                }
            />



            <div className="flex gap-6 relative">



                {showEvidencePicker && (

                    <div className="w-96 flex-shrink-0 md:order-2 md:block hidden">

                        <div className="sticky top-6">

                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">



                                {isEvidencePickerContextReady ? (

                                    <ReportEvidencePicker
                                        standardId={formData.standardId}
                                        criteriaId={formData.criteriaId}
                                        programId={formData.programId}
                                        academicYearId={selectedAcademicYearId || (selectedYear?._id || selectedYear?.id || '')}
                                        refreshKey={evidenceRefreshKey}
                                        onSelect={handleInsertEvidence}
                                        onViewEvidence={({ id }) => {
                                            setSelectedEvidenceId(id)
                                            setShowEvidenceViewer(true)
                                        }}
                                        onOpenNewEvidenceModal={handleOpenNewEvidenceModal}
                                        canCreateEvidence={canCreateEvidenceFromContext}
                                    />

                                ) : (

                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">

                                        Vui lòng chọn Chuyên đề (và Tiêu chuẩn/Tiêu chí nếu cần) để tải danh sách minh chứng.

                                    </div>

                                )}

                            </div>

                        </div>

                    </div>

                )}





                <div className="flex-1 md:order-1">

                    {showEvidencePicker && (

                        <div className="block md:hidden">

                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">

                                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">

                                    <Eye className="w-5 h-5 text-cyan-600" />

                                    Công cụ Minh chứng

                                </h3>



                                {isEvidencePickerContextReady ? (

                                    <ReportEvidencePicker
                                        standardId={formData.standardId}
                                        criteriaId={formData.criteriaId}
                                        programId={formData.programId}
                                        academicYearId={selectedAcademicYearId || (selectedYear?._id || selectedYear?.id || '')}
                                        refreshKey={evidenceRefreshKey}
                                        onSelect={handleInsertEvidence}
                                        onViewEvidence={({ id }) => {
                                            setSelectedEvidenceId(id)
                                            setShowEvidenceViewer(true)
                                        }}
                                        onOpenNewEvidenceModal={handleOpenNewEvidenceModal}
                                        canCreateEvidence={canCreateEvidenceFromContext}
                                    />

                                ) : (

                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">

                                        Vui lòng chọn Chuyên đề (và Tiêu chuẩn/Tiêu chí nếu cần) để tải danh sách minh chứng.

                                    </div>

                                )}

                            </div>

                        </div>

                    )}





                    <form onSubmit={handleSubmit} className="space-y-6">

                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">

                            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">

                                <FileText className="w-6 h-6 text-blue-600" />

                                Thông tin cơ bản

                            </h2>



                            <div className="space-y-6">

                                <div>

                                    <label className="block text-sm font-semibold text-gray-700 mb-2">

                                        Tiêu đề báo cáo <span className="text-red-500">*</span>

                                    </label>

                                    <input

                                        type="text"

                                        value={formData.title}

                                        onChange={(e) => handleChange('title', e.target.value)}

                                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white ${

                                            formErrors.title ? 'border-red-300 bg-red-50' : 'border-gray-200'

                                        }`}

                                        placeholder="Nhập tiêu đề báo cáo"

                                        maxLength={500}

                                    />

                                    {formErrors.title && (

                                        <p className="mt-1 text-sm text-red-600">{formErrors.title}</p>

                                    )}

                                </div>



                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">

                                            <FileType className="w-4 h-4 inline mr-1" />

                                            Loại báo cáo <span className="text-red-500">*</span>

                                            {isLocked.reportType && <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa từ yêu cầu" />}

                                        </label>

                                        {isLocked.reportType ? (

                                            <div className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-100 text-gray-800">

                                                {getReportTypeLabel(formData.type)}

                                            </div>

                                        ) : (

                                            <RoundedSelect

                                                value={formData.type}

                                                options={[

                                                    { _id: 'criteria', name: 'Báo cáo tiêu chí' },

                                                    { _id: 'standard', name: 'Báo cáo tiêu chuẩn' },

                                                    { _id: 'overall_tdg', name: 'Báo cáo tổng hợp TĐG' },

                                                    { _id: 'survey', name: 'Báo cáo khảo sát' },

                                                ]}

                                                placeholder="Chọn loại báo cáo"

                                                onChange={(newType) => {

                                                    handleChange('type', newType)

                                                    if (newType === 'overall_tdg' || newType === 'survey') {

                                                        setFormData(prev => ({ ...prev, standardId: '', criteriaId: '' }))

                                                    }

                                                }}

                                            />

                                        )}

                                    </div>



                                    <div>

                                        <label className="block text-sm font-semibold text-gray-700 mb-2">

                                            Nhiệm vụ được giao

                                        </label>

                                        <RoundedSelect

                                            value={formData.taskId || ''}

                                            options={assignedTasks}

                                            placeholder={loadingAssignedTasks ? 'Đang tải...' : 'Chọn mã nhiệm vụ'}

                                            disabled={loadingAssignedTasks}

                                            getLabel={getNhanBaoCaoTheoNhiemVu}

                                            onOpen={() => {
                                                fetchAssignedTasks()
                                            }}

                                            onChange={(id) => applyTaskToForm(id)}

                                        />

                                    </div>

                                    {isLocked.programId ? (

                                        <div className="col-span-1">

                                            <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                <BookOpen className="w-4 h-4 inline mr-1" />

                                                Chuyên đề

                                                <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa từ yêu cầu" />

                                            </label>

                                            <div

                                                className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"

                                                role="button"

                                                tabIndex={0}

                                                title="Bấm để xem đầy đủ"

                                                onClick={() => openTextPreview('Chuyên đề', getLockedProgramLabel())}

                                                onKeyDown={(e) => {

                                                    if (e.key === 'Enter' || e.key === ' ') {

                                                        e.preventDefault()

                                                        openTextPreview('Chuyên đề', getLockedProgramLabel())

                                                    }

                                                }}

                                            >

                                                {getLockedProgramLabel()}

                                            </div>

                                        </div>

                                    ) : (

                                        <div>

                                            <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                <BookOpen className="w-4 h-4 inline mr-1" />

                                                Chuyên đề <span className="text-red-500">*</span>

                                            </label>

                                            <RoundedSelect

                                                value={formData.programId}

                                                options={programs}

                                                error={formErrors.programId}

                                                placeholder="Chọn Chuyên đề"

                                                onChange={(id) => {

                                                    handleChange('programId', id)

                                                }}

                                            />



                                            {formErrors.programId && (

                                                <p className="mt-1 text-sm text-red-600">{formErrors.programId}</p>

                                            )}

                                        </div>

                                    )}



                                    {formData.programId && (

                                        <>

                                            <div>

                                                <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                    Chu kỳ

                                                </label>

                                                {isFromContext ? (

                                                    <div className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 cursor-not-allowed">

                                                        {cycleLabel}

                                                    </div>

                                                ) : (

                                                    <RoundedSelect

                                                        value={selectedAcademicYearId || (selectedYear?._id || selectedYear?.id || '')}

                                                        options={academicYears}

                                                        placeholder={loadingAcademicYears ? 'Đang tải...' : 'Chọn chu kỳ'}

                                                        disabled={loadingAcademicYears}

                                                        getLabel={(y) => (y?.code ? `${y?.name} (${y?.code})` : (y?.name || ''))}

                                                        onOpen={() => {

                                                            if (formData.programId && (!academicYears || academicYears.length === 0)) {

                                                                fetchAcademicYearsByProgram(formData.programId)

                                                            }

                                                        }}

                                                        onChange={(id) => {

                                                            const nextId = String(id || '')

                                                            const yearObj = (Array.isArray(academicYears) ? academicYears : []).find((y) => String(y?._id || y?.id) === nextId)

                                                            setSelectedAcademicYearId(nextId)

                                                            if (yearObj) {

                                                                setSelectedAcademicYearHeader(yearObj)

                                                            } else {

                                                                setSelectedAcademicYearHeader({ _id: nextId })

                                                            }

                                                        }}

                                                    />

                                                )}

                                            </div>



                                            <div>

                                                <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                    Giai đoạn{(formData.type === 'standard' || formData.type === 'criteria') && Array.isArray(programSubCycles) && programSubCycles.length > 0 ? (

                                                        <span className="text-red-500"> *</span>

                                                    ) : null}

                                                </label>

                                                {isLocked.programSubCycleId ? (

                                                    <div

                                                        className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"

                                                        role="button"

                                                        tabIndex={0}

                                                        title="Bấm để xem đầy đủ"

                                                        onClick={() => openTextPreview('Giai đoạn', String(sortedProgramSubCycles.find(sc => sc?._id === formData.programSubCycleId)?.name || 'Đang tải...'))}

                                                        onKeyDown={(e) => {

                                                            if (e.key === 'Enter' || e.key === ' ') {

                                                                e.preventDefault()

                                                                openTextPreview('Giai đoạn', String(sortedProgramSubCycles.find(sc => sc?._id === formData.programSubCycleId)?.name || 'Đang tải...'))

                                                            }

                                                        }}

                                                    >

                                                        {String(sortedProgramSubCycles.find(sc => sc?._id === formData.programSubCycleId)?.name || 'Đang tải...')}

                                                    </div>

                                                ) : (

                                                    <RoundedSelect

                                                        value={formData.programSubCycleId}

                                                        options={sortedProgramSubCycles}

                                                        error={formErrors.programSubCycleId}

                                                        placeholder={loadingProgramSubCycles ? 'Đang tải...' : 'Chọn Giai đoạn'}

                                                        disabled={!formData.programId || loadingProgramSubCycles}

                                                        getLabel={(sc) => sc?.name || ''}

                                                        onChange={(id) => handleChange('programSubCycleId', id)}

                                                    />

                                                )}

                                                {formErrors.programSubCycleId && (

                                                    <p className="mt-1 text-sm text-red-600">{formErrors.programSubCycleId}</p>

                                                )}

                                            </div>

                                        </>

                                    )}

                                    {(formData.type === 'standard' || formData.type === 'criteria') && (

                                        isLocked.standardId ? (

                                            <div className="col-span-1">

                                                <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                    <Layers className="w-4 h-4 inline mr-1" />

                                                    Tiêu chuẩn

                                                    <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa từ yêu cầu" />

                                                </label>

                                                <div

                                                    className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 whitespace-normal break-words max-h-24 overflow-auto cursor-pointer"

                                                    role="button"

                                                    tabIndex={0}

                                                    title="Bấm để xem đầy đủ"

                                                    onClick={() => openTextPreview('Tiêu chuẩn', getLockedStandardLabel())}

                                                    onKeyDown={(e) => {

                                                        if (e.key === 'Enter' || e.key === ' ') {

                                                            e.preventDefault()

                                                            openTextPreview('Tiêu chuẩn', getLockedStandardLabel())

                                                        }

                                                    }}

                                                >

                                                    {getLockedStandardLabel()}

                                                </div>

                                            </div>

                                        ) : (

                                            <div>

                                                <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                    <Layers className="w-4 h-4 inline mr-1" />

                                                    Tiêu chuẩn <span className="text-red-500">*</span>

                                                </label>

                                                <RoundedSelect

                                                    value={formData.standardId}

                                                    options={standards}

                                                    error={formErrors.standardId}

                                                    placeholder="Chọn tiêu chuẩn"

                                                    disabled={!formData.programId}

                                                    getLabel={(s) => `${s.code} - ${s.name}`}

                                                    onChange={(id) => handleChange('standardId', id)}

                                                />



                                                {formErrors.standardId && (

                                                    <p className="mt-1 text-sm text-red-600">{formErrors.standardId}</p>

                                                )}

                                            </div>

                                        )

                                    )}



                                    {formData.type === 'criteria' && (

                                        isLocked.criteriaId ? (

                                            <div className="md:col-span-2">

                                                <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                    <Hash className="w-4 h-4 inline mr-1" />

                                                    Tiêu chí

                                                    <Lock className="w-4 h-4 inline ml-1 text-blue-500" title="Đã khóa từ yêu cầu" />

                                                </label>

                                                <div

                                                    className="px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 whitespace-normal break-words max-h-24 overflow-auto cursor-pointer"

                                                    role="button"

                                                    tabIndex={0}

                                                    title="Bấm để xem đầy đủ"

                                                    onClick={() => openTextPreview('Tiêu chí', getLockedCriteriaLabel())}

                                                    onKeyDown={(e) => {

                                                        if (e.key === 'Enter' || e.key === ' ') {

                                                            e.preventDefault()

                                                            openTextPreview('Tiêu chí', getLockedCriteriaLabel())

                                                        }

                                                    }}

                                                >

                                                    {getLockedCriteriaLabel()}

                                                </div>

                                            </div>

                                        ) : (

                                            <div className="md:col-span-2">

                                                <label className="block text-sm font-semibold text-gray-700 mb-2">

                                                    <Hash className="w-4 h-4 inline mr-1" />

                                                    Tiêu chí <span className="text-red-500">*</span>

                                                </label>

                                                <RoundedSelect

                                                    value={formData.criteriaId}

                                                    options={criteria}

                                                    error={formErrors.criteriaId}

                                                    placeholder="Chọn tiêu chí"

                                                    disabled={!formData.standardId}

                                                    getLabel={(c) => `${c.code} - ${c.name}`}

                                                    onChange={(id) => handleChange('criteriaId', id)}

                                                />



                                                {formErrors.criteriaId && (

                                                    <p className="mt-1 text-sm text-red-600">{formErrors.criteriaId}</p>

                                                )}

                                            </div>

                                        )

                                    )}

                                </div>

                            </div>

                            </div>



                            <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 p-8 ${isFullscreen ? 'fixed inset-0 z-[9999] m-0 rounded-none overflow-auto' : ''}`}>

                                <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">

                                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">

                                        <AlignLeft className="w-6 h-6 text-blue-600" />

                                        Nội dung báo cáo

                                    </h2>

                                    <div className="flex items-center gap-2">

                                        {formData.type === 'criteria' && formData.criteriaId && (

                                            <>

                                                <button

                                                    type="button"

                                                    onClick={handleOpenCriteriaAiSuggest}

                                                    className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"

                                                >

                                                    <Sparkles className="w-4 h-4 mr-2" />

                                                    AI gợi ý

                                                </button>

                                                <button

                                                    type="button"

                                                    onClick={handleOpenCriteriaAiEvaluate}

                                                    className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"

                                                >

                                                    <Sparkles className="w-4 h-4 mr-2" />

                                                    AI kiểm tra

                                                </button>

                                            </>

                                        )}

                                        <button

                                            type="button"

                                            onClick={handleOpenTemplatePicker}

                                            className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"

                                        >

                                            <FileText className="w-4 h-4 mr-2" />

                                            Áp dụng mẫu

                                        </button>

                                        {formData.type === 'criteria' && (

                                            <button

                                                type="button"

                                                onClick={() => setHideCriteriaEval((prev) => !prev)}

                                                className="inline-flex items-center px-4 py-2 text-sm rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700"

                                            >

                                                <Eye className="w-4 h-4 mr-2" />

                                                {hideCriteriaEval ? 'Hiện tiêu chí đánh giá' : 'Ẩn tiêu chí đánh giá'}

                                            </button>

                                        )}

                                        <button

                                            type="button"

                                            onClick={() => setIsFullscreen(prev => !prev)}

                                            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 hover:border-blue-700 transition-all"

                                        >

                                            {isFullscreen ? (

                                                <Minimize2 className="w-4 h-4" />

                                            ) : (

                                                <Maximize2 className="w-4 h-4" />

                                            )}

                                        </button>

                                    </div>

                                </div>



                                <div>

                                    <TinyMCEEditor

                                        ref={editorRef}

                                        value={formData.content}

                                        onChange={handleContentChange}

                                        placeholder="Nhập nội dung báo cáo..."

                                        height={isFullscreen ? 'calc(100vh - 200px)' : 600}

                                        hideCriteriaEval={hideCriteriaEval}

                                    />



                                    {formErrors.content && (

                                        <p className="text-red-500 text-sm mt-2">{formErrors.content}</p>

                                    )}

                                </div>

                            </div>



                            {(formData.type === 'standard' || formData.type === 'overall_tdg') && (

                                <div className="mt-6 p-4 border border-gray-200 rounded-xl bg-gray-50">

                                    <h4 className="text-md font-bold text-gray-900 mb-3 flex items-center gap-2">

                                        <BookOpen className="w-5 h-5 text-blue-600" />

                                        Chèn Nội Dung Báo Cáo Cấp Thấp Hơn

                                    </h4>



                                    <div className="space-y-2">

                                        {linkedCriteriaReports.map(report => (

                                            <div key={report._id} className="flex items-center justify-between p-3 border border-blue-200 bg-white rounded-lg shadow-sm">

                                                <div className="flex-1 min-w-0">

                                                    <p className="text-sm font-medium text-blue-800 truncate">

                                                        {report.name} ({report.code})

                                                    </p>

                                                    <p className="text-xs text-gray-500 flex items-center mt-1">

                                                    </p>

                                                </div>

                                                <button

                                                    type="button"

                                                    onClick={() => setLinkedCriteriaReports(prev => prev.filter(r => r._id !== report._id))}

                                                    className="p-2 text-red-500 hover:text-red-700 ml-4 rounded-lg hover:bg-red-50 transition-all"

                                                    title="Bỏ chèn"

                                                >

                                                    <X className="w-5 h-5" />

                                                </button>

                                            </div>

                                        ))}

                                        {!linkedCriteriaReports.length && (

                                            <p className="text-sm text-gray-500 italic py-2">Chưa có báo cáo cấp thấp hơn nào được chèn.</p>

                                        )}

                                    </div>



                                    <button

                                        type="button"

                                        onClick={() => {

                                            if (formData.type === 'overall_tdg') {

                                                if (!formData.programId) {

                                                    toast.error('Vui lòng chọn Chuyên đề trước khi chèn báo cáo.')

                                                    return

                                                }

                                            } else if (formData.type === 'standard') {

                                                if (!formData.standardId) {

                                                    toast.error('Vui lòng chọn Tiêu chuẩn trước khi chèn báo cáo.')



                                                    return

                                                }

                                            }

                                            setShowCriteriaReportPicker(true)

                                        }}

                                        className="flex items-center mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-xl hover:shadow-lg hover:bg-blue-700 transition-colors"

                                        disabled={

                                            formData.type === 'criteria' ||

                                            (formData.type === 'standard' && !formData.standardId) ||

                                            (formData.type === 'overall_tdg' && !formData.programId)

                                        }

                                    >

                                        <Plus className="w-4 h-4 mr-2" />

                                        Chọn & Chèn Nội Dung

                                    </button>

                                </div>

                            )}



                        



                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">

                            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">

                                <Tag className="w-6 h-6 text-blue-600" />

                                Thông tin bổ sung

                            </h2>



                            <div className="space-y-6">

                                <div>

                                    <label className="block text-sm font-semibold text-gray-700 mb-2">

                                        Tóm tắt

                                    </label>

                                    <textarea

                                        value={formData.summary}

                                        onChange={(e) => handleChange('summary', e.target.value)}

                                        rows={4}

                                        maxLength={1000}

                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"

                                        placeholder="Tóm tắt ngắn gọn về nội dung báo cáo"

                                    />

                                    <p className="text-xs text-gray-500 mt-1">

                                        {formData.summary.length}/1000 ký tự

                                    </p>

                                </div>



                                <div>

                                    <label className="block text-sm font-semibold text-gray-700 mb-2">

                                        Từ khóa

                                    </label>

                                    <div className="flex gap-3 mb-3">

                                        <input

                                            type="text"

                                            value={keywordInput}

                                            onChange={(e) => setKeywordInput(e.target.value)}

                                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}

                                            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"

                                            placeholder="Nhập từ khóa và nhấn Enter"

                                        />

                                        <button

                                            type="button"

                                            onClick={handleAddKeyword}

                                            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all font-medium"

                                        >

                                            <Plus className="w-5 h-5" />

                                        </button>

                                    </div>

                                    <div className="flex flex-wrap gap-2">

                                        {formData.keywords.map((keyword, index) => (

                                            <span

                                                key={index}

                                                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 rounded-full text-sm font-medium border border-blue-200"

                                            >

                                                {keyword}

                                                <button

                                                    type="button"

                                                    onClick={() => handleRemoveKeyword(keyword)}

                                                    className="ml-2 text-blue-500 hover:text-blue-700"

                                                >

                                                    <X className="w-4 h-4" />

                                                </button>

                                            </span>

                                        ))}

                                    </div>

                                </div>



                                <div>

                                    <label className="block text-sm font-semibold text-gray-700 mb-2">

                                        Đính kèm file báo cáo (tùy chọn)

                                    </label>

                                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 hover:border-blue-400 transition-all">

                                        <div className="text-center">

                                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">

                                                <Upload className="w-6 h-6 text-blue-600" />

                                            </div>

                                            <p className="text-sm font-medium text-gray-900 mb-1">

                                                Kéo thả file hoặc click để chọn

                                            </p>

                                            <p className="text-xs text-gray-500 mb-3">

                                                Hỗ trợ: PDF, DOC, DOCX (tối đa 50MB)

                                            </p>

                                            <input

                                                type="file"

                                                onChange={handleAttachedFileSelect}

                                                accept=".pdf,.doc,.docx"

                                                className="hidden"

                                                id="attached-file-upload"

                                            />

                                            <label

                                                htmlFor="attached-file-upload"

                                                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg cursor-pointer transition-all font-medium text-sm"

                                            >

                                                <File className="w-4 h-4 mr-2" />

                                                Chọn file

                                            </label>

                                        </div>



                                        {attachedFile && (

                                            <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">

                                                <div className="flex items-center justify-between">

                                                    <div className="flex items-center flex-1 min-w-0">

                                                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">

                                                            <File className="w-5 h-5 text-blue-600" />

                                                        </div>

                                                        <div className="min-w-0 flex-1">

                                                            <p className="text-sm font-semibold text-gray-900 truncate">

                                                                {attachedFile.name}

                                                            </p>

                                                            <p className="text-xs text-gray-500">

                                                                {(attachedFile.size / 1024 / 1024).toFixed(2)} MB

                                                            </p>

                                                        </div>

                                                    </div>

                                                    <button

                                                        type="button"

                                                        onClick={() => setAttachedFile(null)}

                                                        className="ml-3 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"

                                                    >

                                                        <X className="w-4 h-4" />

                                                    </button>

                                                </div>

                                            </div>

                                        )}

                                    </div>

                                </div>

                            </div>



                        </div>



                        <div className="flex items-center justify-end gap-4 pt-6">

                            <button

                                type="button"

                                onClick={() => router.push('/reports/reports')}

                                className="px-8 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all font-medium"

                            >

                                Hủy

                            </button>

                            <button

                                type="submit"

                                disabled={submitting}

                                className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-xl disabled:opacity-50 transition-all font-medium"

                            >

                                {submitting ? (

                                    <>

                                        <RefreshCw className="w-5 h-5 animate-spin" />

                                        <span>Đang tạo...</span>

                                    </>

                                ) : (

                                    <>

                                        <Save className="w-5 h-5" />

                                        <span>Tạo báo cáo</span>

                                    </>

                                )}

                            </button>

                        </div>

                    </form>

                </div>



            </div>



            {showEvidenceViewer && selectedEvidenceId && (

                <EvidenceViewer

                    evidenceId={selectedEvidenceId}

                    onClose={() => {

                        setShowEvidenceViewer(false)

                        setSelectedEvidenceId(null)

                    }}

                    onInsert={handleInsertEvidence}

                />

            )}

            {showTemplatePicker && (

                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">

                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">

                        <div className="px-6 py-4 border-b flex items-center justify-between">

                            <h3 className="text-lg font-bold text-gray-900">Chọn mẫu báo cáo</h3>

                            <button

                                type="button"

                                onClick={() => setShowTemplatePicker(false)}

                                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"

                            >

                                <X className="w-5 h-5" />

                            </button>

                        </div>



                        <div className="p-6 space-y-3 overflow-y-auto flex-1">

                            {loadingTemplates ? (

                                <div className="flex items-center justify-center py-8 text-gray-600 text-sm">

                                    <RefreshCw className="w-5 h-5 animate-spin mr-2" />

                                    Đang tải danh sách mẫu...

                                </div>

                            ) : templates.length === 0 ? (

                                <div className="py-6 text-center text-gray-500 text-sm">

                                    Chưa có mẫu báo cáo cho loại này.

                                </div>

                            ) : (

                                templates.map((tpl) => (

                                    <button

                                        key={tpl._id}

                                        type="button"

                                        onClick={() => {

                                            applyTemplateContent(tpl)

                                            setShowTemplatePicker(false)

                                        }}

                                        className="w-full text-left p-4 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50/60 transition-all flex justify-between items-start gap-3"

                                    >

                                        <div className="flex-1 min-w-0">

                                            <div className="flex items-center gap-2 mb-1">

                                                <p className="font-semibold text-gray-900 truncate">{tpl.name}</p>

                                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium whitespace-nowrap">

                                                    {tpl.type === 'criteria' && 'Tiêu chí'}

                                                    {tpl.type === 'standard' && 'Tiêu chuẩn'}

                                                    {tpl.type === 'overall_tdg' && 'Tổng hợp TĐG'}

                                                </span>

                                            </div>

                                            {tpl.description && (

                                                <p className="text-xs text-gray-500 line-clamp-2">{tpl.description}</p>

                                            )}

                                        </div>

                                    </button>

                                ))

                            )}

                        </div>



                        <div className="px-6 py-4 border-t flex justify-end">

                            <button

                                type="button"

                                onClick={() => setShowTemplatePicker(false)}

                                className="px-4 py-2 text-sm rounded-xl border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"

                            >

                                Đóng

                            </button>

                        </div>

                    </div>

                </div>

            )}



        </Layout>

    )

}



function TaskSelectionModal({ isOpen, reportId, reportType, standardId, criteriaId, onClose, onSelectTask, onSkip }) {

    const [tasks, setTasks] = useState([]);

    const [selectedTaskId, setSelectedTaskId] = useState('');

    const [loading, setLoading] = useState(false);



    useEffect(() => {

        if (isOpen) {

            fetchTasks();

        }

    }, [isOpen]);



    const fetchTasks = async () => {

        try {

            setLoading(true);



            let params = {

                reportType: reportType,

            };



            const safeStandardId = standardId && standardId.trim() !== '' ? standardId : null;

            const safeCriteriaId = criteriaId && criteriaId.trim() !== '' ? criteriaId : null;



            if (safeStandardId) {

                params.standardId = safeStandardId;

            }

            if (safeCriteriaId) {

                params.criteriaId = safeCriteriaId;

            }



            const response = await apiMethods.tasks.getAssignedTasks(params);



            const availableTasks = response.data.data.filter(t => !t.reportId || String(t.reportId) === String(reportId));

            setTasks(availableTasks);

        } catch (err) {

            console.error("Fetch tasks error:", err.response?.data?.message || err.message);

            toast.error("Không thể tải danh sách nhiệm vụ");

        } finally {

            setLoading(false);

        }

    };



    if (!isOpen) return null;



    return (

        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">

            <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">

                <div className="p-6 border-b">

                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">

                        <FileText className="w-6 h-6 text-indigo-600" />

                        Nộp Báo Cáo cho Nhiệm Vụ

                    </h3>

                </div>



                <div className="p-6 space-y-4 overflow-y-auto flex-1">

                    <p className="text-gray-600">

                        Báo cáo đã được tạo (Draft). Bạn có muốn liên kết và nộp nó cho một nhiệm vụ cụ thể không?

                    </p>



                    {loading ? (

                        <div className="text-center py-4">Đang tải nhiệm vụ...</div>

                    ) : tasks.length === 0 ? (

                        <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg">Không tìm thấy nhiệm vụ nào phù hợp (chưa có Report được gán, được giao cho bạn, và ở trạng thái Pending/In Progress/Rejected) để nộp.</div>

                    ) : (

                        <select

                            value={selectedTaskId}

                            onChange={(e) => setSelectedTaskId(e.target.value)}

                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-indigo-500"

                        >

                            <option value="">-- Không nộp cho Task nào (Lưu Draft) --</option>

                            {tasks.map(t => (

                                <option key={t._id} value={t._id}>

                                    {t.taskCode} - {t.description?.substring(0, 40) || '...'}

                                </option>

                            ))}

                        </select>

                    )}

                </div>



                <div className="p-6 border-t flex justify-end gap-3">

                    <button

                        onClick={() => onSkip(reportId)}

                        className="px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all font-medium"

                    >

                        Bỏ qua

                    </button>

                    <button

                        onClick={() => onSelectTask(reportId, selectedTaskId)}

                        disabled={!selectedTaskId}

                        className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-all font-medium"

                    >

                        Nộp & Chuyển Trạng Thái

                    </button>

                </div>

            </div>

        </div>

    );

}



function CriteriaReportPickerModal({ isOpen, reportType, standardId, programId, programSubCycleId, initialReports, onClose, onSelectReports }) {

    const [reports, setReports] = useState([]);

    const [loadingReports, setLoadingReports] = useState(false);

    const [selectedReports, setSelectedReports] = useState(initialReports || []);

    const isOverallTdg = reportType === 'overall_tdg';

    const isStandard = reportType === 'standard';

    const fetchReports = async () => {

        try {

            setLoadingReports(true);

            const params = {
                reportType: reportType
            };

            // Chỉ thêm vào params nếu là ID hợp lệ (không rỗng)
            if (standardId && standardId.match(/^[0-9a-fA-F]{24}$/)) {
                params.standardId = standardId;
            }
            
            if (programId && programId.match(/^[0-9a-fA-F]{24}$/)) {
                params.programId = programId;
            }

            if (programSubCycleId && programSubCycleId.match(/^[0-9a-fA-F]{24}$/)) {
                params.programSubCycleId = programSubCycleId;
            }

            const response = await apiMethods.reports.getInsertable(params);



            const fetchedReports = response.data?.data?.reports || [];



            const availableReports = fetchedReports.filter(fr => !initialReports.some(ir => ir._id === fr._id));



            setReports(availableReports);

        } catch (error) {

            console.error("Lỗi khi tải danh sách báo cáo có thể chèn:", error);

            setReports([]);

        } finally {

            setLoadingReports(false);

        }

    };



    useEffect(() => {

        if (isOpen) {

            fetchReports();

        }

    }, [isOpen, reportType, standardId, programId, programSubCycleId]);



    const handleToggleSelect = (report) => {

        setSelectedReports(prev => {

            if (prev.some(r => r._id === report._id)) {

                return prev.filter(r => r._id !== report._id);

            } else {

                return [...prev, report];

            }

        });

    };



    if (!isOpen) return null;



    const contextReady = isOverallTdg ? !!programId : (isStandard && standardId);



    return (

        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">

            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">

                <div className="p-6 border-b flex justify-between items-center">

                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">

                        <BookOpen className="w-6 h-6 text-blue-600" />

                        Chọn Báo Cáo Công Khai để Chèn (Cấp thấp hơn)

                    </h3>

                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>

                </div>



                <div className="p-6 space-y-4 overflow-y-auto flex-1">

                    {!contextReady ? (

                        <div className="bg-red-50 text-red-800 p-3 rounded-lg">Vui lòng chọn đầy đủ Chuyên đề và Tiêu chuẩn (nếu cần) để tải danh sách báo cáo phù hợp.</div>

                    ) : loadingReports ? (

                        <div className="text-center py-8">Đang tải báo cáo...</div>

                    ) : reports.length === 0 ? (

                        <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg">Không tìm thấy báo cáo đã công khai/phát hành phù hợp để chèn.</div>

                    ) : (

                        <div className="grid grid-cols-1 gap-3">

                            {reports.map(report => (

                                <div

                                    key={report._id}

                                    className={`p-4 border rounded-xl transition-all cursor-pointer flex justify-between items-center ${

                                        selectedReports.some(r => r._id === report._id)

                                            ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-200'

                                            : 'bg-white border-gray-200 hover:border-gray-400'

                                    }`}

                                    onClick={() => handleToggleSelect(report)}

                                >

                                    <div className="flex-1 min-w-0">

                                        <div className="flex items-center gap-2 mb-1">

                                            <span className="font-mono text-sm font-semibold text-gray-600">{report.code}</span>

                                            <span className={`text-xs px-2 py-0.5 rounded ${

                                                report.type === 'standard' ? 'bg-indigo-100 text-indigo-700' : 'bg-green-100 text-green-700'

                                            }`}>

                                                {getReportTypeLabel(report.type)}

                                            </span>

                                        </div>

                                        <p className="font-medium text-gray-900 truncate">{report.title}</p>

                                        <p className="text-xs text-gray-500 mt-1">

                                            {report.standard?.code && `Tiêu chuẩn ${report.standard.code}`}

                                            {report.criteria?.code && report.type === 'criteria' && ` | Tiêu chí ${report.criteria.code}`}

                                            {report.createdBy?.fullName && ` | Tác giả: ${report.createdBy.fullName}`}

                                        </p>

                                    </div>

                                    <div className="ml-4">

                                        {selectedReports.some(r => r._id === report._id) ? (

                                            <Check className="w-5 h-5 text-blue-600" />

                                        ) : (

                                            <Plus className="w-5 h-5 text-gray-400 hover:text-blue-600" />

                                        )}

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </div>



                <div className="p-6 border-t flex justify-end gap-3">

                    <button

                        onClick={onClose}

                        className="px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all font-medium"

                    >

                        Hủy

                    </button>

                    <button

                        onClick={() => onSelectReports(selectedReports)}

                        disabled={selectedReports.length === 0}

                        className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-all font-medium"

                    >

                        Chèn {selectedReports.length} Báo Cáo

                    </button>

                </div>

            </div>

        </div>

    );

}
