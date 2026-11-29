import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { apiMethods } from '../../../services/api';
import { formatDate, formatDateTime } from '../../../utils/helpers';

import { ActionButton } from '../../ActionButtons';
import {
    Eye, Edit2, Trash2, CheckCircle, XCircle, Send, RotateCcw, UserPlus,
    Loader2, MoreVertical, FileText, Calendar, User, Tag, Search, Filter,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, AlertTriangle, Inbox, ListTodo,
    BellRing, ChevronDown, ChevronUp
} from 'lucide-react';
import { createPortal } from 'react-dom';

function ReportListTable({ reports, loading, pagination, handlePageChange, handleLimitChange, userRoles, userId, handleActionSuccess, isEvaluatorView, viewMode, activeType }) {

    const router = useRouter();
    const roles = Array.isArray(userRoles) ? userRoles : [];
    const isManagerOrAdmin = roles.includes('manager') || roles.includes('admin');
    const isReporter = roles.includes('reporter');

    const [expandedRows, setExpandedRows] = useState({});

    const [confirmState, setConfirmState] = useState({
        open: false,
        action: null,
        reportId: null,
        loading: false,
        title: '',
        message: '',
        confirmLabel: 'Đồng ý',
        theme: 'blue'
    });

    const [reviewState, setReviewState] = useState({
        open: false,
        action: null,
        reportId: null,
        feedback: '',
        loading: false
    });

    const [notifyEvaluatorState, setNotifyEvaluatorState] = useState({
        open: false,
        reportId: null,
        evaluators: [],
        selectedEvaluatorIds: [],
        expandedHistoryIds: [],
        loading: false,
        fetching: false
    });

    const [openMenuId, setOpenMenuId] = useState(null);
    const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
    const menuRef = useRef(null);
    
    useEffect(() => {
        function handleClose(event) {
            if (menuRef.current && menuRef.current.contains(event.target)) {
                return;
            }
            setOpenMenuId(null);
        }

        window.addEventListener("mousedown", handleClose);
        window.addEventListener("scroll", handleClose, true);
        window.addEventListener("resize", handleClose);

        return () => {
            window.removeEventListener("mousedown", handleClose);
            window.removeEventListener("scroll", handleClose, true);
            window.removeEventListener("resize", handleClose);
        };
    }, []);

    const handleMenuClick = (e, id) => {
        e.stopPropagation();
        if (openMenuId === id) {
            setOpenMenuId(null);
        } else {
            const rect = e.currentTarget.getBoundingClientRect();
            setMenuPosition({
                top: rect.top,
                left: rect.left - 5
            });
            setOpenMenuId(id);
        }
    };

    const fetchNotifyEvaluators = async (reportId) => {
        setNotifyEvaluatorState(prev => ({
            ...prev,
            open: true,
            reportId,
            fetching: true,
            loading: false,
            evaluators: [],
            selectedEvaluatorIds: [],
            expandedHistoryIds: []
        }));

        try {
            const response = await apiMethods.reports.getEvaluators(reportId);
            if (response.data.success) {
                const evaluators = response.data.data || [];
                setNotifyEvaluatorState(prev => ({
                    ...prev,
                    open: true,
                    reportId,
                    fetching: false,
                    loading: false,
                    evaluators,
                    selectedEvaluatorIds: evaluators.map(e => e._id),
                    expandedHistoryIds: []
                }));
                return true;
            }

            toast.error(response.data.message || 'Lỗi khi tải danh sách kiểm định viên');
            setNotifyEvaluatorState(prev => ({ ...prev, open: false, fetching: false, loading: false }));
            return false;
        } catch (error) {
            console.error('Fetch evaluators error:', error);
            toast.error('Lỗi khi tải danh sách kiểm định viên');
            setNotifyEvaluatorState(prev => ({ ...prev, open: false, fetching: false, loading: false }));
            return false;
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            draft: 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-500/20 dark:text-gray-300 dark:border-gray-500/30',
            public: 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30',
            approved: 'bg-green-100 text-green-700 border-green-300 dark:bg-green-500/20 dark:text-green-300 dark:border-green-500/30',
            rejected: 'bg-red-100 text-red-700 border-red-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30',
            published: 'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30',
            submitted: 'bg-cyan-100 text-cyan-700 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/30',
            in_evaluation: 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30',
            evaluated: 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30',
        };
        return colors[status] || 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-white/5 dark:text-gray-300 dark:border-white/40';
    };

    const getStatusText = (status) => {

        const texts = {
            draft: 'Bản nháp',
            public: 'Công khai',
            approved: 'Đã duyệt',
            rejected: 'Bị từ chối',
            published: 'Đã phát hành',
            submitted: 'Chờ duyệt',
            in_evaluation: 'Đang đánh giá',
            evaluated: 'Đã đánh giá'
        };
        return texts[status] || status;
    };

    const isReportOverdue = (report) => {
        const task = report?.taskId
        const dueRaw = task?.dueDate
        if (!dueRaw) return false

        const due = new Date(dueRaw)
        if (Number.isNaN(due.getTime())) return false

        const st = String(report?.status || '').toLowerCase()
        const submittedRaw = report?.submittedAt || task?.submittedAt
        const submittedAt = submittedRaw ? new Date(submittedRaw) : null
        const submittedAfterDue = submittedAt && !Number.isNaN(submittedAt.getTime())
            ? submittedAt.getTime() > due.getTime()
            : false

        if (submittedAfterDue) return true

        // Chỉ coi là quá hạn khi báo cáo đã công khai
        if (st === 'public') {
            return Date.now() > due.getTime()
        }

        return false
    }

    const isRetractLocked = (report) => {
        const st = String(report?.status || '').toLowerCase()
        const baseRaw = st === 'public'
            ? report?.publicAt
            : (report?.submittedAt || report?.taskId?.submittedAt)
        if (!baseRaw) return false

        const base = new Date(baseRaw)
        if (Number.isNaN(base.getTime())) return false

        const windowMs = 8 * 60 * 60 * 1000
        return Date.now() - base.getTime() > windowMs
    }

    const getTypeText = (type) => {

        const labels = {
            'criteria': 'Tiêu chí',
            'standard': 'Tiêu chuẩn',
            'overall_tdg': 'Tổng hợp',
            'survey': 'Khảo sát',
        };
        return labels[type] || type;
    }

    const renderCreatedDateTime = (value) => {
        if (!value) return '-';

        const dateObj = new Date(value);
        if (Number.isNaN(dateObj.getTime())) return '-';

        const timeString = dateObj.toLocaleTimeString('vi-VN', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        return (
            <div className="flex flex-col leading-tight text-center">
                <span>{timeString}</span>
                <span className="text-[11px] text-gray-500 dark:text-slate-500">{formatDate(value)}</span>
            </div>
        );
    };

    const handleAction = async (reportId, action) => {
        setOpenMenuId(null);

        try {
            const report = reports.find(r => r._id === reportId);
            if (!report) return;

            switch (action) {
                case 'view':
                    await router.push({ pathname: `/reports/${reportId}`, query: { returnTo: router.asPath } });
                    break;
                case 'edit':
                    await router.push(`/reports/${reportId}/edit`);
                    break;
                case 'acceptRejection':
                    setConfirmState({
                        open: true,
                        action: 'acceptRejection',
                        reportId,
                        loading: false,
                        title: 'Tiếp nhận báo cáo',
                        message: 'Tiếp nhận báo cáo bị từ chối và chuyển về nháp để chỉnh sửa?',
                        confirmLabel: 'Tiếp nhận',
                        theme: 'blue'
                    });
                    break;
                case 'approve':
                case 'reject':
                    setReviewState({
                        open: true,
                        action,
                        reportId,
                        feedback: '',
                        loading: false
                    });
                    break;
                case 'delete':
                    setConfirmState({
                        open: true,
                        action: 'delete',
                        reportId,
                        loading: false,
                        title: 'Xác nhận xóa báo cáo',
                        message: 'Bạn có chắc chắn muốn xóa báo cáo này không? Thao tác này không thể hoàn tác.',
                        confirmLabel: 'Xóa',
                        theme: 'red'
                    });
                    break;
                case 'makePublic':
                    setConfirmState({
                        open: true,
                        action: 'makePublic',
                        reportId,
                        loading: false,
                        title: 'Xác nhận Công khai',
                        message: 'Bạn có chắc chắn muốn công khai báo cáo này cho mọi người có quyền xem không?',
                        confirmLabel: 'Công khai',
                        theme: 'blue'
                    });
                    break;
                case 'retractPublic':
                    setConfirmState({
                        open: true,
                        action: 'retractPublic',
                        reportId,
                        loading: false,
                        title: 'Xác nhận Rút lại Công khai',
                        message: 'Bạn có chắc chắn muốn rút lại trạng thái công khai của báo cáo này?',
                        confirmLabel: 'Rút lại',
                        theme: 'blue'
                    });
                    break;
                case 'publish':
                    setConfirmState({
                        open: true,
                        action: 'publish',
                        reportId,
                        loading: false,
                        title: 'Xác nhận Phát hành Báo cáo',
                        message: 'Bạn có chắc chắn muốn phát hành báo cáo này không? Sau khi phát hành, hệ thống sẽ tự động gửi thông báo cho các Kiểm định viên liên quan và cấp quyền xem báo cáo cho họ.',
                        confirmLabel: 'Phát hành ngay',
                        theme: 'green'
                    });
                    break;
                case 'notifyEvaluator':
                    try {
                        setNotifyEvaluatorState(prev => ({ ...prev, open: true, reportId, fetching: true, evaluators: [], selectedEvaluatorIds: [], expandedHistoryIds: [] }));
                        const response = await apiMethods.reports.getEvaluators(reportId);
                        if (response.data.success) {
                            const evaluators = response.data.data;
                            setNotifyEvaluatorState(prev => ({
                                ...prev,
                                fetching: false,
                                evaluators,
                                selectedEvaluatorIds: evaluators.map(e => e._id) // Mặc định chọn tất cả
                            }));
                        } else {
                            toast.error(response.data.message || 'Lỗi khi tải danh sách kiểm định viên');
                            setNotifyEvaluatorState(prev => ({ ...prev, open: false }));
                        }
                    } catch (error) {
                        console.error('Fetch evaluators error:', error);
                        toast.error('Lỗi khi tải danh sách kiểm định viên');
                        setNotifyEvaluatorState(prev => ({ ...prev, open: false }));
                    }
                    break;
                case 'unpublish':
                    setConfirmState({
                        open: true,
                        action: 'unpublish',
                        reportId,
                        loading: false,
                        title: 'Xác nhận Thu hồi Phát hành',
                        message: 'Bạn có chắc chắn muốn thu hồi trạng thái Phát hành của báo cáo này?',
                        confirmLabel: 'Thu hồi',
                        theme: 'orange'
                    });
                    break;
                default:
                    toast.error(`Hành động ${action} chưa được hỗ trợ.`);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || `Lỗi khi thực hiện ${action}`);
        }
    };

    const getReportActions = (report) => {
        const actions = [];
        const status = report.status;
        const userIdStr = String(userId);
        const createdByIdStr = String(report.createdBy?._id || report.createdBy);
        const isMyReport = createdByIdStr === userIdStr;
        const isEvaluator = roles.includes('evaluator');

        const add = (icon, label, action, color, disabled = false) => {
            actions.push({ icon, label, action, color, disabled });
        };

        add(Eye, "Xem", 'view', 'text-sky-600 dark:text-sky-400', false);

        if (isEvaluator) {
            return actions;
        }

        const canEdit = isManagerOrAdmin || (status === 'draft' && (report.canEdit || isMyReport));
        add(Edit2, "Sửa", 'edit', 'text-indigo-600 dark:text-indigo-400', !canEdit);

        const canAcceptRejection = isMyReport && status === 'rejected';
        if (canAcceptRejection) {
            add(Inbox, 'Tiếp nhận', 'acceptRejection', 'text-sky-600 dark:text-sky-400', false);
        }

        const canMakePublic = isMyReport && ['draft', 'rejected'].includes(status);
        if (isReporter) {
            add(Send, "Công khai", 'makePublic', 'text-sky-600 dark:text-sky-400', !canMakePublic);
        }

        const canRetract = isMyReport && ['public', 'submitted'].includes(status) && !isRetractLocked(report);
        if (canRetract) {
            add(RotateCcw, "Rút lại", 'retractPublic', 'text-orange-600 dark:text-orange-400', false);
        }

        if (isManagerOrAdmin) {
            const canApproveReject = ['submitted', 'public'].includes(status);
            add(CheckCircle, "Duyệt", 'approve', 'text-green-600 dark:text-green-400', !canApproveReject);
            add(XCircle, "Từ chối", 'reject', 'text-red-600 dark:text-red-400', !canApproveReject);

            const canNotifyEvaluator = ['in_evaluation', 'evaluated', 'approved'].includes(status);
            add(BellRing, "Gửi TB Kiểm định", 'notifyEvaluator', 'text-sky-600 dark:text-sky-400', !canNotifyEvaluator);

            const canPublish = status === 'approved' || status === 'evaluated';
            add(Send, "Phát hành", 'publish', 'text-green-600 dark:text-green-400', !canPublish);

            const canUnpublish = status === 'published';
            add(RotateCcw, "Thu hồi", 'unpublish', 'text-orange-600 dark:text-orange-400', !canUnpublish);
        }

        const canDelete = (isMyReport && ['draft', 'rejected'].includes(status)) || report.canEdit;
        add(Trash2, "Xóa", 'delete', 'text-red-600 dark:text-red-400', !canDelete);

        return actions;
    };

    const toggleExpandRow = (id) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const closeConfirmModal = () => {
        setConfirmState({ open: false, action: null, reportId: null, loading: false, title: '', message: '', confirmLabel: 'Đồng ý', theme: 'blue' });
    };

    const closeReviewModal = () => {
        setReviewState({ open: false, action: null, reportId: null, feedback: '', loading: false });
    };

    const handleReviewAction = async () => {
        if (!reviewState.open || !reviewState.action || !reviewState.reportId) return;

        try {
            setReviewState(prev => ({ ...prev, loading: true }));

            if (reviewState.action === 'approve') {
                await apiMethods.reports.approve(reviewState.reportId);
                toast.success('Phê duyệt báo cáo thành công');
            } else if (reviewState.action === 'reject') {
                await apiMethods.reports.reject(reviewState.reportId, { feedback: reviewState.feedback });
                toast.success('Từ chối báo cáo thành công');
            }

            closeReviewModal();
            handleActionSuccess();
        } catch (error) {
            console.error('Review action error:', error);
            toast.error(error.response?.data?.message || 'Lỗi khi thực hiện thao tác');
            setReviewState(prev => ({ ...prev, loading: false }));
        }
    };

    const handleConfirmAction = async () => {
        if (!confirmState.open || !confirmState.action || !confirmState.reportId) return;

        try {
            setConfirmState(prev => ({ ...prev, loading: true }));

            if (confirmState.action === 'makePublic') {
                await apiMethods.reports.makePublic(confirmState.reportId);
                toast.success('Công khai báo cáo thành công');
            } else if (confirmState.action === 'retractPublic') {
                await apiMethods.reports.retractPublic(confirmState.reportId);
                toast.success('Thu hồi công khai báo cáo thành công');
            } else if (confirmState.action === 'acceptRejection') {
                await apiMethods.reports.acceptRejection(confirmState.reportId);
                toast.success('Tiếp nhận báo cáo thành công');
            } else if (confirmState.action === 'delete') {
                await apiMethods.reports.delete(confirmState.reportId);
                toast.success('Xóa báo cáo thành công');
            } else if (confirmState.action === 'publish') {
                await apiMethods.reports.publish(confirmState.reportId);
                toast.success('Phát hành báo cáo thành công');
            } else if (confirmState.action === 'unpublish') {
                await apiMethods.reports.unpublish(confirmState.reportId);
                toast.success('Thu hồi Phát hành báo cáo thành công');
            }

            closeConfirmModal();
            handleActionSuccess();
        } catch (error) {
            console.error('Confirm action error:', error);
            toast.error(error.response?.data?.message || 'Lỗi khi thực hiện thao tác');
            setConfirmState(prev => ({ ...prev, loading: false }));
        }
    };

    const showStandardCol = !isEvaluatorView && (activeType === 'criteria' || activeType === 'standard');
    const showCriteriaCol = !isEvaluatorView && activeType === 'criteria';
    const showEvaluationProgressCol = false;

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12 bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/40 rounded-xl shadow-lg">
                <Loader2 className="w-10 h-10 text-sky-600 dark:text-sky-400 animate-spin" />
            </div>
        );
    }

    const getThemeClasses = (theme) => {
        switch (theme) {
            case 'red':
                return {
                    icon: Trash2,
                    iconBg: 'bg-red-50 dark:bg-red-500/10',
                    iconColor: 'text-red-600 dark:text-red-400',
                    buttonClass: 'bg-red-600 hover:bg-red-700'
                };
            case 'green':
                return {
                    icon: CheckCircle,
                    iconBg: 'bg-green-50 dark:bg-green-500/10',
                    iconColor: 'text-green-600 dark:text-green-400',
                    buttonClass: 'bg-green-600 hover:bg-green-700'
                };
            case 'orange':
                return {
                    icon: AlertTriangle,
                    iconBg: 'bg-orange-50 dark:bg-orange-500/10',
                    iconColor: 'text-orange-600 dark:text-orange-400',
                    buttonClass: 'bg-orange-600 hover:bg-orange-700'
                };
            case 'blue':
            default:
                return {
                    icon: CheckCircle,
                    iconBg: 'bg-sky-50 dark:bg-sky-500/10',
                    iconColor: 'text-sky-600 dark:text-sky-400',
                    buttonClass: 'bg-gradient-to-r from-sky-400 to-sky-600 text-white hover:shadow-md'
                };
        }
    };

    const ConfirmModal = ({ state, onClose, onAction }) => {
        if (!state.open) return null;

        const { title, message, confirmLabel, theme } = state;
        const { icon: Icon, iconBg, iconColor, buttonClass } = getThemeClasses(theme);

        return (
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 dark:bg-black/80 backdrop-blur-sm p-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full mx-auto p-6 border border-transparent dark:border-white/40 animate-in fade-in zoom-in duration-200">
                    <div className="flex items-start gap-3">
                        <div className="mt-1">
                            <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center`}>
                                <Icon className={`w-5 h-5 ${iconColor}`} />
                            </div>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-1">
                                {title}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-slate-300">
                                {message}
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={state.loading}
                            className="px-4 py-2 rounded-xl border border-gray-300 dark:border-white/40 text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            onClick={onAction}
                            disabled={state.loading}
                            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white ${buttonClass} disabled:opacity-60 flex items-center gap-2 transition-colors`}
                        >
                            {state.loading && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            <span>{confirmLabel}</span>
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const PortalMenu = ({ actions, position, onClose, menuRef }) => {
        if (typeof document === 'undefined') return null;

        return createPortal(
            <div
                ref={menuRef}
                style={{
                    position: 'fixed',
                    top: position.top,
                    left: position.left,
                    zIndex: 9999,
                    transform: 'translateX(-100%)'
                }}
                className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/40 p-4 animate-in fade-in zoom-in duration-200 min-w-[320px]"
            >
                <div className="text-xs font-semibold text-gray-400 dark:text-slate-500 mb-3 text-left uppercase tracking-wider px-1">Thao tác</div>
                <div className="grid grid-cols-4 gap-3 justify-start">
                    {actions.map((btn, idx) => (
                        <ActionButton
                            key={idx}
                            icon={btn.icon}
                            label={btn.label}
                            variant={btn.action === 'delete' ? 'delete' : (btn.action === 'approve' ? 'green' : (btn.action === 'reject' ? 'red' : 'blue'))}
                            size="sm"
                            disabled={btn.disabled}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (!btn.disabled) {
                                    handleAction(openMenuId, btn.action);
                                }
                            }}
                        />
                    ))}
                </div>
            </div>,
            document.body
        );
    };

    const NotifyEvaluatorModal = ({ state, onClose }) => {
        if (!state.open) return null;

        const handleToggleSelectAll = () => {
            if (state.selectedEvaluatorIds.length === state.evaluators.length) {
                setNotifyEvaluatorState(prev => ({ ...prev, selectedEvaluatorIds: [] }));
            } else {
                setNotifyEvaluatorState(prev => ({ ...prev, selectedEvaluatorIds: state.evaluators.map(e => e._id) }));
            }
        };

        const handleToggleSelect = (id) => {
            setNotifyEvaluatorState(prev => {
                const isSelected = prev.selectedEvaluatorIds.includes(id);
                if (isSelected) {
                    return { ...prev, selectedEvaluatorIds: prev.selectedEvaluatorIds.filter(i => i !== id) };
                } else {
                    return { ...prev, selectedEvaluatorIds: [...prev.selectedEvaluatorIds, id] };
                }
            });
        };

        const handleToggleHistory = (id) => {
            setNotifyEvaluatorState(prev => {
                const isExpanded = prev.expandedHistoryIds.includes(id);
                return {
                    ...prev,
                    expandedHistoryIds: isExpanded
                        ? prev.expandedHistoryIds.filter(item => item !== id)
                        : [...prev.expandedHistoryIds, id]
                };
            });
        };

        const handleConfirmNotify = async () => {
            if (state.selectedEvaluatorIds.length === 0) {
                toast.error('Vui lòng chọn ít nhất một kiểm định viên');
                return;
            }

            try {
                setNotifyEvaluatorState(prev => ({ ...prev, loading: true }));
                const response = await apiMethods.reports.notifyEvaluators(state.reportId, state.selectedEvaluatorIds);
                if (response.data.success) {
                    toast.success(response.data.message || 'Đã gửi thông báo thành công');
                    await fetchNotifyEvaluators(state.reportId);
                } else {
                    toast.error(response.data.message || 'Lỗi khi gửi thông báo');
                    setNotifyEvaluatorState(prev => ({ ...prev, loading: false }));
                }
            } catch (error) {
                console.error('Notify evaluators error:', error);
                toast.error('Lỗi khi gửi thông báo');
                setNotifyEvaluatorState(prev => ({ ...prev, loading: false }));
            }
        };

        return (
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 dark:bg-black/80 backdrop-blur-sm p-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full mx-auto p-6 border border-transparent dark:border-white/40 animate-in fade-in zoom-in duration-200">
                    <div className="flex items-start gap-3 mb-6">
                        <div className="mt-1">
                            <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center">
                                <BellRing className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                            </div>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100">
                                Gửi thông báo cho Kiểm định viên
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-slate-300">
                                Chọn danh sách kiểm định viên bạn muốn gửi thông báo nhắc nhở.
                            </p>
                        </div>
                    </div>

                    <div className="max-h-[300px] overflow-y-auto mb-6 border border-gray-100 dark:border-white/10 rounded-xl">
                        {state.fetching ? (
                            <div className="py-8 flex justify-center">
                                <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
                            </div>
                        ) : state.evaluators.length === 0 ? (
                            <div className="py-8 text-center text-gray-500 text-sm">
                                Không tìm thấy kiểm định viên nào được phân công.
                            </div>
                        ) : (
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="bg-gray-50 dark:bg-slate-800 sticky top-0">
                                    <tr>
                                        <th className="px-4 py-2 w-10 border-r border-gray-200 dark:border-white/10 text-center">
                                            <input
                                                type="checkbox"
                                                checked={state.evaluators.length > 0 && state.selectedEvaluatorIds.length === state.evaluators.length}
                                                onChange={handleToggleSelectAll}
                                                className="rounded border-gray-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                                            />
                                        </th>
                                        <th className="px-4 py-2 w-16 font-semibold text-gray-700 dark:text-slate-300 border-r border-gray-200 dark:border-white/10 text-center">STT</th>
                                        <th className="px-4 py-2 font-semibold text-gray-700 dark:text-slate-300 border-r border-gray-200 dark:border-white/10 text-center">Họ và tên</th>
                                        <th className="px-4 py-2 w-[220px] font-semibold text-gray-700 dark:text-slate-300 text-center">Số lần gửi thông báo</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                                    {state.evaluators.map((evaluator, index) => (
                                        <tr 
                                            key={evaluator._id} 
                                            className="hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer transition-colors"
                                            onClick={() => handleToggleSelect(evaluator._id)}
                                        >
                                            <td className="px-4 py-3 border-r border-gray-100 dark:border-white/5 text-center" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={state.selectedEvaluatorIds.includes(evaluator._id)}
                                                    onChange={() => handleToggleSelect(evaluator._id)}
                                                    className="rounded border-gray-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                                                />
                                            </td>
                                            <td className="px-4 py-3 border-r border-gray-100 dark:border-white/5 text-center text-gray-500 font-medium">
                                                {index + 1}
                                            </td>
                                            <td className="px-4 py-3 border-r border-gray-100 dark:border-white/5">
                                                <div className="flex items-center gap-3">
                                                    {evaluator.avatar ? (
                                                        <img src={evaluator.avatar} className="w-8 h-8 rounded-full border border-gray-100" />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900 flex items-center justify-center text-sky-600 dark:text-sky-300 font-bold text-xs">
                                                            {evaluator.fullName?.charAt(0)}
                                                        </div>
                                                    )}
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-gray-900 dark:text-slate-100">{evaluator.fullName}</span>
                                                        <span className="text-xs text-gray-500">{evaluator.email}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleHistory(evaluator._id)}
                                                    className="w-full rounded-xl border border-sky-100 dark:border-sky-500/20 bg-sky-50/70 dark:bg-sky-500/10 px-3 py-2 text-left hover:bg-sky-100/80 dark:hover:bg-sky-500/15 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-semibold text-sky-700 dark:text-sky-300">
                                                                {evaluator.notificationCount || 0} lần
                                                            </span>
                                                            <span className="text-[11px] text-gray-500 dark:text-slate-400">
                                                                {evaluator.notificationCount > 0 ? 'Bấm để xem lịch sử gửi' : 'Chưa có lần gửi nào'}
                                                            </span>
                                                        </div>
                                                        {state.expandedHistoryIds.includes(evaluator._id) ? (
                                                            <ChevronUp className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                                                        ) : (
                                                            <ChevronDown className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                                                        )}
                                                    </div>
                                                </button>
                                                {state.expandedHistoryIds.includes(evaluator._id) && (
                                                    <div className="mt-2 rounded-xl border border-gray-100 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 max-h-36 overflow-y-auto">
                                                        {Array.isArray(evaluator.notificationHistory) && evaluator.notificationHistory.length > 0 ? (
                                                            <div className="space-y-1.5">
                                                                {evaluator.notificationHistory.map((sentAt, historyIndex) => (
                                                                    <div
                                                                        key={`${evaluator._id}-${sentAt}-${historyIndex}`}
                                                                        className="text-xs text-gray-600 dark:text-slate-300"
                                                                    >
                                                                        {historyIndex + 1}. {formatDateTime(sentAt)}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <div className="text-xs text-gray-500 dark:text-slate-400">
                                                                Chưa có lịch sử gửi thông báo.
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    <div className="flex justify-between items-center mt-6">
                        <span className="text-xs text-gray-500 dark:text-slate-400">
                            Đã chọn: <span className="font-bold text-sky-600 dark:text-sky-400">{state.selectedEvaluatorIds.length}/{state.evaluators.length}</span>
                        </span>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={state.loading}
                                className="px-4 py-2 rounded-xl border border-gray-300 dark:border-white/40 text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmNotify}
                                disabled={state.loading || state.fetching || state.selectedEvaluatorIds.length === 0}
                                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-sky-400 to-sky-600 hover:shadow-md disabled:opacity-60 flex items-center gap-2 transition-colors"
                            >
                                {state.loading && (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                )}
                                <span>Gửi ngay</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const ReviewModal = ({ state, onClose, onAction, onFeedbackChange }) => {
        if (!state.open) return null;

        const isApprove = state.action === 'approve';
        const modalTitle = isApprove ? 'Phê duyệt báo cáo' : 'Từ chối báo cáo';
        const buttonLabel = isApprove ? 'Phê duyệt' : 'Từ chối';
        const themeColor = isApprove ? 'green' : 'red';
        const buttonColorClass = isApprove ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700';

        return (
            <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 dark:bg-black/80 backdrop-blur-sm p-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full mx-auto p-6 border border-transparent dark:border-white/40 animate-in fade-in zoom-in duration-200">
                    <div className="flex items-start gap-3">
                        <div className="mt-1">
                            <div className={`w-9 h-9 rounded-xl bg-${themeColor}-50 dark:bg-${themeColor}-500/10 flex items-center justify-center`}>
                                {isApprove ? <CheckCircle className={`w-5 h-5 text-${themeColor}-600 dark:text-${themeColor}-400`} /> : <XCircle className={`w-5 h-5 text-${themeColor}-600 dark:text-${themeColor}-400`} />}
                            </div>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">
                                {modalTitle}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
                                {isApprove
                                    ? 'Bạn có chắc chắn muốn phê duyệt báo cáo này không?'
                                    : 'Vui lòng nhập lý do từ chối báo cáo để tác giả có thể sửa đổi.'}
                            </p>

                            <label htmlFor="feedback" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                                {isApprove ? 'Ghi chú (Không bắt buộc)' : 'Lý do từ chối (Bắt buộc)'}
                            </label>
                            <textarea
                                id="feedback"
                                value={state.feedback}
                                onChange={(e) => onFeedbackChange(e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-white/40 rounded-xl shadow-sm focus:ring-sky-500 focus:border-sky-500 transition-all text-sm resize-none bg-white dark:bg-slate-950 dark:text-slate-100"
                                placeholder={isApprove ? 'Ví dụ: Báo cáo tốt, không cần sửa đổi thêm.' : 'Nhập lý do từ chối báo cáo tại đây...'}
                            />
                            {isApprove ? (
                                <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">
                                    Ghi chú này sẽ được lưu lại, nhưng không bắt buộc.
                                </p>
                            ) : (
                                <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                                    Lý do từ chối là bắt buộc.
                                </p>
                            )}

                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={state.loading}
                            className="px-4 py-2 rounded-xl border border-gray-300 dark:border-white/40 text-sm font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            onClick={onAction}
                            disabled={state.loading || (state.action === 'reject' && (!state.feedback || state.feedback.trim() === ''))}
                            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white ${buttonColorClass} disabled:opacity-60 flex items-center gap-2 transition-colors`}
                        >
                            {state.loading && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            <span>{buttonLabel}</span>
                        </button>
                    </div>
                </div>
            </div>
        );
    };


    const Pagination = ({ className }) => (
        <div className={className || "bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white/40 px-4 py-3 flex items-center justify-between sm:px-6 mt-0 rounded-b-xl shadow-lg border-x border-b border-gray-100 dark:border-white/5"}>
            <div className="flex items-center gap-4">
                <div className="relative">
                    <select
                        value={pagination.limit}
                        onChange={(e) => handleLimitChange(e.target.value)}
                        className="appearance-none bg-white dark:bg-slate-950 border border-gray-300 dark:border-white/40 text-gray-700 dark:text-slate-200 py-1.5 pl-3 pr-8 rounded-xl leading-tight focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-sky-500 text-sm font-medium shadow-sm hover:border-gray-400 dark:hover:border-white/20 transition-colors cursor-pointer"
                    >
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                        <option value="200">200</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500 dark:text-slate-400">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>

                <div className="text-sm text-gray-700 dark:text-slate-300">
                    Tổng số: <span className="font-bold">{pagination.total || 0}</span>.
                    <span className="hidden sm:inline ml-1">
                        Hiển thị {pagination.total > 0 ? ((pagination.current - 1) * pagination.limit + 1) : 0} - {Math.min(pagination.current * pagination.limit, pagination.total)}
                    </span>
                </div>
            </div>

            <div className="flex items-center -space-x-px rounded-xl shadow-sm isolate overflow-hidden">
                <button
                    onClick={() => handlePageChange(1)}
                    disabled={pagination.current === 1}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-l-xl disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang đầu"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </button>
                <button
                    onClick={() => handlePageChange(pagination.current - 1)}
                    disabled={pagination.current === 1}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang trước"
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>

                {(() => {
                    let pages = [];
                    const total = pagination.pages || 1;
                    const current = pagination.current;

                    if (total <= 7) {
                        pages = Array.from({ length: total }, (_, i) => i + 1);
                    } else {
                        if (current <= 4) {
                            pages = [1, 2, 3, 4, 5, '...', total];
                        } else if (current >= total - 3) {
                            pages = [1, '...', total - 4, total - 3, total - 2, total - 1, total];
                        } else {
                            pages = [1, '...', current - 1, current, current + 1, '...', total];
                        }
                    }

                    return pages.map((pageNum, idx) => {
                        if (pageNum === '...') {
                            return <span key={idx} className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-700 dark:text-slate-300 ring-1 ring-inset ring-gray-300 dark:ring-white/10 focus:outline-offset-0">...</span>;
                        }
                        return (
                            <button
                                key={idx}
                                onClick={() => typeof pageNum === 'number' && handlePageChange(pageNum)}
                                className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset focus:z-20 focus:outline-offset-0 ${
                                    pagination.current === pageNum
                                        ? 'z-10 bg-gradient-to-r from-sky-400 to-sky-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ring-sky-500'
                                        : 'text-gray-900 dark:text-slate-200 ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 bg-white dark:bg-slate-950'
                                }`}
                            >
                                {pageNum}
                            </button>
                        );
                    });
                })()}

                <button
                    onClick={() => handlePageChange(pagination.current + 1)}
                    disabled={pagination.current === (pagination.pages || 1)}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang sau"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
                <button
                    onClick={() => handlePageChange(pagination.pages || 1)}
                    disabled={pagination.current === (pagination.pages || 1)}
                    className="relative inline-flex items-center px-2 py-2 text-gray-400 dark:text-slate-400 ring-1 ring-inset ring-gray-300 dark:ring-white/10 hover:bg-gray-50 dark:hover:bg-white/5 focus:z-20 focus:outline-offset-0 rounded-r-xl disabled:opacity-50 disabled:cursor-not-allowed bg-white dark:bg-slate-950"
                    title="Trang cuối"
                >
                    <ChevronsRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    );

    if (viewMode === 'list') {
        return (
            <div className="flex flex-col">
                <ConfirmModal
                    state={confirmState}
                    onClose={closeConfirmModal}
                    onAction={handleConfirmAction}
                />

                <ReviewModal
                    state={reviewState}
                    onClose={closeReviewModal}
                    onAction={handleReviewAction}
                    onFeedbackChange={(value) => setReviewState(prev => ({ ...prev, feedback: value }))}
                />
                <NotifyEvaluatorModal state={notifyEvaluatorState} onClose={() => setNotifyEvaluatorState(prev => ({ ...prev, open: false }))} />

                <div className="bg-white dark:bg-slate-900 rounded-t-xl shadow-lg border-t border-x border-gray-100 dark:border-white/40 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead className="bg-gradient-to-r from-sky-50 to-sky-100/50 dark:from-slate-900 dark:to-slate-900">
                            <tr>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[50px]">STT</th>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[90px]">Nhiệm vụ</th>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[110px]">Mã Báo cáo</th>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 min-w-[200px]">Tiêu đề</th>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[90px]">Loại</th>
                                {showStandardCol && (
                                    <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[100px]">Tiêu chuẩn</th>
                                )}
                                {showCriteriaCol && (
                                    <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[90px]">Tiêu chí</th>
                                )}
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[130px]">Trạng thái</th>
                                {showEvaluationProgressCol && (
                                    <th className="px-2 py-4 text-center align-middle text-xs text-gray-700 dark:text-slate-300 font-medium border-r border-gray-100 dark:border-white/40 w-[100px]">Đánh giá</th>
                                )}
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[130px]">Người tạo</th>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-r border-b border-gray-200 dark:border-white/40 w-[120px]">Ngày tạo</th>
                                <th className="px-2 py-4 text-center align-middle text-xs font-bold text-sky-900 dark:text-slate-300 uppercase border-b border-gray-200 dark:border-white/40 w-[80px]">Thao tác</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-white/5 bg-white dark:bg-slate-900">
                            {reports.length > 0 ? (
                                reports.map((report, index) => {
                                    const current = pagination.current || 1;
                                    const limit = pagination.limit || 10;
                                    const stt = (current - 1) * limit + index + 1;
                                    const taskCode = report.taskId?.taskCode || report.taskCode || '-';
                                    return (
                                        <tr key={report._id} className="hover:bg-sky-50/50 dark:hover:bg-white/5 transition-colors border-b border-gray-100 dark:border-white/5 last:border-b-0">
                                            <td className="px-2 py-3 text-center align-middle text-sm text-gray-600 dark:text-slate-400 font-medium border-r border-gray-100 dark:border-white/5">{stt}</td>
                                            <td className="px-2 py-3 text-center align-middle border-r border-gray-100 dark:border-white/5">
                                                {taskCode !== '-' ? (
                                                    <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-xl border border-indigo-100 dark:border-indigo-500/20 whitespace-nowrap">
                                                            {taskCode}
                                                        </span>
                                                ) : (
                                                    <span className="text-gray-400 dark:text-slate-600">-</span>
                                                )}
                                            </td>
                                            <td className="px-2 py-3 text-center align-middle border-r border-gray-100 dark:border-white/5">
                                                    <span className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 px-2 py-1 rounded-xl border border-sky-100 dark:border-sky-500/20 whitespace-nowrap">
                                                        {report.code}
                                                    </span>
                                            </td>
                                            <td className="px-2 py-3 align-middle border-r border-gray-100 dark:border-white/5">
                                                <p className="text-sm font-semibold text-gray-800 dark:text-slate-200 line-clamp-2 text-left" title={report.title}>
                                                    {report.title}
                                                </p>
                                            </td>
                                            <td className="px-2 py-3 text-center align-middle border-r border-gray-100 dark:border-white/5">
                                                    <span className="text-[11px] text-gray-600 dark:text-slate-400 bg-gray-100 dark:bg-white/10 px-2 py-1 rounded-xl whitespace-nowrap">
                                                        {getTypeText(report.type).replace('Báo cáo ', '')}
                                                    </span>
                                            </td>
                                            {showStandardCol && (
                                                <td className="px-2 py-3 text-sm text-center align-middle border-r border-gray-100 dark:border-white/5">
                                                    {report.standardId ? (
                                                        <button onClick={() => toggleExpandRow(report.standardId._id)} className="font-bold text-sky-600 dark:text-sky-400 text-xs hover:underline" title={report.standardId.name}>
                                                            {report.standardId.code}
                                                        </button>
                                                    ) : '-'}
                                                </td>
                                            )}
                                            {showCriteriaCol && (
                                                <td className="px-2 py-3 text-sm text-center align-middle border-r border-gray-100 dark:border-white/5">
                                                    {report.criteriaId ? (
                                                        <button onClick={() => toggleExpandRow(report.criteriaId._id)} className="font-bold text-sky-600 dark:text-sky-400 text-xs hover:underline" title={report.criteriaId.name}>
                                                            {report.criteriaId.code}
                                                        </button>
                                                    ) : '-'}
                                                </td>
                                            )}
                                            <td className="px-2 py-3 text-center align-middle border-r border-gray-100 dark:border-white/5">
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border whitespace-nowrap ${getStatusColor(report.status)}`}>
                                                            {getStatusText(report.status)}
                                                        </span>
                                                        {isReportOverdue(report) && (
                                                            <span className="text-[10px] font-bold text-orange-700 dark:text-orange-400">Quá hạn</span>
                                                        )}
                                                    </div>
                                                </td>
                                            {showEvaluationProgressCol && (
                                                <td className="px-2 py-3 text-center align-middle text-xs text-gray-700 dark:text-slate-300 font-medium border-r border-gray-100 dark:border-white/5">
                                                    {(() => {
                                                        const total = report.evaluationSummary?.totalAssignments || 0;
                                                        const completed = report.evaluationSummary?.completedEvaluations || 0;

                                                        const percent = total > 0
                                                            ? Math.min(100, Math.round((completed / total) * 100))
                                                            : 0;
                                                        const isCompleted = total > 0 && completed === total;

                                                        return (
                                                            <div className="flex flex-col items-center gap-1">
                                                                <span className={`px-3 py-2 text-xs font-semibold rounded-xl border-2 ${
                                                                    isCompleted
                                                                        ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-500/30'
                                                                        : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-400 border-gray-300 dark:border-white/40'
                                                                }`}>
                                                                    {completed}/{total}
                                                                </span>
                                                            </div>
                                                        );
                                                    })()}
                                                </td>
                                            )}
                                            <td className="px-2 py-3 text-center align-middle text-sm text-gray-700 dark:text-slate-300 font-medium border-r border-gray-100 dark:border-white/5">
                                                <div className="flex flex-col items-center">
                                                    <span>{report.createdBy?.fullName || 'N/A'}</span>
                                                    {report.isEditingByGrantedPermission && (
                                                        <span className="mt-1 text-[11px] font-normal text-sky-600 dark:text-sky-400">
                                                            Bạn được cấp quyền sửa
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-2 py-3 text-center align-middle text-xs text-gray-500 dark:text-slate-400 font-medium border-r border-gray-100 dark:border-white/5">
                                                {renderCreatedDateTime(report.createdAt)}
                                            </td>
                                            <td className="px-2 py-3 text-center align-middle relative">
                                                <div className="flex justify-center">
                                                    <ActionButton
                                                        icon={MoreVertical}
                                                        variant="menu_trigger"
                                                        size="sm"
                                                        onClick={(e) => handleMenuClick(e, report._id)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={
                                        showStandardCol && showCriteriaCol
                                            ? (showEvaluationProgressCol ? 12 : 11)
                                            : ((showStandardCol || showCriteriaCol)
                                                ? (showEvaluationProgressCol ? 11 : 10)
                                                : (showEvaluationProgressCol ? 10 : 9))
                                    } className="px-6 py-12 text-center text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-900">

                                        <div className="flex flex-col items-center justify-center">
                                            <FileText className="w-10 h-10 text-gray-300 dark:text-slate-600 mb-2" />
                                            <p className="font-medium">Không có dữ liệu hiển thị</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <Pagination />

                {openMenuId && (
                    <PortalMenu
                        actions={getReportActions(reports.find(r => r._id === openMenuId)).map(action => ({
                            ...action,
                            onClick: (e) => handleAction(openMenuId, action.action)
                        }))}
                        position={menuPosition}
                        menuRef={menuRef}
                    />
                )}
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full">
            <ConfirmModal
                state={confirmState}
                onClose={closeConfirmModal}
                onAction={handleConfirmAction}
            />

            <ReviewModal
                state={reviewState}
                onClose={closeReviewModal}
                onAction={handleReviewAction}
                onFeedbackChange={(value) => setReviewState(prev => ({ ...prev, feedback: value }))}
            />
            <NotifyEvaluatorModal state={notifyEvaluatorState} onClose={() => setNotifyEvaluatorState(prev => ({ ...prev, open: false }))} />

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 bg-gray-50 dark:bg-slate-900 flex-1">
                {reports.length > 0 ? (
                    reports.map((report) => {
                        const actions = getReportActions(report);
                        return (
                            <div key={report._id} className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-white/40 shadow-sm hover:shadow-md hover:bg-gray-50 dark:hover:bg-slate-700 transition-all flex flex-col h-full group">
                                <div className="p-5 flex-1 flex flex-col gap-3">
                                    <div className="flex justify-between items-start">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/10 px-2 py-1 rounded-xl border border-sky-100 dark:border-sky-500/20">
                                            {getTypeText(report.type).replace('Báo cáo ', '')}
                                        </span>
                                        <div className="flex flex-col items-end gap-1">
                                            <span className={`px-2 py-1 text-[10px] font-bold rounded-xl border ${getStatusColor(report.status)}`}>
                                                {getStatusText(report.status)}
                                            </span>
                                            {isReportOverdue(report) && (
                                                <span className="text-[10px] font-bold text-orange-700 dark:text-orange-400">Quá hạn</span>
                                            )}
                                        </div>
                                    </div>

                                    <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm line-clamp-2 min-h-[40px] group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors" title={report.title}>
                                        {report.title}
                                    </h3>

                                    <div className="grid grid-cols-2 gap-x-2 gap-y-3 text-xs text-gray-500 dark:text-slate-400 mt-auto pt-3 border-t border-gray-50 dark:border-white/5">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 dark:text-slate-500 uppercase flex items-center gap-1 font-semibold"><Tag size={10}/> Mã báo cáo</span>
                                            <span className="font-mono font-medium text-gray-700 dark:text-slate-300 truncate bg-gray-50 dark:bg-white/5 px-1.5 py-0.5 rounded-xl w-fit" title={report.code}>{report.code}</span>
                                        </div>

                                        {report.taskId?.taskCode && (
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-gray-400 dark:text-slate-500 uppercase flex items-center gap-1 font-semibold"><ListTodo size={10}/> Nhiệm vụ</span>
                                                <span className="font-mono font-medium text-indigo-600 dark:text-indigo-400 truncate bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 rounded-xl w-fit">{report.taskId.taskCode}</span>
                                            </div>
                                        )}

                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 dark:text-slate-500 uppercase flex items-center gap-1 font-semibold"><User size={10}/> Người tạo</span>
                                            <span className="font-medium text-gray-700 dark:text-slate-300 truncate">{report.createdBy?.fullName || 'N/A'}</span>
                                            {report.isEditingByGrantedPermission && (
                                                <span className="mt-1 text-[11px] font-normal text-sky-600 dark:text-sky-400">
                                                    Bạn được cấp quyền sửa
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 dark:text-slate-500 uppercase flex items-center gap-1 font-semibold"><Calendar size={10}/> Ngày tạo</span>
                                            <span className="font-medium text-gray-700 dark:text-slate-300">
                                                {renderCreatedDateTime(report.createdAt)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="px-4 py-3 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-100 dark:border-white/40 rounded-b-xl flex flex-wrap gap-2 justify-between items-center w-full">
                                    {actions.map((btn, idx) => (
                                        <ActionButton
                                            key={idx}
                                            icon={btn.icon}
                                            label={null}
                                            variant={btn.action === 'delete' ? 'delete' : (btn.action === 'approve' ? 'green' : (btn.action === 'reject' ? 'red' : 'blue'))}
                                            size="sm"
                                            disabled={btn.disabled}
                                            title={btn.label}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (!btn.disabled) handleAction(report._id, btn.action);
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <div className="col-span-full p-12 text-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/40 rounded-xl shadow-sm">
                        <FileText className="w-12 h-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="font-medium text-gray-600 dark:text-slate-400">Không có dữ liệu hiển thị.</p>
                    </div>
                )}
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-100 dark:border-white/40 overflow-hidden mt-6">
                <Pagination className="bg-white dark:bg-slate-900 px-4 py-3 flex items-center justify-between sm:px-6" />
            </div>
        </div>
    );
}

export default ReportListTable;
