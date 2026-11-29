import { useState, useEffect, useRef } from 'react'
import {
    ChevronDown, ChevronRight, FileText, Folder, FolderOpen, Loader2, UserX,
    Eye, Edit, Trash2, Upload, Users, FileTextIcon, Maximize2, Minimize2,
    GripVertical, Clock, Check, CheckCircle2, XCircle, MoreVertical
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useRouter } from 'next/router'
import { createPortal } from 'react-dom'

const ActionButton = ({ icon: Icon, label, onClick, variant = 'primary', size = 'sm', disabled = false, customColor = '' }) => {
    const baseStyle = "flex items-center justify-center p-2 rounded-xl transition-all font-medium text-sm flex-shrink-0"

    let variantStyle

    if (disabled) {
        variantStyle = 'bg-gray-200 dark:bg-slate-800 text-gray-400 dark:text-slate-500 opacity-40 cursor-not-allowed border border-gray-300/80 dark:border-slate-700 shadow-none hover:bg-gray-200 dark:hover:bg-slate-800 hover:text-gray-400'
    } else if (variant === 'secondary') {
        variantStyle = 'text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 border border-gray-300 dark:border-slate-700 hover:bg-gray-200 dark:hover:bg-slate-700'
    } else if (variant === 'danger') {
        variantStyle = 'text-white bg-red-600 hover:bg-red-700'
    } else {
        variantStyle = `text-white ${customColor || 'bg-gray-600 hover:bg-gray-700'}`
    }

    if (size === 'sm') variantStyle = `${variantStyle} w-10 h-10`

    return (
        <button
            type="button"
            onClick={disabled ? (e) => { e.stopPropagation(); e.preventDefault(); } : onClick}
            className={`${baseStyle} ${variantStyle}`}
            title={label}
            disabled={disabled}
            aria-disabled={disabled}
        >
            <Icon className="h-5 w-5" />
        </button>
    )
}

const getStatusIcon = (status) => {
    if (status === 'in_progress') {
        return <Clock className="h-4 w-4 text-sky-500 dark:text-sky-400" />
    }
    return <Clock className="h-4 w-4 text-gray-500 dark:text-slate-400" />
}

const getStatusLabel = (status) => {
    if (status === 'in_progress') {
        return 'Đang thực hiện'
    }
    return 'Tạo mới'
}

const getStatusColor = (status) => {
    if (status === 'in_progress') {
        return 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20'
    }
    return 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
}

