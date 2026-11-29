import React, { useState } from 'react'
import {
    Sparkles,
    CheckCircle2,
    X,
    Edit3,
    Trash2,
    Calendar,
    Check,
    Loader2,
    BookOpen,
    AlertCircle,
    Layers,
    Star,
    Plus
} from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'

export default function AiProposalBanner({
    proposal,
    contextData,
    onApproveSuccess,
    onDiscard
}) {
    const isCycleProposal = proposal?.actionType === 'create_cycle'
    const isStandardsProposal = proposal?.actionType === 'create_standards'
    const isCriteriaProposal = proposal?.actionType === 'create_criteria'
    const isTreeProposal = proposal?.actionType === 'create_standards_and_criteria'
    const isEvidenceProposal = proposal?.actionType === 'create_evidences'
    const [items, setItems] = useState(proposal?.items || [])
    const [isSaving, setIsSaving] = useState(false)
    const [editingTempId, setEditingTempId] = useState(null)
    const [editForm, setEditForm] = useState({})

    let user = null
    try {
        const auth = useAuth()
        user = auth?.user
    } catch (e) {}

    const userRoles = Array.isArray(user?.roles)
        ? user.roles
        : (user?.role ? [user.role] : [])
    const canCreate = userRoles.includes('admin') || userRoles.includes('manager')

    // Đồng bộ nếu prop proposal thay đổi
    React.useEffect(() => {
        if (proposal?.items) {
            setItems(proposal.items)
        }
    }, [proposal?.items])

    if (!canCreate || !proposal || !items || items.length === 0) {
        return null
    }

    // ==========================================
    // LOGIC CHO CHUYÊN ĐỀ (PROGRAMS)
    // ==========================================
    const startEditProgram = (item) => {
        setEditingTempId(item._tempId)
        setEditForm({
            name: item.name || '',
            code: item.code || '',
            effectiveDate: item.effectiveDate || '2025-01-01',
            expiryDate: item.expiryDate || '2026-12-31',
            objectives: item.objectives || ''
        })
    }

    const saveEditProgram = (tempId) => {
        const updated = items.map(it => {
            if (it._tempId === tempId) {
                return {
                    ...it,
                    ...editForm,
                    code: String(editForm.code || '').trim().toUpperCase()
                }
            }
            return it
        })
        setItems(updated)
        setEditingTempId(null)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: {
                    action: 'update-items',
                    messageId: proposal.messageId,
                    updatedItems: updated
                }
            }))
        }
    }

    const removeItem = (tempId) => {
        const updated = items.filter(it => it._tempId !== tempId)
        setItems(updated)

        if (typeof window !== 'undefined') {
            if (updated.length === 0) {
                handleDiscard()
            } else {
                window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                    detail: {
                        action: 'update-items',
                        messageId: proposal.messageId,
                        updatedItems: updated
                    }
                }))
            }
        }
    }

    const handleApprovePrograms = async () => {
        if (!items || items.length === 0) {
            toast.error('Không có dữ liệu nào để lưu!')
            return
        }

        try {
            setIsSaving(true)
            let successCount = 0
            let lastErr = ''

            for (const it of items) {
                const payload = {
                    name: String(it.name || '').trim(),
                    code: String(it.code || 'CD-DEM').trim().toUpperCase(),
                    effectiveDate: it.effectiveDate || '2025-01-01',
                    expiryDate: it.expiryDate || '2026-12-31',
                    objectives: it.objectives || '',
                    status: it.status || 'active'
                }

                try {
                    await apiMethods.programs.create(payload)
                    successCount++
                } catch (e) {
                    console.error('Lỗi khi lưu chuyên đề:', it.name, e)
                    lastErr = e?.response?.data?.message || e.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${items.length} Chuyên đề!`, {
                    duration: 4000
                })

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                        detail: {
                            action: 'approved',
                            messageId: proposal.messageId,
                            count: successCount
                        }
                    }))

                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'programs', count: successCount }
                    }))
                }

                if (onApproveSuccess) onApproveSuccess(successCount)
            } else {
                toast.error(`Lưu thất bại: ${lastErr || 'Vui lòng kiểm tra lại dữ liệu'}`)
            }
        } catch (err) {
            console.error('Lỗi tổng khi duyệt đề xuất:', err)
            toast.error('Có lỗi xảy ra khi lưu vào cơ sở dữ liệu')
        } finally {
            setIsSaving(false)
        }
    }

    // ==========================================
    // LOGIC CHO TIÊU CHUẨN (STANDARDS)
    // ==========================================
    const startEditStandard = (item) => {
        setEditingTempId(item._tempId)
        setEditForm({
            name: item.name || '',
            code: item.code || '',
            objectives: item.objectives || ''
        })
    }

    const saveEditStandard = (tempId) => {
        const updated = items.map(it => {
            if (it._tempId === tempId) {
                const codeNum = String(editForm.code || '').replace(/\D/g, '') || '1'
                return {
                    ...it,
                    name: (editForm.name || '').trim(),
                    code: codeNum.padStart(2, '0').slice(-2),
                    objectives: editForm.objectives || ''
                }
            }
            return it
        })
        setItems(updated)
        setEditingTempId(null)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: {
                    action: 'update-items',
                    messageId: proposal.messageId,
                    updatedItems: updated
                }
            }))
        }
    }

    const handleApproveStandards = async () => {
        if (!items || items.length === 0) {
            toast.error('Không có dữ liệu nào để lưu!')
            return
        }

        try {
            setIsSaving(true)
            let successCount = 0
            let lastErr = ''

            let subCycleId = contextData?.programSubCycleId || (typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null)
            let progId = contextData?.programId || (typeof window !== 'undefined' ? window.__demCurrentProgramId : null)
            let yearId = contextData?.academicYearId || (typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null)

            if (!subCycleId) {
                try {
                    const subRes = await apiMethods.programSubCycles.getAll({ status: 'active' })
                    const subs = subRes?.data?.data || []
                    const activeSub = subs.find(s => s.isCurrent) || subs[0]
                    if (activeSub) {
                        subCycleId = activeSub._id || activeSub.id
                        progId = activeSub.programId?._id || activeSub.programId || progId
                    }
                } catch (e) {
                    console.warn('Không thể tự động tìm giai đoạn:', e)
                }
            }

            for (const it of items) {
                const codeNum = String(it.code || '').replace(/\D/g, '') || String(it.order || '1')
                const payload = {
                    name: String(it.name || '').trim(),
                    code: codeNum.padStart(2, '0').slice(-2),
                    order: Number(it.order) || parseInt(codeNum, 10) || 1,
                    programSubCycleId: it.programSubCycleId || subCycleId,
                    ...(progId ? { programId: progId } : {}),
                    ...(yearId ? { academicYearId: yearId } : {}),
                    objectives: it.objectives || '',
                    evaluationCriteria: it.evaluationCriteria || []
                }

                try {
                    await apiMethods.standards.create(payload)
                    successCount++
                } catch (e) {
                    console.error('Lỗi khi lưu tiêu chuẩn:', it.name, e)
                    lastErr = e?.response?.data?.message || e.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${items.length} Tiêu chuẩn!`, {
                    duration: 4000
                })

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                        detail: {
                            action: 'approved',
                            messageId: proposal.messageId,
                            count: successCount
                        }
                    }))

                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'standards', count: successCount }
                    }))
                }

                if (onApproveSuccess) onApproveSuccess(successCount)
            } else {
                toast.error(`Lưu thất bại: ${lastErr || 'Vui lòng kiểm tra lại dữ liệu'}`)
            }
        } catch (err) {
            console.error('Lỗi khi duyệt tiêu chuẩn:', err)
            toast.error('Có lỗi xảy ra khi lưu vào cơ sở dữ liệu')
        } finally {
            setIsSaving(false)
        }
    }

    // ==========================================
    // LOGIC CHO TIÊU CHÍ (CRITERIA)
    // ==========================================
    const startEditCriteria = (crit) => {
        setEditingTempId(crit._tempId)
        setEditForm({
            name: crit.name || '',
            code: crit.code || '',
            requirements: crit.requirements || '',
            guidelines: crit.guidelines || ''
        })
    }

    const saveEditCriteria = (tempId) => {
        const updated = items.map(crit => {
            if (crit._tempId === tempId) {
                const cCode = String(editForm.code || '').replace(/\D/g, '').padStart(2, '0').slice(-2)
                return {
                    ...crit,
                    ...editForm,
                    code: cCode,
                    fullCode: crit.standardCode ? `${crit.standardCode}.${parseInt(cCode, 10) || 1}` : (crit.fullCode || cCode)
                }
            }
            return crit
        })
        setItems(updated)
        setEditingTempId(null)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: {
                    action: 'update-items',
                    messageId: proposal.messageId,
                    updatedItems: updated
                }
            }))
        }
    }

    const handleApproveCriteria = async () => {
        if (!items || items.length === 0) {
            toast.error('Không có dữ liệu nào để lưu!')
            return
        }

        try {
            setIsSaving(true)
            let successCount = 0
            let lastErr = ''

            let subCycleId = contextData?.programSubCycleId || (typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null)
            let progId = contextData?.programId || (typeof window !== 'undefined' ? window.__demCurrentProgramId : null)
            let yearId = contextData?.academicYearId || (typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null)
            let standardId = contextData?.standardId || (typeof window !== 'undefined' ? window.__demCurrentStandardId : null)

            const yearHeaders = yearId ? { 'x-academic-year': String(yearId) } : undefined

            for (const it of items) {
                const codeNum = String(it.code || '').replace(/\D/g, '') || String(it.order || '1')
                const targetStdId = it.standardId || standardId

                const payload = {
                    name: String(it.name || '').trim(),
                    code: codeNum.padStart(2, '0').slice(-2),
                    order: Number(it.order) || parseInt(codeNum, 10) || 1,
                    standardId: targetStdId,
                    programSubCycleId: it.programSubCycleId || subCycleId,
                    ...(progId ? { programId: progId } : {}),
                    academicYearId: it.academicYearId || yearId,
                    requirements: it.requirements || '',
                    guidelines: it.guidelines || '',
                    status: it.status || 'active'
                }

                try {
                    await apiMethods.criteria.create(payload, yearHeaders)
                    successCount++
                } catch (e) {
                    console.error('Lỗi khi lưu tiêu chí:', it.name, e)
                    lastErr = e?.response?.data?.message || e.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${items.length} Tiêu chí!`, {
                    duration: 4000
                })

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                        detail: {
                            action: 'approved',
                            messageId: proposal.messageId,
                            count: successCount
                        }
                    }))

                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'criteria', count: successCount }
                    }))
                }

                if (onApproveSuccess) onApproveSuccess(successCount)
            } else {
                toast.error(`Lưu thất bại: ${lastErr || 'Vui lòng kiểm tra lại dữ liệu'}`)
            }
        } catch (err) {
            console.error('Lỗi khi duyệt tiêu chí:', err)
            toast.error('Có lỗi xảy ra khi lưu vào cơ sở dữ liệu')
        } finally {
            setIsSaving(false)
        }
    }

    // ==========================================
    // LOGIC CHO CÂY MINH CHỨNG (STANDARDS & CRITERIA)
    // ==========================================
    const startEditTreeStandard = (std) => {
        setEditingTempId(std._tempId)
        setEditForm({
            name: std.name || '',
            code: std.code || ''
        })
    }

    const saveEditTreeStandard = (tempId) => {
        const updated = items.map(std => {
            if (std._tempId === tempId) {
                return {
                    ...std,
                    name: (editForm.name || '').trim(),
                    code: String(editForm.code || std.code).padStart(2, '0').slice(-2)
                }
            }
            return std
        })
        setItems(updated)
        setEditingTempId(null)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: { action: 'update-items', messageId: proposal.messageId, updatedItems: updated }
            }))
        }
    }

    const removeTreeStandard = (tempId) => {
        const updated = items.filter(std => std._tempId !== tempId)
        setItems(updated)
        if (updated.length === 0) {
            handleDiscard()
        } else if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: { action: 'update-items', messageId: proposal.messageId, updatedItems: updated }
            }))
        }
    }

    const startEditTreeCriteria = (crit) => {
        setEditingTempId(crit._tempId)
        setEditForm({
            name: crit.name || '',
            code: crit.code || ''
        })
    }

    const saveEditTreeCriteria = (stdTempId, critTempId) => {
        const updated = items.map(std => {
            if (std._tempId === stdTempId) {
                const updatedCrits = (std.criteria || []).map(c => {
                    if (c._tempId === critTempId) {
                        return {
                            ...c,
                            name: (editForm.name || '').trim()
                        }
                    }
                    return c
                })
                return { ...std, criteria: updatedCrits }
            }
            return std
        })
        setItems(updated)
        setEditingTempId(null)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: { action: 'update-items', messageId: proposal.messageId, updatedItems: updated }
            }))
        }
    }

    const removeTreeCriteria = (stdTempId, critTempId) => {
        const updated = items.map(std => {
            if (std._tempId === stdTempId) {
                const updatedCrits = (std.criteria || []).filter(c => c._tempId !== critTempId)
                return { ...std, criteria: updatedCrits }
            }
            return std
        })
        setItems(updated)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: { action: 'update-items', messageId: proposal.messageId, updatedItems: updated }
            }))
        }
    }

    const addTreeCriteria = (stdTempId) => {
        const updated = items.map(std => {
            if (std._tempId === stdTempId) {
                const currentCrits = std.criteria || []
                const nextOrder = currentCrits.length + 1
                const newCrit = {
                    _tempId: `crit-${std.order}-${nextOrder}-${Date.now()}`,
                    code: String(nextOrder).padStart(2, '0'),
                    fullCode: `${std.order || std.code}.${nextOrder}`,
                    order: nextOrder,
                    name: `Tiêu chí ${std.order || std.code}.${nextOrder}`,
                    requirements: `Yêu cầu đánh giá tiêu chí ${std.order || std.code}.${nextOrder}`
                }
                return { ...std, criteria: [...currentCrits, newCrit] }
            }
            return std
        })
        setItems(updated)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: { action: 'update-items', messageId: proposal.messageId, updatedItems: updated }
            }))
        }
    }

    const handleApproveTree = async () => {
        if (!items || items.length === 0) {
            toast.error('Không có dữ liệu Tiêu chuẩn - Tiêu chí nào để lưu!')
            return
        }

        try {
            setIsSaving(true)
            let createdStdCount = 0
            let createdCritCount = 0
            let lastErr = ''

            let subCycleId = contextData?.programSubCycleId || (typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null)
            let progId = contextData?.programId || (typeof window !== 'undefined' ? window.__demCurrentProgramId : null)
            let yearId = contextData?.academicYearId || (typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null)

            if (!subCycleId) {
                try {
                    const subRes = await apiMethods.programSubCycles.getAll({ status: 'active' })
                    const subs = subRes?.data?.data || []
                    const activeSub = subs.find(s => s.isCurrent) || subs[0]
                    if (activeSub) {
                        subCycleId = activeSub._id || activeSub.id
                        progId = activeSub.programId?._id || activeSub.programId || progId
                    }
                } catch (e) {
                    console.warn('Không thể tự động tìm giai đoạn:', e)
                }
            }

            const yearHeaders = yearId ? { 'x-academic-year': String(yearId) } : undefined

            for (const std of items) {
                const stdCodeNum = String(std.code || '').replace(/\D/g, '') || String(std.order || '1')
                const stdCode = stdCodeNum.padStart(2, '0').slice(-2)

                let targetStdId = null

                try {
                    const stdPayload = {
                        name: String(std.name || `Tiêu chuẩn ${stdCode}`).trim(),
                        code: stdCode,
                        order: Number(std.order) || parseInt(stdCode, 10) || 1,
                        programSubCycleId: std.programSubCycleId || subCycleId,
                        ...(progId ? { programId: progId } : {}),
                        ...(yearId ? { academicYearId: yearId } : {}),
                        objectives: std.objectives || `Tiêu chuẩn ${stdCode}: ${std.name}`,
                        evaluationCriteria: []
                    }
                    const resStd = await apiMethods.standards.create(stdPayload, yearHeaders)
                    const createdStd = resStd?.data?.data || resStd?.data
                    targetStdId = createdStd?._id || createdStd?.id
                    createdStdCount++
                } catch (errStd) {
                    console.warn(`Tiêu chuẩn ${stdCode} không thể tạo mới, thử tìm tiêu chuẩn hiện có:`, errStd)
                    lastErr = errStd?.response?.data?.message || errStd.message

                    try {
                        const existingRes = await apiMethods.standards.getAll({
                            programSubCycleId: subCycleId,
                            ...(progId ? { programId: progId } : {})
                        }, yearHeaders)
                        const existingList = existingRes?.data?.data?.standards || existingRes?.data?.data || []
                        const found = existingList.find(s => String(s.code).padStart(2, '0') === stdCode)
                        if (found) {
                            targetStdId = found._id || found.id
                        }
                    } catch (findErr) {
                        console.error('Không thể tìm tiêu chuẩn hiện có:', findErr)
                    }
                }

                if (targetStdId && Array.isArray(std.criteria) && std.criteria.length > 0) {
                    for (const crit of std.criteria) {
                        try {
                            const critCodeNum = String(crit.code || '').replace(/\D/g, '') || String(crit.order || '1')
                            const critCode = critCodeNum.padStart(2, '0').slice(-2)
                            const critPayload = {
                                standardId: targetStdId,
                                name: String(crit.name || `Tiêu chí ${std.order || stdCode}.${critCode}`).trim(),
                                code: critCode,
                                order: Number(crit.order) || parseInt(critCode, 10) || 1,
                                requirements: crit.requirements || crit.name || `Yêu cầu đánh giá tiêu chí ${stdCode}.${critCode}`,
                                guidelines: crit.guidelines || ''
                            }
                            await apiMethods.criteria.create(critPayload, yearHeaders)
                            createdCritCount++
                        } catch (critErr) {
                            console.error('Lỗi khi tạo tiêu chí:', crit.name, critErr)
                            lastErr = critErr?.response?.data?.message || critErr.message
                        }
                    }
                }
            }

            if (createdStdCount > 0 || createdCritCount > 0) {
                toast.success(`Đã duyệt thành công ${createdStdCount} Tiêu chuẩn và ${createdCritCount} Tiêu chí vào Cây Minh Chứng!`, {
                    duration: 5000
                })

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                        detail: {
                            action: 'approved',
                            messageId: proposal.messageId,
                            count: createdStdCount + createdCritCount
                        }
                    }))

                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'tree', count: createdStdCount }
                    }))
                }

                if (onApproveSuccess) onApproveSuccess(createdStdCount)
            } else {
                toast.error(`Lưu thất bại: ${lastErr || 'Vui lòng kiểm tra lại dữ liệu'}`)
            }
        } catch (err) {
            console.error('Lỗi duyệt Cây minh chứng:', err)
            toast.error('Có lỗi xảy ra khi lưu vào cơ sở dữ liệu')
        } finally {
            setIsSaving(false)
        }
    }

    // ==========================================
    // LOGIC CHO MINH CHỨNG (EVIDENCES)
    // ==========================================
    const startEditEvidence = (ev) => {
        setEditingTempId(ev._tempId)
        setEditForm({
            name: ev.name || '',
            code: ev.code || '',
            documentNumber: ev.documentNumber || '',
            issuingAgency: ev.issuingAgency || '',
            description: ev.description || ''
        })
    }

    const saveEditEvidence = (tempId) => {
        const updated = items.map(ev => {
            if (ev._tempId === tempId) {
                return {
                    ...ev,
                    ...editForm,
                    code: String(editForm.code || ev.code).trim().toUpperCase()
                }
            }
            return ev
        })
        setItems(updated)
        setEditingTempId(null)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: { action: 'update-items', messageId: proposal.messageId, updatedItems: updated }
            }))
        }
    }

    const handleApproveEvidences = async () => {
        if (!items || items.length === 0) {
            toast.error('Không có Minh chứng nào để lưu!')
            return
        }

        try {
            setIsSaving(true)
            let successCount = 0
            let lastErr = ''

            let subCycleId = contextData?.programSubCycleId || (typeof window !== 'undefined' ? window.__demCurrentProgramSubCycleId : null)
            let progId = contextData?.programId || (typeof window !== 'undefined' ? window.__demCurrentProgramId : null)
            let yearId = contextData?.academicYearId || (typeof window !== 'undefined' ? window.__demCurrentAcademicYearId : null)

            const yearHeaders = yearId ? { 'x-academic-year': String(yearId) } : undefined

            for (const ev of items) {
                const payload = {
                    name: String(ev.name || '').trim(),
                    code: String(ev.code || '').trim().toUpperCase(),
                    description: ev.description || '',
                    programId: ev.programId || progId,
                    programSubCycleId: ev.programSubCycleId || subCycleId,
                    academicYearId: ev.academicYearId || yearId,
                    standardId: ev.standardId,
                    criteriaId: ev.criteriaId,
                    documentNumber: ev.documentNumber || '',
                    issuingAgency: ev.issuingAgency || '',
                    issueDate: ev.issueDate || new Date().toISOString(),
                    effectiveDate: ev.effectiveDate || new Date().toISOString(),
                    status: 'new'
                }

                try {
                    await apiMethods.evidences.create(payload, yearHeaders)
                    successCount++
                } catch (e) {
                    console.error('Lỗi khi lưu minh chứng:', ev.name, e)
                    lastErr = e?.response?.data?.message || e.message
                }
            }

            if (successCount > 0) {
                toast.success(`Đã duyệt thành công ${successCount}/${items.length} Minh chứng vào Cây Minh Chứng!`, {
                    duration: 5000
                })

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                        detail: {
                            action: 'approved',
                            messageId: proposal.messageId,
                            count: successCount
                        }
                    }))

                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'tree', count: successCount }
                    }))
                }

                if (onApproveSuccess) onApproveSuccess(successCount)
            } else {
                toast.error(`Lưu thất bại: ${lastErr || 'Vui lòng kiểm tra lại dữ liệu'}`)
            }
        } catch (err) {
            console.error('Lỗi khi duyệt minh chứng:', err)
            toast.error('Có lỗi xảy ra khi lưu vào cơ sở dữ liệu')
        } finally {
            setIsSaving(false)
        }
    }

    // ==========================================
    // LOGIC CHO CHU KỲ & GIAI ĐOẠN (CYCLES)
    // ==========================================
    const cycle = items[0] || {}

    const updateCycleField = (field, val) => {
        const updatedCycle = { ...cycle, [field]: val }
        const updated = [updatedCycle]
        setItems(updated)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: {
                    action: 'update-items',
                    messageId: proposal.messageId,
                    updatedItems: updated
                }
            }))
        }
    }

    const updateSubCycleField = (idx, field, val) => {
        const currentSubCycles = Array.isArray(cycle.subCycles) ? [...cycle.subCycles] : []
        if (!currentSubCycles[idx]) return

        if (field === 'isCurrent') {
            currentSubCycles.forEach((sc, i) => {
                sc.isCurrent = (i === idx)
            })
        } else {
            currentSubCycles[idx] = { ...currentSubCycles[idx], [field]: val }
        }

        updateCycleField('subCycles', currentSubCycles)
    }

    const removeSubCycle = (idx) => {
        const currentSubCycles = Array.isArray(cycle.subCycles) ? [...cycle.subCycles] : []
        const filtered = currentSubCycles.filter((_, i) => i !== idx)
        if (filtered.length > 0 && !filtered.some(sc => sc.isCurrent)) {
            filtered[0].isCurrent = true
        }
        updateCycleField('subCycles', filtered)
    }

    const addSubCycle = () => {
        const currentSubCycles = Array.isArray(cycle.subCycles) ? [...cycle.subCycles] : []
        const nextOrder = currentSubCycles.length + 1
        const newSc = {
            name: `Giai đoạn ${nextOrder}`,
            startDate: cycle.startDate || '2025-01-01',
            endDate: cycle.endDate || '2030-12-31',
            order: nextOrder,
            isCurrent: currentSubCycles.length === 0,
            status: 'active'
        }
        updateCycleField('subCycles', [...currentSubCycles, newSc])
    }

    const handleApproveCycle = async () => {
        if (!cycle.name || !cycle.startYear || !cycle.endYear) {
            toast.error('Vui lòng điền đầy đủ tên và năm của Chu kỳ!')
            return
        }

        try {
            setIsSaving(true)

            const normalizedSubCycles = (Array.isArray(cycle.subCycles) ? cycle.subCycles : [])
                .map((sc, idx) => ({
                    name: String(sc?.name || '').trim(),
                    startDate: sc?.startDate || undefined,
                    endDate: sc?.endDate || undefined,
                    status: sc?.status || 'active',
                    isCurrent: !!sc?.isCurrent,
                    order: typeof sc?.order === 'number' ? sc.order : (idx + 1)
                }))
                .filter(sc => sc.name)

            const payload = {
                name: String(cycle.name).trim(),
                code: `${cycle.startYear}-${cycle.endYear}`,
                startYear: Number(cycle.startYear),
                endYear: Number(cycle.endYear),
                startDate: cycle.startDate || `${cycle.startYear}-01-01`,
                endDate: cycle.endDate || `${cycle.endYear}-12-31`,
                description: cycle.description || '',
                status: cycle.status || 'active',
                isCurrent: !!cycle.isCurrent,
                subCycles: normalizedSubCycles
            }

            const res = await apiMethods.academicYears.create(payload)
            const result = res?.data || {}

            if (result.success || result.data) {
                const createdYear = result.data || result
                const newYearId = String(createdYear?._id || createdYear?.id || '')
                const yearHeaders = newYearId ? { 'x-academic-year': newYearId } : undefined

                // Tạo các giai đoạn con nếu chưa tự tạo
                if (newYearId && normalizedSubCycles.length > 0) {
                    try {
                        for (const sc of normalizedSubCycles) {
                            await apiMethods.academicYearSubCycles.create({
                                name: sc.name,
                                startDate: sc.startDate || undefined,
                                endDate: sc.endDate || undefined,
                                order: sc.order,
                                status: sc.status || 'active',
                                isCurrent: sc.isCurrent
                            }, yearHeaders).catch(() => {})
                        }
                    } catch (scErr) {
                        console.warn('Cảnh báo khi lưu SubCycles:', scErr)
                    }
                }

                toast.success(`Đã duyệt thành công ${payload.name}!`, { duration: 4000 })

                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                        detail: { action: 'approved', messageId: proposal.messageId }
                    }))

                    window.dispatchEvent(new CustomEvent('dem:data-refresh', {
                        detail: { type: 'academic-years' }
                    }))
                }

                if (onApproveSuccess) onApproveSuccess()
            } else {
                toast.error(result?.message || 'Không thể tạo Chu kỳ Đánh giá')
            }
        } catch (err) {
            console.error('Lỗi duyệt Chu kỳ:', err)
            toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi tạo Chu kỳ')
        } finally {
            setIsSaving(false)
        }
    }

    // ==========================================
    // HỦY TOÀN BỘ ĐỀ XUẤT
    // ==========================================
    const handleDiscard = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('dem:ai-proposal-action', {
                detail: {
                    action: 'discarded',
                    messageId: proposal.messageId
                }
            }))
        }

        if (onDiscard) onDiscard()
        toast('Đã hủy bỏ đề xuất dữ liệu')
    }

    return (
        <div className="bg-gradient-to-br from-white via-sky-50/40 to-blue-50/30 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border-2 border-sky-400/80 dark:border-sky-600 rounded-2xl shadow-md overflow-hidden mb-6 transition-all animate-fadeIn">
            {/* Header: Tiêu đề & Cụm 2 nút Duyệt / Hủy */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-sky-500/10 via-blue-500/5 to-indigo-500/10 dark:from-sky-950/60 dark:to-slate-850 border-b border-sky-200/80 dark:border-sky-800/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-sm flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-white animate-pulse" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                                {isEvidenceProposal
                                    ? 'Đề xuất Minh chứng cho Cây Minh Chứng'
                                    : isTreeProposal
                                    ? 'Đề xuất Cây Minh Chứng (Tiêu chuẩn & Tiêu chí)'
                                    : isCycleProposal
                                        ? 'Đề xuất tạo Chu kỳ mới'
                                        : isStandardsProposal
                                            ? 'Đề xuất Tiêu chuẩn từ Trợ lý sử dụng hệ thống'
                                            : isCriteriaProposal
                                                ? 'Đề xuất Tiêu chí từ Trợ lý sử dụng hệ thống'
                                                : 'Đề xuất dữ liệu từ Trợ lý sử dụng hệ thống'}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                                {isEvidenceProposal
                                    ? `${items.length} Minh chứng`
                                    : isTreeProposal
                                    ? `${items.length} Tiêu chuẩn (${items.reduce((s, it) => s + (it.criteria?.length || 0), 0)} Tiêu chí)`
                                    : isCycleProposal
                                        ? `${cycle.name || 'Chu kỳ'}`
                                        : isStandardsProposal
                                            ? `${items.length} Tiêu chuẩn`
                                            : isCriteriaProposal
                                                ? `${items.length} Tiêu chí`
                                                : `${items.length} Chuyên đề`}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {isEvidenceProposal
                                ? 'Dữ liệu Minh chứng do Trợ lý sử dụng hệ thống chuẩn bị theo Tiêu chuẩn và Tiêu chí yêu cầu. Bạn có thể kiểm tra hoặc bấm Duyệt để lưu trực tiếp vào Cây Minh Chứng.'
                                : isTreeProposal
                                ? 'Dữ liệu Cây Minh Chứng gồm Tiêu chuẩn và các Tiêu chí con do Trợ lý chuẩn bị theo Chuyên đề và Giai đoạn hiện tại. Bạn có thể kiểm tra hoặc bấm Duyệt để lưu trực tiếp vào Cây Minh Chứng.'
                                : isCycleProposal
                                    ? 'Dữ liệu Chu kỳ và các Giai đoạn con được Trợ lý sử dụng hệ thống chuẩn bị theo yêu cầu. Bạn có thể kiểm tra hoặc bấm Duyệt để lưu trực tiếp.'
                                    : isStandardsProposal
                                        ? 'Dữ liệu Tiêu chuẩn do Trợ lý sử dụng hệ thống trích xuất và chuẩn hóa theo yêu cầu. Bạn có thể kiểm tra hoặc bấm Duyệt để lưu trực tiếp vào hệ thống.'
                                        : isCriteriaProposal
                                            ? `Dữ liệu Tiêu chí do Trợ lý sử dụng hệ thống chuẩn bị cho ${items[0]?.standardName ? `Tiêu chuẩn: ${items[0].standardName}` : 'Tiêu chuẩn đã chọn'}. Bạn có thể kiểm tra hoặc bấm Duyệt để lưu trực tiếp.`
                                            : 'Dữ liệu do Trợ lý sử dụng hệ thống gợi ý theo yêu cầu của bạn. Bạn có thể kiểm tra, chỉnh sửa hoặc bấm Duyệt để lưu trực tiếp vào hệ thống.'}
                        </p>
                    </div>
                </div>

                {/* Cụm 2 nút DUYỆT & HỦY */}
                <div className="flex items-center gap-2.5 ml-auto">
                    <button
                        type="button"
                        onClick={handleDiscard}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/80 shadow-xs hover:shadow transition-all disabled:opacity-50"
                        title="Hủy đề xuất này"
                    >
                        <X className="w-4 h-4 text-rose-500" />
                        <span>Hủy</span>
                    </button>

                    <button
                        type="button"
                        onClick={isEvidenceProposal ? handleApproveEvidences : isTreeProposal ? handleApproveTree : isCycleProposal ? handleApproveCycle : isStandardsProposal ? handleApproveStandards : isCriteriaProposal ? handleApproveCriteria : handleApprovePrograms}
                        disabled={isSaving || items.length === 0}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 active:bg-sky-700 shadow-sm hover:shadow-md transition-all disabled:opacity-50"
                        title={isEvidenceProposal ? 'Duyệt các minh chứng này vào Cây Minh Chứng' : isTreeProposal ? 'Duyệt bộ Tiêu chuẩn và Tiêu chí vào Cây Minh Chứng' : isCycleProposal ? 'Duyệt chu kỳ này' : isStandardsProposal ? 'Duyệt các tiêu chuẩn này' : isCriteriaProposal ? 'Duyệt các tiêu chí này vào hệ thống' : 'Duyệt các chuyên đề này'}
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Đang duyệt...</span>
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="w-4 h-4 text-white stroke-[2.5]" />
                                <span>Duyệt</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* NỘI DUNG MINH CHỨNG (NẾU LÀ ACTION CREATE_EVIDENCES) */}
            {isEvidenceProposal ? (
                <div className="p-5 space-y-3">
                    {items.map((ev, evIdx) => {
                        const isEditing = editingTempId === ev._tempId
                        return (
                            <div
                                key={ev._tempId || evIdx}
                                className="bg-white dark:bg-slate-900 rounded-xl border border-sky-200 dark:border-slate-800 p-4 shadow-2xs space-y-2.5 transition-all"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[280px]">
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                value={editForm.code}
                                                onChange={(e) => setEditForm(s => ({ ...s, code: e.target.value.toUpperCase() }))}
                                                className="px-2.5 py-1 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-950 border border-sky-400 rounded-lg w-36 uppercase"
                                                placeholder="Mã minh chứng..."
                                            />
                                        ) : (
                                            <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                                {ev.code}
                                            </span>
                                        )}

                                        {ev.standardCode && (
                                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-100 dark:border-sky-800 truncate max-w-[200px]" title={ev.standardName}>
                                                Tiêu chuẩn {ev.standardCode}
                                            </span>
                                        )}

                                        {ev.criteriaCode && (
                                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-100 dark:border-amber-800 truncate max-w-[240px]" title={ev.criteriaName}>
                                                Tiêu chí {ev.criteriaCode}: {ev.criteriaName}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5 ml-auto">
                                        {isEditing ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => saveEditEvidence(ev._tempId)}
                                                    className="p-1 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                                    title="Lưu"
                                                >
                                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingTempId(null)}
                                                    className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
                                                    title="Hủy"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => startEditEvidence(ev)}
                                                    className="p-1 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800"
                                                    title="Sửa minh chứng"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(ev._tempId)}
                                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800"
                                                    title="Xóa minh chứng"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {isEditing ? (
                                    <div className="space-y-2 pt-1">
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Tên minh chứng</label>
                                            <input
                                                type="text"
                                                value={editForm.name}
                                                onChange={(e) => setEditForm(s => ({ ...s, name: e.target.value }))}
                                                className="w-full px-2.5 py-1 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-sky-400 rounded-lg"
                                                placeholder="Tên minh chứng..."
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Số hiệu văn bản</label>
                                                <input
                                                    type="text"
                                                    value={editForm.documentNumber}
                                                    onChange={(e) => setEditForm(s => ({ ...s, documentNumber: e.target.value }))}
                                                    className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Cơ quan ban hành</label>
                                                <input
                                                    type="text"
                                                    value={editForm.issuingAgency}
                                                    onChange={(e) => setEditForm(s => ({ ...s, issuingAgency: e.target.value }))}
                                                    className="w-full px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Mô tả chi tiết</label>
                                            <textarea
                                                rows={2}
                                                value={editForm.description}
                                                onChange={(e) => setEditForm(s => ({ ...s, description: e.target.value }))}
                                                className="w-full px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-800 dark:text-white leading-snug">
                                            {ev.name}
                                        </h4>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {ev.documentNumber && (
                                                <span>Số hiệu: <strong className="text-slate-700 dark:text-slate-300">{ev.documentNumber}</strong></span>
                                            )}
                                            {ev.issuingAgency && (
                                                <span>Nơi ban hành: <strong className="text-slate-700 dark:text-slate-300">{ev.issuingAgency}</strong></span>
                                            )}
                                        </div>
                                        {ev.description && (
                                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 italic">
                                                {ev.description}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            ) : isTreeProposal ? (
                <div className="p-5 space-y-4">
                    {items.map((std, stdIdx) => {
                        const isEditingStd = editingTempId === std._tempId
                        return (
                            <div
                                key={std._tempId || stdIdx}
                                className="bg-white dark:bg-slate-900 rounded-xl border border-sky-200 dark:border-slate-800 p-4 shadow-2xs space-y-3"
                            >
                                {/* Hàng Tiêu Chuẩn */}
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-100 dark:border-slate-800">
                                    <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
                                        <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 flex-shrink-0">
                                            Tiêu chuẩn {std.code}
                                        </span>
                                        {isEditingStd ? (
                                            <input
                                                type="text"
                                                value={editForm.name}
                                                onChange={(e) => setEditForm(s => ({ ...s, name: e.target.value }))}
                                                className="flex-1 px-2.5 py-1 text-sm font-bold bg-slate-50 dark:bg-slate-950 border border-sky-400 rounded-lg focus:ring-2 focus:ring-sky-500"
                                                placeholder="Tên tiêu chuẩn..."
                                            />
                                        ) : (
                                            <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                                                {std.name}
                                            </h4>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        {isEditingStd ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => saveEditTreeStandard(std._tempId)}
                                                    className="p-1 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                                    title="Lưu"
                                                >
                                                    <Check className="w-4 h-4 stroke-[2.5]" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingTempId(null)}
                                                    className="p-1 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
                                                    title="Hủy"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => startEditTreeStandard(std)}
                                                    className="p-1 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800"
                                                    title="Sửa tiêu chuẩn"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeTreeStandard(std._tempId)}
                                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800"
                                                    title="Xóa tiêu chuẩn"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Danh sách Tiêu chí con */}
                                <div className="space-y-1.5 pl-2 sm:pl-4 border-l-2 border-sky-300 dark:border-sky-700/60">
                                    <div className="flex items-center justify-between pb-1">
                                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                            Tiêu chí con ({std.criteria?.length || 0})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => addTreeCriteria(std._tempId)}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-sky-50 dark:bg-sky-950/80 rounded-md"
                                        >
                                            <Plus className="w-3 h-3" />
                                            <span>Thêm tiêu chí</span>
                                        </button>
                                    </div>

                                    {(std.criteria || []).map((crit, critIdx) => {
                                        const isEditingCrit = editingTempId === crit._tempId
                                        return (
                                            <div
                                                key={crit._tempId || critIdx}
                                                className="p-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                                            >
                                                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                                                    <span className="px-2 py-0.5 rounded font-mono font-bold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 text-[11px] flex-shrink-0">
                                                        {crit.fullCode || `${std.order || std.code}.${crit.code}`}
                                                    </span>
                                                    {isEditingCrit ? (
                                                        <input
                                                            type="text"
                                                            value={editForm.name}
                                                            onChange={(e) => setEditForm(s => ({ ...s, name: e.target.value }))}
                                                            className="flex-1 px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-sky-400 rounded-md"
                                                            placeholder="Tên tiêu chí..."
                                                        />
                                                    ) : (
                                                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                            {crit.name}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    {isEditingCrit ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => saveEditTreeCriteria(std._tempId, crit._tempId)}
                                                                className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                                                title="Lưu"
                                                            >
                                                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingTempId(null)}
                                                                className="p-1 rounded bg-slate-100 text-slate-500 hover:bg-slate-200"
                                                                title="Hủy"
                                                            >
                                                                <X className="w-3.5 h-3.5" />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditTreeCriteria(crit)}
                                                                className="p-1 rounded text-slate-400 hover:text-sky-600 hover:bg-white dark:hover:bg-slate-800"
                                                                title="Sửa tiêu chí"
                                                            >
                                                                <Edit3 className="w-3 h-3" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeTreeCriteria(std._tempId, crit._tempId)}
                                                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800"
                                                                title="Xóa tiêu chí"
                                                            >
                                                                <Trash2 className="w-3 h-3" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : isCycleProposal ? (
                <div className="p-5 space-y-4">
                    {/* Hàng thông tin tổng quan của Chu kỳ */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-sky-200 dark:border-slate-800 shadow-2xs">
                        <div className="md:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Tên Chu kỳ
                            </label>
                            <input
                                type="text"
                                value={cycle.name || ''}
                                onChange={(e) => updateCycleField('name', e.target.value)}
                                className="w-full px-3 py-1.5 text-sm font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Năm (Bắt đầu - Kết thúc)
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    value={cycle.startYear || 2025}
                                    onChange={(e) => updateCycleField('startYear', parseInt(e.target.value) || 2025)}
                                    className="w-1/2 px-2.5 py-1.5 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                />
                                <span className="text-slate-400">→</span>
                                <input
                                    type="number"
                                    value={cycle.endYear || 2030}
                                    onChange={(e) => updateCycleField('endYear', parseInt(e.target.value) || 2030)}
                                    className="w-1/2 px-2.5 py-1.5 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Thời gian hiệu lực
                            </label>
                            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 py-1.5">
                                <Calendar className="w-4 h-4 text-sky-500" />
                                <span>{cycle.startDate || `${cycle.startYear}-01-01`} → {cycle.endDate || `${cycle.endYear}-12-31`}</span>
                            </div>
                        </div>
                    </div>

                    {/* Danh sách Giai đoạn con (SubCycles) */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                                <Layers className="w-4 h-4 text-sky-500" />
                                <span>Các Giai đoạn con ({cycle.subCycles?.length || 0} giai đoạn)</span>
                            </h4>
                            <button
                                type="button"
                                onClick={addSubCycle}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 dark:bg-sky-950/80 border border-sky-200 dark:border-sky-800 rounded-lg transition-colors"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm giai đoạn</span>
                            </button>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-sky-200 dark:border-slate-800">
                            <table className="w-full border-collapse">
                                <thead className="bg-sky-50/60 dark:bg-slate-850/80 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-sky-200/80 dark:border-slate-800">
                                    <tr>
                                        <th className="px-3 py-2.5 text-center w-[6%]">STT</th>
                                        <th className="px-4 py-2.5 text-left w-[40%]">Tên Giai đoạn</th>
                                        <th className="px-4 py-2.5 text-center w-[25%]">Khoảng thời gian</th>
                                        <th className="px-4 py-2.5 text-center w-[18%]">Giai đoạn chính</th>
                                        <th className="px-3 py-2.5 text-center w-[11%]">Xóa</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-sky-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                                    {(cycle.subCycles || []).map((sc, scIdx) => (
                                        <tr key={scIdx} className="hover:bg-sky-50/40 dark:hover:bg-slate-800/40 transition-colors">
                                            <td className="px-3 py-2.5 text-center text-xs font-bold text-slate-400">
                                                #{scIdx + 1}
                                            </td>
                                            <td className="px-4 py-2.5 text-left">
                                                <input
                                                    type="text"
                                                    value={sc.name || ''}
                                                    onChange={(e) => updateSubCycleField(scIdx, 'name', e.target.value)}
                                                    className="w-full px-2.5 py-1 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-1 focus:ring-sky-500"
                                                />
                                            </td>
                                            <td className="px-4 py-2.5 text-center">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <input
                                                        type="date"
                                                        value={sc.startDate || ''}
                                                        onChange={(e) => updateSubCycleField(scIdx, 'startDate', e.target.value)}
                                                        className="px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                                    />
                                                    <span className="text-slate-400 text-xs">→</span>
                                                    <input
                                                        type="date"
                                                        value={sc.endDate || ''}
                                                        onChange={(e) => updateSubCycleField(scIdx, 'endDate', e.target.value)}
                                                        className="px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-4 py-2.5 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => updateSubCycleField(scIdx, 'isCurrent', true)}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                                                        sc.isCurrent
                                                            ? 'bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 shadow-2xs'
                                                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                                                    }`}
                                                    title="Bấm để chọn giai đoạn này làm giai đoạn chính"
                                                >
                                                    <Star className={`w-3.5 h-3.5 ${sc.isCurrent ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                                                    <span>{sc.isCurrent ? 'Giai đoạn chính' : 'Đặt làm chính'}</span>
                                                </button>
                                            </td>
                                            <td className="px-3 py-2.5 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => removeSubCycle(scIdx)}
                                                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                                    title="Xóa giai đoạn này"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : isCriteriaProposal ? (
                /* NỘI DUNG 2.5: BẢNG XEM TRƯỚC TIÊU CHÍ (CRITERIA) */
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead className="bg-sky-50/50 dark:bg-slate-850/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-sky-200/80 dark:border-slate-800">
                            <tr>
                                <th className="px-3 py-3 text-center w-14 whitespace-nowrap">#</th>
                                <th className="px-4 py-3 text-center w-32 whitespace-nowrap">Mã Tiêu chí</th>
                                <th className="px-4 py-3 text-left min-w-[240px]">Tên Tiêu chí</th>
                                <th className="px-4 py-3 text-left min-w-[280px]">Nội dung đánh giá</th>
                                <th className="px-4 py-3 text-center w-28 whitespace-nowrap">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900/60">
                            {items.map((item, idx) => {
                                const isEditing = editingTempId === item._tempId
                                return (
                                    <tr key={item._tempId || idx} className="hover:bg-sky-50/40 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-3 py-3 text-center text-xs font-bold text-slate-400 w-14 whitespace-nowrap">
                                            #{idx + 1}
                                        </td>
                                        <td className="px-4 py-3 text-center w-32 whitespace-nowrap">
                                            {isEditing ? (
                                                <input
                                                    type="text"
                                                    value={editForm.code}
                                                    onChange={(e) => setEditForm(s => ({ ...s, code: e.target.value }))}
                                                    className="w-20 px-2 py-1 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-950 border border-sky-400 rounded-lg text-center"
                                                />
                                            ) : (
                                                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                                    {item.fullCode || `TC ${item.code}`}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-left">
                                            {isEditing ? (
                                                <input
                                                    type="text"
                                                    value={editForm.name}
                                                    onChange={(e) => setEditForm(s => ({ ...s, name: e.target.value }))}
                                                    className="w-full px-2.5 py-1 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-sky-400 rounded-lg"
                                                />
                                            ) : (
                                                <div className="font-bold text-xs text-slate-800 dark:text-white leading-snug">
                                                    {item.name}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-left text-xs text-slate-600 dark:text-slate-300">
                                            {isEditing ? (
                                                <textarea
                                                    rows={2}
                                                    value={editForm.requirements}
                                                    onChange={(e) => setEditForm(s => ({ ...s, requirements: e.target.value }))}
                                                    className="w-full px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-sky-400 rounded-lg"
                                                />
                                            ) : (
                                                <div className="line-clamp-2 italic text-slate-600 dark:text-slate-400 whitespace-pre-line">
                                                    {item.requirements}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center w-28 whitespace-nowrap">
                                            {isEditing ? (
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => saveEditCriteria(item._tempId)}
                                                        className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                                                        title="Lưu"
                                                    >
                                                        <Check className="w-4 h-4 stroke-[2.5]" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingTempId(null)}
                                                        className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                                                        title="Hủy"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => startEditCriteria(item)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors"
                                                        title="Chỉnh sửa dòng này"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(item._tempId)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                                        title="Xóa dòng này"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                /* NỘI DUNG 2: BẢNG XEM TRƯỚC CHUYÊN ĐỀ */
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead className="bg-sky-50/50 dark:bg-slate-850/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider border-b border-sky-200/80 dark:border-slate-800">
                            <tr>
                                <th className="px-3 py-3 text-center w-14 whitespace-nowrap">#</th>
                                <th className="px-4 py-3 text-center w-36 whitespace-nowrap">
                                    {isStandardsProposal ? 'Mã Tiêu chuẩn' : 'Mã Chuyên đề'}
                                </th>
                                <th className="px-4 py-3 text-left min-w-[220px]">
                                    {isStandardsProposal ? 'Tên Tiêu chuẩn' : 'Tên Chuyên đề'}
                                </th>
                                {!isStandardsProposal && (
                                    <th className="px-4 py-3 text-center w-44 whitespace-nowrap">Hiệu lực</th>
                                )}
                                <th className="px-4 py-3 text-left">
                                    {isStandardsProposal ? 'Mục tiêu & Chuẩn kiểm định' : 'Mục tiêu'}
                                </th>
                                <th className="px-4 py-3 text-center w-28 whitespace-nowrap">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900/60">
                            {items.map((item, idx) => {
                                const isEditing = editingTempId === item._tempId
                                return (
                                    <tr key={item._tempId || idx} className="hover:bg-sky-50/40 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="px-3 py-3 text-center text-xs font-bold text-slate-400 w-14 whitespace-nowrap">
                                            #{idx + 1}
                                        </td>

                                        {/* Mã */}
                                        <td className="px-4 py-3 text-center w-36 whitespace-nowrap">
                                            {isEditing ? (
                                                <input
                                                    type="text"
                                                    value={editForm.code}
                                                    onChange={(e) => setEditForm(s => ({ ...s, code: e.target.value.toUpperCase() }))}
                                                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white dark:bg-slate-950 border border-sky-400 rounded-lg focus:ring-2 focus:ring-sky-500"
                                                    placeholder={isStandardsProposal ? "01..." : "Mã chuyên đề..."}
                                                />
                                            ) : (
                                                <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                                                    {isStandardsProposal ? `Tiêu chuẩn ${item.code}` : item.code}
                                                </span>
                                            )}
                                        </td>

                                        {/* Tên */}
                                        <td className="px-4 py-3 text-left min-w-[220px]">
                                            {isEditing ? (
                                                <input
                                                    type="text"
                                                    value={editForm.name}
                                                    onChange={(e) => setEditForm(s => ({ ...s, name: e.target.value }))}
                                                    className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white dark:bg-slate-950 border border-sky-400 rounded-lg focus:ring-2 focus:ring-sky-500"
                                                    placeholder={isStandardsProposal ? "Tên tiêu chuẩn..." : "Tên chuyên đề..."}
                                                />
                                            ) : (
                                                <div className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                                                    {item.name}
                                                </div>
                                            )}
                                        </td>

                                        {/* Hiệu lực nếu là Chuyên đề */}
                                        {!isStandardsProposal && (
                                            <td className="px-4 py-3 text-center w-44 whitespace-nowrap">
                                                {isEditing ? (
                                                    <div className="space-y-1">
                                                        <input
                                                            type="date"
                                                            value={editForm.effectiveDate}
                                                            onChange={(e) => setEditForm(s => ({ ...s, effectiveDate: e.target.value }))}
                                                            className="w-full px-2 py-1 text-[11px] bg-white dark:bg-slate-950 border border-slate-300 rounded-lg"
                                                        />
                                                        <input
                                                            type="date"
                                                            value={editForm.expiryDate}
                                                            onChange={(e) => setEditForm(s => ({ ...s, expiryDate: e.target.value }))}
                                                            className="w-full px-2 py-1 text-[11px] bg-white dark:bg-slate-950 border border-slate-300 rounded-lg"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center justify-center gap-1">
                                                        <Calendar className="w-3.5 h-3.5 text-sky-500" />
                                                        <span>{item.effectiveDate || '2025-01-01'} → {item.expiryDate || '2026-12-31'}</span>
                                                    </div>
                                                )}
                                            </td>
                                        )}

                                        {/* Mục tiêu */}
                                        <td className="px-4 py-3 text-left">
                                            {isEditing ? (
                                                <textarea
                                                    rows={2}
                                                    value={editForm.objectives}
                                                    onChange={(e) => setEditForm(s => ({ ...s, objectives: e.target.value }))}
                                                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-950 border border-sky-400 rounded-lg"
                                                    placeholder="Mục tiêu..."
                                                />
                                            ) : (
                                                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                                                    {item.objectives || 'Chưa có mô tả mục tiêu'}
                                                </p>
                                            )}
                                        </td>

                                        {/* Thao tác */}
                                        <td className="px-4 py-3 text-center w-28 whitespace-nowrap">
                                            {isEditing ? (
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => isStandardsProposal ? saveEditStandard(item._tempId) : saveEditProgram(item._tempId)}
                                                        className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                                                        title="Lưu sửa"
                                                    >
                                                        <Check className="w-4 h-4 stroke-[2.5]" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingTempId(null)}
                                                        className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                                                        title="Hủy"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => isStandardsProposal ? startEditStandard(item) : startEditProgram(item)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors"
                                                        title="Chỉnh sửa dòng này"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(item._tempId)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                                        title="Xóa dòng này"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