export default function EvidenceTreeMain({
                                             treeData,
                                             loading,
                                             expandedNodes,
                                             onToggleNode,
                                             onExpandAll,
                                             onCollapseAll,
                                             onSelectEvidence,
                                             onDragStart,
                                             onDragOver,
                                             onDrop,
                                             userRole,
                                             userRoles = [],
                                             canManageAll,
                                             canWriteReport,
                                             canEditStandard,
                                             canEditCriteria,
                                             canUploadEvidence,
                                             canAssignReporters,
                                             onAssignClick,
                                             onWriteReportClick,
                                             selectedProgram,

                                             onViewStandard,
                                             onEditStandard,
                                             onDeleteStandard,
                                             onViewCriteria,
                                             onEditCriteria,
                                             onDeleteCriteria,
                                             onViewEvidence,
                                             onEditEvidence,
                                             onDeleteEvidence
                                         }) {
    const router = useRouter()

    const normalizedRoles = Array.isArray(userRoles) ? userRoles : []

    const [openMenuId, setOpenMenuId] = useState(null)
    const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 })
    const [menuActions, setMenuActions] = useState([])
    const [menuTheme, setMenuTheme] = useState(null)
    const menuRef = useRef(null)

    const truncateName = (name) => {
        if (!name) return ''
        const maxChars = 80
        if (name.length > maxChars) {
            return name.substring(0, maxChars) + '...'
        }
        return name
    }

    const [standardPermissions, setStandardPermissions] = useState({});
    const [criteriaPermissions, setCriteriaPermissions] = useState({});

    useEffect(() => {
        const handleMouseDown = (event) => {
            if (!menuRef.current) {
                setOpenMenuId(null)
                return
            }

            const target = event?.target
            if (target instanceof Node && menuRef.current.contains(target)) {
                return
            }

            setOpenMenuId(null)
        }

        const handleScrollOrResize = () => {
            setOpenMenuId(null)
        }

        window.addEventListener('mousedown', handleMouseDown)
        window.addEventListener('scroll', handleScrollOrResize, true)
        window.addEventListener('resize', handleScrollOrResize)

        return () => {
            window.removeEventListener('mousedown', handleMouseDown)
            window.removeEventListener('scroll', handleScrollOrResize, true)
            window.removeEventListener('resize', handleScrollOrResize)
        }
    }, [])

    const handleMenuClick = (e, id, actions, theme = null) => {
        e.stopPropagation()
        if (openMenuId === id) {
            setOpenMenuId(null)
            return
        }

        const rect = e.currentTarget.getBoundingClientRect()
        const estimatedWidth = 240
        const safeLeft = typeof window !== 'undefined'
            ? Math.max(8, Math.min(rect.left - 5, window.innerWidth - estimatedWidth - 8))
            : rect.left

        setMenuPosition({
            top: rect.bottom + 8,
            left: safeLeft
        })
        setMenuActions(Array.isArray(actions) ? actions : [])
        setMenuTheme(theme)
        setOpenMenuId(id)
    }

    const PortalMenu = ({ actions, position }) => {
        if (!openMenuId) return null
        if (typeof document === 'undefined') return null

        const hoverClass = menuTheme?.hoverClass || 'hover:bg-blue-50 dark:hover:bg-white/5'
        const iconClass = menuTheme?.iconClass || 'text-gray-500 dark:text-slate-400'

        return createPortal(
            <div
                ref={menuRef}

                style={{
                    position: 'fixed',
                    top: position.top,
                    left: position.left
                }}
                className="z-[9999]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="w-60 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-100 dark:border-white/40 overflow-hidden">
                    {actions.map((action, idx) => (
                        <button

                            key={idx}
                            type="button"
                            disabled={action.disabled}
                            onClick={(e) => {
                                e.stopPropagation()
                                setOpenMenuId(null)
                                if (!action.disabled && typeof action.onClick === 'function') {
                                    action.onClick()
                                }
                            }}
                            className={`w-full px-4 py-2.5 text-sm text-left flex items-center gap-3 ${hoverClass} transition-colors disabled:opacity-60 disabled:cursor-not-allowed`}
                        >
                            {action.icon ? (
                                <action.icon
                                    className={`w-4 h-4 ${action.disabled ? 'text-gray-300 dark:text-slate-600' : iconClass}`}
                                />
                            ) : null}
                            <span className="text-gray-700 dark:text-slate-200">{action.label}</span>
                        </button>
                    ))}
                </div>
            </div>,

            document.body
        )
    }

    const handleWriteReportFromTree = (reportType, standardId, criteriaId) => {
        if (onWriteReportClick) {
            onWriteReportClick({
                reportType,
                standardId,
                criteriaId,
                programId: selectedProgram
            });
        }
    }

    useEffect(() => {
        const updatePermissions = async () => {
            if (treeData.length === 0) {
                return;
            }

            const newStandardPermissions = {};
            const newCriteriaPermissions = {};
            const standardPromises = [];
            const criteriaPromises = [];

            for (const standard of treeData) {
                const stdId = standard.id;

                standardPromises.push((async () => {
                    const canEdit = await canEditStandard(stdId);
                    const canAssign = await canAssignReporters(stdId, null);
                    const canWriteStd = await canWriteReport('standard', stdId, null);
                    return { stdId, canEdit, canAssign, canWriteStd };
                })());

                for (const criteria of standard.criteria) {
                    const critId = criteria.id;
                    criteriaPromises.push((async () => {
                        const canEdit = await canEditCriteria(critId);
                        const canAssign = await canAssignReporters(standard.id, critId);
                        const canUpload = await canUploadEvidence(critId);
                        const canWriteCrit = await canWriteReport('criteria', standard.id, critId);
                        return { critId, canEdit, canAssign, canUpload, canWriteCrit };
                    })());
                }
            }

            const standardResults = await Promise.all(standardPromises);
            standardResults.forEach(res => {
                newStandardPermissions[res.stdId] = { canEdit: res.canEdit, canAssign: res.canAssign, canWriteStd: res.canWriteStd };
            });

            const criteriaResults = await Promise.all(criteriaPromises);
            criteriaResults.forEach(res => {
                newCriteriaPermissions[res.critId] = { canEdit: res.canEdit, canAssign: res.canAssign, canUpload: res.canUpload, canWriteCrit: res.canWriteCrit };
            });

            setStandardPermissions(newStandardPermissions);
            setCriteriaPermissions(newCriteriaPermissions);
        };

        updatePermissions();
    }, [treeData, canEditStandard, canAssignReporters, canEditCriteria, canUploadEvidence, canWriteReport]);

    const StandardNode = ({ standard, stdIdx }) => {
        const isExpanded = expandedNodes[`std-${stdIdx}`]

        const stdPerm = standardPermissions[standard.id] || {};

        const baseCanEdit = canManageAll || stdPerm.canEdit || false;
        const baseCanAssign = canManageAll || stdPerm.canAssign || false;
        const baseCanWrite = canManageAll || stdPerm.canWriteStd || false;

        const canEdit = baseCanEdit;
        const canAssign = baseCanAssign;
        const canWrite = baseCanWrite;
        const canDelete = canManageAll;
        const isStandardInUse = Boolean(
            (Array.isArray(standard.criteria) && standard.criteria.length > 0) ||
            standard.hasEvidence ||
            standard.isInUse ||
            standard.canDelete === false
        );

        const baseColor = standard.hasEvidence ? 'blue' : 'red';
        const bgColor = standard.hasEvidence ? `bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 border-blue-300 dark:border-blue-500/20` : `bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 border-red-300 dark:border-red-500/20`;
        const iconColor = standard.hasEvidence ? `text-blue-600 dark:text-blue-400` : `text-red-600 dark:text-red-400`;
        const primaryActionColor = standard.hasEvidence
            ? 'bg-blue-500 hover:bg-blue-600'
            : 'bg-red-500 hover:bg-red-600';

        const stdMenuTheme = standard.hasEvidence
            ? { hoverClass: 'hover:bg-blue-50 dark:hover:bg-blue-500/10', iconClass: 'text-blue-600 dark:text-blue-400' }
            : { hoverClass: 'hover:bg-red-50 dark:hover:bg-red-500/10', iconClass: 'text-red-600 dark:text-red-400' }

        const stdActions = [
            {
                label: 'Xem Tiêu chuẩn',
                icon: Eye,
                onClick: () => onViewStandard(standard, true)
            },
            ...(canEdit ? [{
                label: 'Sửa tiêu chuẩn',
                icon: Edit,
                onClick: () => onEditStandard(standard)
            }] : []),
            ...(canWrite ? [{
                label: 'Viết báo cáo tiêu chuẩn',
                icon: FileTextIcon,
                onClick: () => handleWriteReportFromTree('standard', standard.id, null)
            }] : []),
            ...(canAssign ? [{
                label: 'Phân quyền viết báo cáo tiêu chuẩn',
                icon: Users,
                onClick: () => onAssignClick('standard', {
                    id: standard.id,
                    code: standard.code,
                    name: standard.name,
                    standardId: standard.id,
                    criteriaId: null
                }, 'standard')
            }] : []),
            ...(canDelete ? [{
                label: isStandardInUse ? 'Không thể xóa tiêu chuẩn (đang sử dụng)' : 'Xóa tiêu chuẩn',
                icon: Trash2,
                disabled: isStandardInUse,
                onClick: isStandardInUse ? undefined : () => onDeleteStandard(standard)
            }] : [])
        ]

        return (
            <div key={standard.id} className="mb-4">
                <div
                    className={`flex items-center justify-between p-4 border-2 rounded-xl transition-all ${bgColor}`}
                >
                    <div className="flex items-center space-x-3 flex-1 min-w-0 cursor-pointer" onClick={() => onToggleNode(`std-${stdIdx}`)}>
                        <div className="flex-shrink-0">
                            {isExpanded ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                        </div>
                        <div className="flex-shrink-0">
                            {isExpanded ? <FolderOpen className={`h-6 w-6 ${iconColor}`} /> : <Folder className={`h-6 w-6 ${iconColor}`} />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <span className="font-semibold text-gray-900 dark:text-slate-100 block overflow-hidden" style={{ maxHeight: '2.8em', lineHeight: '1.4em' }}>
                                Tiêu chuẩn {standard.code}: {truncateName(standard.name)}
                            </span>
                            <div className="text-xs text-gray-600 dark:text-slate-400 mt-1">
                                {standard.criteria?.length || 0} tiêu chí
                            </div>
                        </div>
                    </div>

                    <div className="ml-4 flex-shrink-0 flex items-center">
                        <div className="hidden sm:flex space-x-2">
                            <ActionButton
                                icon={Eye}
                                label="Xem Tiêu chuẩn"
                                onClick={(e) => { e.stopPropagation(); onViewStandard(standard, true); }}
                                customColor={primaryActionColor}
                            />
                            {canEdit && (
                                <ActionButton
                                    icon={Edit}
                                    label="Sửa tiêu chuẩn"
                                    onClick={(e) => { e.stopPropagation(); onEditStandard(standard); }}
                                    customColor={primaryActionColor}
                                />
                            )}
                            {canWrite && (
                                <ActionButton
                                    icon={FileTextIcon}
                                    label="Viết báo cáo tiêu chuẩn"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleWriteReportFromTree('standard', standard.id, null);
                                    }}
                                    customColor={primaryActionColor}
                                />
                            )}
                            {canAssign && (
                                <ActionButton
                                    icon={Users}
                                    label="Phân quyền viết báo cáo tiêu chuẩn"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onAssignClick('standard', {
                                            id: standard.id,
                                            code: standard.code,
                                            name: standard.name,
                                            standardId: standard.id,
                                            criteriaId: null
                                        }, 'standard');
                                    }}
                                    customColor={primaryActionColor}
                                />
                            )}
                            {canDelete && (
                                <ActionButton
                                    icon={Trash2}
                                    label={isStandardInUse ? "Không thể xóa tiêu chuẩn đang được sử dụng" : "Xóa tiêu chuẩn"}
                                    disabled={isStandardInUse}
                                    onClick={(e) => { e.stopPropagation(); onDeleteStandard(standard); }}
                                    customColor={primaryActionColor}
                                />
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={(e) => handleMenuClick(e, `std-${standard.id}`, stdActions, stdMenuTheme)}
                            className={`sm:hidden w-10 h-10 rounded-xl transition-colors flex items-center justify-center text-white ${primaryActionColor}`}
                            title="Thao tác"
                        >
                            <MoreVertical className="w-5 h-5 text-white" />
                        </button>
                    </div>
                </div>

                {isExpanded && standard.criteria && (
                    <div className="ml-8 mt-3 space-y-3">
                        {standard.criteria.map((criteria, critIdx) => (
                            <CriteriaNode
                                key={criteria.id}
                                criteria={criteria}
                                standard={standard}
                                stdIdx={stdIdx}
                                critIdx={critIdx}
                            />
                        ))}
                    </div>
                )}
            </div>
        )
    }

    const CriteriaNode = ({ criteria, standard, stdIdx, critIdx }) => {
        const criteriaNodeKey = `std-${stdIdx}-crit-${critIdx}`
        const isCriteriaExpanded = expandedNodes[criteriaNodeKey]

        const critPerm = criteriaPermissions[criteria.id] || {};

        const baseCanEdit = canManageAll || critPerm.canEdit || false;
        const baseCanAssign = canManageAll || critPerm.canAssign || false;
        const baseCanWrite = canManageAll || critPerm.canWriteCrit || false;
        const baseCanUpload = canManageAll || critPerm.canUpload || false;

        const canEdit = baseCanEdit;
        const canAssign = baseCanAssign;
        const canWrite = baseCanWrite;
        const canUpload = baseCanUpload;
        const canDeleteCriteria = canManageAll;
        const isCriteriaInUse = Boolean(
            (Array.isArray(criteria.evidences) && criteria.evidences.length > 0) ||
            criteria.hasEvidence ||
            criteria.isInUse ||
            criteria.canDelete === false
        );

        const baseColor = criteria.hasEvidence ? 'indigo' : 'orange';
        const bgColor = criteria.hasEvidence ? `bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 border-indigo-300 dark:border-indigo-500/20` : `bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 border-orange-300 dark:border-orange-500/20`;
        const iconColor = criteria.hasEvidence ? `text-indigo-600 dark:text-indigo-400` : `text-orange-600 dark:text-orange-400`;
        const primaryActionColor = criteria.hasEvidence
            ? 'bg-indigo-500 hover:bg-indigo-600'
            : 'bg-orange-500 hover:bg-orange-600';

        const critMenuTheme = criteria.hasEvidence
            ? { hoverClass: 'hover:bg-indigo-50 dark:hover:bg-indigo-500/10', iconClass: 'text-indigo-600 dark:text-indigo-400' }
            : { hoverClass: 'hover:bg-orange-50 dark:hover:bg-orange-500/10', iconClass: 'text-orange-600 dark:text-orange-400' }

        const critActions = [
            {
                label: 'Xem tiêu chí',
                icon: Eye,
                onClick: () => onViewCriteria(criteria, standard, true)
            },
            ...(canEdit ? [{
                label: 'Sửa tiêu chí',
                icon: Edit,
                onClick: () => onEditCriteria(criteria, standard, false)
            }] : []),
            ...(canWrite ? [{
                label: 'Viết báo cáo Tiêu chí',
                icon: FileTextIcon,
                onClick: () => handleWriteReportFromTree('criteria', standard.id, criteria.id)
            }] : []),
            ...(canAssign ? [{
                label: 'Phân quyền viết báo cáo Tiêu chí',
                icon: Users,
                onClick: () => onAssignClick('criteria', {
                    id: criteria.id,
                    code: criteria.code,
                    name: criteria.name,
                    standardId: standard.id,
                    criteriaId: criteria.id
                }, 'criteria')
            }] : []),
            ...(canDeleteCriteria ? [{
                label: isCriteriaInUse ? 'Không thể xóa tiêu chí (đang sử dụng)' : 'Xóa tiêu chí',
                icon: Trash2,
                disabled: isCriteriaInUse,
                onClick: isCriteriaInUse ? undefined : () => onDeleteCriteria(criteria)
            }] : [])
        ]

        return (
            <div
                key={criteria.id}
                onDragOver={onDragOver}
                onDrop={(e) => onDrop(e, standard.id, criteria.id)}
            >
                <div
                    className={`flex items-center justify-between p-3 border-2 rounded-xl transition-all ${bgColor}`}
                >
                    <div className="flex items-center space-x-3 flex-1 min-w-0 cursor-pointer" onClick={() => onToggleNode(criteriaNodeKey)}>
                        <div className="flex-shrink-0">
                            {isCriteriaExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </div>
                        <div className="flex-shrink-0">
                            {isCriteriaExpanded ? <FolderOpen className={`h-5 w-5 ${iconColor}`} /> : <Folder className={`h-5 w-5 ${iconColor}`} />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <span className="font-medium text-gray-900 dark:text-slate-100 block overflow-hidden" style={{ maxHeight: '2.8em', lineHeight: '1.4em' }}>
                                Tiêu chí {standard.code}.{criteria.code}: {truncateName(criteria.name)}
                            </span>
                            <div className="text-xs text-gray-600 dark:text-slate-400 mt-1">
                                {criteria.evidences?.length || 0} minh chứng
                            </div>
                        </div>
                    </div>

                    <div className="ml-4 flex-shrink-0 flex items-center">
                        <div className="hidden sm:flex space-x-2">
                            <ActionButton
                                icon={Eye}
                                label="Xem tiêu chí"
                                onClick={(e) => { e.stopPropagation(); onViewCriteria(criteria, standard, true); }}
                                customColor={primaryActionColor}
                            />
                            {canEdit && (
                                <ActionButton
                                    icon={Edit}
                                    label="Sửa tiêu chí"
                                    onClick={(e) => { e.stopPropagation(); onEditCriteria(criteria, standard, false); }}
                                    customColor={primaryActionColor}
                                />
                            )}
                            {canWrite && (
                                <ActionButton
                                    icon={FileTextIcon}
                                    label="Viết báo cáo Tiêu chí"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleWriteReportFromTree('criteria', standard.id, criteria.id);
                                    }}
                                    customColor={primaryActionColor}
                                />
                            )}
                            {canAssign && (
                                <ActionButton
                                    icon={Users}
                                    label="Phân quyền viết báo cáo Tiêu chí"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onAssignClick('criteria', {
                                            id: criteria.id,
                                            code: criteria.code,
                                            name: criteria.name,
                                            standardId: standard.id,
                                            criteriaId: criteria.id
                                        }, 'criteria');
                                    }}
                                    customColor={primaryActionColor}
                                />
                            )}
                            {canDeleteCriteria && (
                                <ActionButton
                                    icon={Trash2}
                                    label={isCriteriaInUse ? "Không thể xóa tiêu chí đang được sử dụng" : "Xóa tiêu chí"}
                                    disabled={isCriteriaInUse}
                                    onClick={(e) => { e.stopPropagation(); onDeleteCriteria(criteria); }}
                                    customColor={primaryActionColor}
                                />
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={(e) => handleMenuClick(e, `crit-${criteria.id}`, critActions, critMenuTheme)}
                            className={`sm:hidden w-10 h-10 rounded-xl transition-colors flex items-center justify-center text-white ${primaryActionColor}`}
                            title="Thao tác"
                        >
                            <MoreVertical className="w-5 h-5 text-white" />
                        </button>
                    </div>
                </div>

                {isCriteriaExpanded && criteria.evidences && criteria.evidences.length > 0 && (
                    <div className="ml-8 mt-2 space-y-2">
                        {criteria.evidences.map(evidence => (
                            <div
                                key={evidence.id}
                                draggable={canManageAll}
                                onDragStart={(e) => canManageAll && onDragStart(e, evidence, standard.id, criteria.id)}

                                onDoubleClick={(e) => { e.stopPropagation(); onViewEvidence(evidence.id); }}
                                className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50 border border-gray-200 dark:border-slate-700 rounded-xl group transition-all"
                            >
                                <div className="flex items-center space-x-3 flex-1 min-w-0">
                                    {canManageAll && <GripVertical className="h-4 w-4 text-gray-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-move" />}
                                    {!canManageAll && <FileText className="h-4 w-4 text-gray-400 dark:text-slate-500" />}

                                    <div className="w-10 h-10 bg-blue-50 dark:bg-blue-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center space-x-2 mb-1">
                                            <span className="text-sm font-mono font-semibold text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded flex-shrink-0">
                                                {evidence.code}
                                            </span>
                                            <span className="text-xs text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded flex-shrink-0">
                                                {evidence.fileCount || 0} files
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-900 dark:text-slate-100 truncate font-medium block overflow-hidden" style={{ maxHeight: '2.8em', lineHeight: '1.4em' }}>
                                            {truncateName(evidence.name)}
                                        </p>
                                    </div>
                                </div>
                                <div className="ml-4 flex-shrink-0 flex items-center">
                                    <div className="hidden sm:flex space-x-2">
                                        <ActionButton
                                            icon={Eye}
                                            label="Xem Minh chứng"
                                            onClick={(e) => { e.stopPropagation(); onViewEvidence(evidence.id); }}
                                            variant="secondary"
                                        />
                                        {canUpload && (
                                            <ActionButton
                                                icon={Edit}
                                                label="Sửa Metadata Minh chứng"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onEditEvidence(evidence.id);
                                                }}
                                                variant="secondary"
                                            />
                                        )}
                                        {canUpload && (
                                            <ActionButton
                                                icon={Upload}
                                                label="Upload Files"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onSelectEvidence({
                                                        id: evidence.id,
                                                        code: evidence.code,
                                                        name: evidence.name,
                                                        standardId: standard.id,
                                                        criteriaId: criteria.id,
                                                        isEvidence: true,
                                                        evidenceData: evidence
                                                    });
                                                }}
                                                variant="secondary"
                                            />
                                        )}
                                        {(canManageAll || canUpload) && (
                                            <ActionButton
                                                icon={Trash2}
                                                label="Xóa Minh chứng"
                                                onClick={(e) => { e.stopPropagation(); onDeleteEvidence(evidence); }}
                                                variant="secondary"
                                            />
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={(e) => handleMenuClick(e, `evi-${evidence.id}`, [
                                            { label: 'Xem Minh chứng', icon: Eye, onClick: () => onViewEvidence(evidence.id) },
                                            { label: 'Sửa Metadata Minh chứng', icon: Edit, disabled: !canUpload, onClick: () => onEditEvidence(evidence.id) },
                                            { label: 'Upload Files', icon: Upload, disabled: !canUpload, onClick: () => onSelectEvidence({ id: evidence.id, code: evidence.code, name: evidence.name, standardId: standard.id, criteriaId: criteria.id, isEvidence: true, evidenceData: evidence }) },
                                            { label: 'Xóa Minh chứng', icon: Trash2, disabled: !(canManageAll || canUpload), onClick: () => onDeleteEvidence(evidence) }
                                        ], critMenuTheme)}
                                        className={`sm:hidden w-10 h-10 rounded-xl transition-colors flex items-center justify-center text-white ${primaryActionColor}`}
                                        title="Thao tác"
                                    >
                                        <MoreVertical className="w-5 h-5 text-white" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <div className="flex space-x-3">
                    <button
                        onClick={onExpandAll}
                        disabled={treeData.length === 0}
                        className="inline-flex items-center px-4 py-2.5 text-sm border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-100 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-all font-medium"
                    >
                        <Maximize2 className="h-4 w-4 mr-2" />
                        Mở rộng
                    </button>
                    <button
                        onClick={onCollapseAll}
                        disabled={treeData.length === 0}
                        className="inline-flex items-center px-4 py-2.5 text-sm border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-slate-100 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-all font-medium"
                    >
                        <Minimize2 className="h-4 w-4 mr-2" />
                        Thu gọn
                    </button>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-100 dark:border-white/40 overflow-hidden">
                {loading ? (
                    <div className="p-16 text-center">
                    </div>
                ) : treeData.length === 0 ? (
                    <div className="p-16 text-center">
                        <Folder className="h-12 w-12 text-gray-300 dark:text-slate-700 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-slate-100 mb-2">Chưa có dữ liệu</h3>
                        <p className="text-gray-500 dark:text-slate-400">Vui lòng chọn Chuyên đề, Chu kỳ và Giai đoạn để xem cây minh chứng</p>
                    </div>
                ) : (
                    <div className="p-6">
                        {treeData.map((standard, stdIdx) => (
                            <StandardNode key={standard.id} standard={standard} stdIdx={stdIdx} />
                        ))}
                    </div>
                )}
            </div>
            <PortalMenu actions={menuActions} position={menuPosition} />
        </div>
    )
}