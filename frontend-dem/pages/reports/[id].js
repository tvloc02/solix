import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import { apiMethods } from '../../services/api'
import reportService from '../../services/reportService'
import toast from 'react-hot-toast'
import { createPortal } from 'react-dom';
import EditRequestsPopup from '../../components/reports/EditRequestsPopup'
import ReportDetailPopup from '../../components/reports/ReportDetailPopup'

import {
    ArrowLeft, ArrowDown, Edit, Download, CheckCircle, Eye, FileText, Calendar, User,
    MessageSquare, Loader2, Link as LinkIcon, Users, XCircle, Trash2, RotateCcw, Send, ChevronDown, Maximize2, Minimize2, Layers, ShieldCheck, MoreHorizontal, Clock, BookOpen, Disc, CheckSquare, Activity, FileType, Award, Target, AlertTriangle, Sparkles
} from 'lucide-react'
import { formatDate, formatDateTimeFull } from '../../utils/helpers'

// --- Components UI ---

const MetaInfoBlock = ({ icon: Icon, label, value, colorClass = "text-blue-900", subValue }) => (
    <div className="group relative h-full">
        <div className="flex items-stretch h-full">
            <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden transition-all duration-200 group-hover:shadow-md group-hover:border-blue-300 dark:group-hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-slate-700/50">
                <div className="flex items-center gap-3 px-5 py-4">
                    <div className="flex-shrink-0">
                        <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm border border-blue-200 dark:border-slate-600">
                            <Icon size={20} />
                        </div>
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-gray-500 dark:text-white uppercase tracking-wider mb-1">
                            {label}
                        </div>
                        <div className={`text-sm font-bold ${colorClass} dark:text-white truncate`} title={value}>
                            {value || '---'}
                        </div>
                        {subValue && <div className="text-xs text-gray-500 dark:text-white truncate" title={subValue}>{subValue}</div>}
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const StatusRowBlock = ({ icon: Icon, label, value, statusColor = '' }) => (
    <div className="group relative h-full">
        <div className="flex items-stretch h-full">
            <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden transition-all duration-200 group-hover:shadow-md group-hover:border-blue-300 dark:group-hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-slate-700/50">
                <div className="flex items-center gap-3 px-5 py-4">
                    <div className="flex-shrink-0">
                        <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm border border-blue-200 dark:border-slate-600">
                            <Icon size={20} />
                        </div>
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-gray-500 dark:text-white uppercase tracking-wider mb-1">
                            {label}
                        </div>
                        <div className={`text-sm font-bold text-gray-800 dark:text-white truncate ${statusColor}`} title={value}>
                            {value || '---'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const DownloadDropdown = ({ handleDownloadReport, actionLoading, isHeader = false }) => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const close = () => setIsOpen(false);
        if (isOpen) window.addEventListener('click', close);
        return () => window.removeEventListener('click', close);
    }, [isOpen]);

    const buttonClass = isHeader
        ? "inline-flex items-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-sm transition-all backdrop-blur-md border border-white/20 shadow-sm"
        : "px-6 h-[46px] bg-white dark:bg-slate-100 text-blue-600 rounded-xl hover:shadow-lg hover:scale-105 transition-all flex items-center justify-center gap-2 font-semibold text-lg";

    return (
        <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={buttonClass}
                disabled={actionLoading.download}
            >
                {actionLoading.download ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                Tải xuống
                <ChevronDown className={`ml-2 h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-xl z-30 overflow-hidden animate-in fade-in zoom-in-95 origin-top-right">
                    <div className="p-2">
                        <button onClick={() => handleDownloadReport('html')} className="w-full text-left px-4 py-3 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 dark:hover:text-blue-400 transition-colors flex items-center gap-3 rounded-xl">
                            <div className="p-1.5 bg-blue-100 dark:bg-slate-700 text-blue-600 dark:text-blue-400 rounded-lg"><LinkIcon size={16} /></div>
                            HTML (Web)
                        </button>
                        <button onClick={() => handleDownloadReport('docx')} className="w-full text-left px-4 py-3 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 dark:hover:text-blue-400 transition-colors flex items-center gap-3 rounded-xl mt-1">
                            <div className="p-1.5 bg-blue-100 dark:bg-slate-700 text-blue-600 dark:text-blue-400 rounded-lg"><FileText size={16} /></div>
                            DOCX (Word)
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const EvidenceTab = ({ evidences }) => (
    <div className="p-6">
        <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-black flex items-center gap-2">
                <LinkIcon className="text-blue-600" size={20} />
                Danh sách minh chứng <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">{evidences.length}</span>
            </h3>
        </div>

        {evidences.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700">
                <LinkIcon className="h-12 w-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-slate-400">Chưa có minh chứng nào được liên kết.</p>
            </div>
        ) : (
            <div className="grid gap-4">
                {evidences.map((item, index) => {
                    const ev = item.evidenceId || {}
                    const files = ev.files || []
                    return (
                        <div key={item._id || index} className="group relative p-4 border border-gray-200 dark:border-slate-700 rounded-xl hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all bg-white dark:bg-slate-800">
                            <div className="flex items-start gap-4">
                                <div className="flex-shrink-0 mt-1">
                                    <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                        <LinkIcon size={20} />
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-slate-700 px-2 py-0.5 rounded border border-blue-100 dark:border-slate-600">
                                            {ev.code || 'N/A'}
                                        </span>
                                        <span className="text-xs text-gray-400 dark:text-slate-500">•</span>
                                        <span className="text-xs text-gray-500 dark:text-slate-400">Phiên bản mới nhất</span>
                                    </div>
                                    <h4 className="text-base font-semibold text-gray-900 dark:text-slate-100 mb-1 truncate pr-4" title={ev.name}>
                                        {ev.name || 'Không có tên minh chứng'}
                                    </h4>
                                    {item.contextText && (
                                        <p className="text-sm text-gray-600 dark:text-slate-300 italic border-l-2 border-gray-200 dark:border-slate-600 pl-2 mt-2">"{item.contextText}"</p>
                                    )}
                                    <div className="space-y-2 mt-3">
                                        {files.length > 0 ? (
                                                    files.map((file) => (
                                                <div
                                                    key={file._id}
                                                    className="w-full flex items-center justify-between gap-2 px-2"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => window.open(file.path, '_blank')}
                                                        className="min-w-0 flex-1 text-left text-xs px-3 py-2 bg-blue-50 dark:bg-slate-700 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-slate-600 transition-colors truncate border border-blue-200 dark:border-slate-600"
                                                        title={file.originalName}
                                                    >
                                                        📄 {file.originalName}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => window.open(file.path, '_blank', 'noopener,noreferrer')}
                                                        className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-slate-600 rounded-lg transition-colors border border-blue-200/60 dark:border-slate-500/50"
                                                        title="Xem nội dung file"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-xs text-gray-500 dark:text-slate-400 italic">Không có file đính kèm</p>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        const evidenceId = ev._id
                                        if (!evidenceId) return
                                        window.open(`/public/evidences/id-${encodeURIComponent(evidenceId)}`, '_blank')
                                    }}
                                    className="flex-shrink-0 p-2 text-gray-400 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                >
                                    <Eye size={20} />
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>
        )}
    </div>
);

const CommentsTab = ({ comments: initialComments, reportId, canEdit, user, onCommentsChange }) => {
    const [comments, setComments] = useState(initialComments);

    const [newComment, setNewComment] = useState('');
    const [addingComment, setAddingComment] = useState(false);
    const [responseId, setResponseId] = useState(null);
    const [responseText, setResponseText] = useState('');
    const [responding, setResponding] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [responses, setResponses] = useState({});
    const [deletingResponseId, setDeletingResponseId] = useState(null);

    useEffect(() => {
        setComments(initialComments);
    }, [initialComments]);

    const syncComments = (next) => {
        setComments(next);
        if (typeof onCommentsChange === 'function') {
            onCommentsChange(next);
        }
    }

    const roles = Array.isArray(user?.roles) ? user.roles : [];
    const isManagerOrAdmin = roles.includes('manager') || roles.includes('admin');

    const canDeleteComment = (comment) => {
        const isReviewer = String(comment.reviewerId?._id) === String(user._id);
        const isReportEditor = !!canEdit;
        return isReviewer || isReportEditor || isManagerOrAdmin;
    };

    const handleAddComment = async () => {
        if (!newComment.trim()) {
            toast.error('Vui lòng nhập nội dung nhận xét');
            return;
        }
        try {
            setAddingComment(true);
            const response = await apiMethods.reports.addComment(reportId, { comment: newComment.trim() });
            toast.success('Thêm nhận xét thành công');
            setNewComment('');
            syncComments(response.data.data);
        } catch (error) {
            console.error('Add comment error:', error);
            toast.error('Lỗi khi thêm nhận xét');
        } finally {
            setAddingComment(false);

        }
    };

    const handleResolveComment = async (commentId) => {
        try {
            await apiMethods.reports.resolveComment(reportId, commentId);
            toast.success('Đánh dấu đã xử lý thành công');
            syncComments(comments.map(c => c._id === commentId ? { ...c, isResolved: true } : c));
        } catch (error) {
            console.error('Resolve comment error:', error);
            toast.error('Lỗi khi xử lý nhận xét');
        }
    };

    const handleDeleteComment = async (commentId) => {
        try {
            setDeletingId(commentId);
            await apiMethods.reports.deleteComment(reportId, commentId);
            toast.success('Đã xóa nhận xét');
            syncComments(comments.filter(c => c._id !== commentId));
        } catch (error) {
            console.error('Delete comment error:', error);
            toast.error('Lỗi khi xóa nhận xét');
        } finally {
            setDeletingId(null);

        }
    };

    const handleCommentResponse = async () => {
        if (!responseText.trim()) {
            toast.error('Vui lòng nhập nội dung phản hồi');
            return;
        }
        try {
            setResponding(true);
            // Tạo response object tạm thởi hiển thị ngay
            const newResponse = {
                _id: Date.now().toString(),
                text: responseText.trim(),
                author: user?.fullName || user?.name || 'Anonymous',
                authorId: user?._id,
                timestamp: new Date().toISOString(),
                isNew: true
            };

            setResponses(prev => ({
                ...prev,
                [responseId]: [...(prev[responseId] || []), newResponse]
            }));

            setResponseText('');
            setResponseId(null);
            toast.success('Phản hồi đã được thêm');

            // Có thể call API ở đây nếu cần lưu vào database
            // await apiMethods.reports.addResponse(reportId, responseId, { response: responseText.trim() });
        } catch (error) {
            console.error('Response error:', error);
            toast.error('Lỗi khi phản hồi');
        } finally {
            setResponding(false);
        }
    }

    const handleDeleteResponse = async (commentId, responseId) => {
        try {
            setDeletingResponseId(responseId);
            // Xóa từ state ngay
            setResponses(prev => ({
                ...prev,
                [commentId]: prev[commentId].filter(r => r._id !== responseId)
            }));
            toast.success('Đã xóa phản hồi');
        } catch (error) {
            console.error('Delete response error:', error);
            toast.error('Lỗi khi xóa phản hồi');
        } finally {
            setDeletingResponseId(null);
        }
    }

    return (
        <div className="p-6 space-y-8">
            <div className="bg-white dark:bg-slate-800 p-1 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Viết nhận xét, góp ý cho báo cáo này..." className="w-full px-4 py-3 rounded-xl focus:outline-none resize-none text-gray-700 dark:text-slate-200 bg-transparent min-h-[100px]" />
                <div className="px-2 pb-2 flex justify-between items-center bg-gray-50/50 dark:bg-slate-700/50 rounded-b-xl border-t border-gray-100 dark:border-slate-600 pt-2">
                    <span className="text-xs text-gray-400 dark:text-slate-500 pl-2">Markdown supported</span>
                    <button onClick={handleAddComment} disabled={addingComment || !newComment.trim()} className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-all text-sm shadow-md hover:shadow-lg">
                        {addingComment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Gửi nhận xét
                    </button>
                </div>
            </div>
            <div className="space-y-6">
                <h3 className="text-lg font-bold text-gray-800 dark:text-black flex items-center gap-2"><MessageSquare className="text-blue-600 dark:text-blue-400" size={20} /> Trao đổi ({comments.length})</h3>
                {comments.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700">
                        <MessageSquare className="h-12 w-12 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-gray-500 dark:text-slate-400">Chưa có cuộc thảo luận nào.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {comments.map((comment) => (
                            <div key={comment._id} className={`rounded-2xl border transition-all overflow-hidden ${comment.isResolved ? 'bg-green-50/50 dark:bg-green-500/10 border-green-100 dark:border-green-800/50' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500 shadow-sm'}`}>
                                <div className="p-5">
                                    <div className="flex gap-4">
                                        <div className="flex-shrink-0">
                                            {comment.reviewerId?.avatar ? (
                                                <img
                                                    src={comment.reviewerId.avatar}
                                                    alt={comment.reviewerId?.fullName || 'Avatar'}
                                                    className="w-10 h-10 rounded-full object-cover shadow-sm border-2 border-white dark:border-slate-400"
                                                />
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold shadow-sm border-2 border-white dark:border-slate-400">
                                                    {comment.reviewerId?.fullName?.charAt(0) || 'U'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <h4 className="font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                                        {comment.reviewerId?.fullName || 'Người dùng'}
                                                        {String(comment.reviewerId?._id) === String(user._id) && (
                                                            <span className="text-[10px] bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-bold">BẠN</span>
                                                        )}
                                                    </h4>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400">{formatDate(comment.commentedAt)}</p>
                                                </div>

                                                {!comment.isResolved && (
                                                    <div className="flex gap-2 items-center flex-wrap">
                                                        <button
                                                            onClick={() => setResponseId(responseId === comment._id ? null : comment._id)}
                                                            className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-xl text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-600 hover:border-blue-200 transition-colors shadow-sm"
                                                            title="Phản hồi bình luận này"
                                                        >
                                                            <MessageSquare size={16} />
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => handleResolveComment(comment._id)}
                                                                className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-xl text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-600 hover:border-gray-300 transition-colors shadow-sm"
                                                                title="Đánh dấu đã xử lý"
                                                            >
                                                                <CheckCircle size={16} />
                                                            </button>
                                                        )}
                                                        {canDeleteComment(comment) && (
                                                            <button
                                                                onClick={() => handleDeleteComment(comment._id)}
                                                                disabled={deletingId === comment._id}
                                                                className="inline-flex items-center justify-center w-9 h-9 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50 hover:border-red-200 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                                                title="Xóa bình luận"
                                                            >
                                                                {deletingId === comment._id ? (
                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                ) : (
                                                                    <Trash2 size={16} />
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}

                                                {comment.isResolved && (
                                                    <span className="flex items-center gap-1 text-xs font-bold text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-500/10 px-2.5 py-1 rounded-full"><CheckCircle size={12} /> Đã giải quyết</span>
                                                )}
                                            </div>
                                            <div className="text-gray-700 dark:text-slate-200 text-sm leading-relaxed mt-3 bg-gray-50 dark:bg-slate-700/50 p-4 rounded-xl border border-gray-200 dark:border-slate-600">{comment.comment}</div>
                                        </div>
                                    </div>

                                    {/* Phần phản hồi */}
                                    {responses[comment._id] && responses[comment._id].length > 0 && (
                                        <div className="mt-4 ml-14 space-y-3 border-l-2 border-blue-200 dark:border-blue-700 pl-4">
                                            {responses[comment._id].map((response) => (
                                                <div key={response._id} className="bg-blue-50 dark:bg-blue-500/10 p-3 rounded-lg border border-blue-100 dark:border-blue-500/20">
                                                    <div className="flex gap-3">
                                                        <div className="flex-shrink-0">
                                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 text-white flex items-center justify-center font-bold text-xs shadow-sm border border-blue-300 dark:border-blue-200">
                                                                {response.author?.charAt(0).toUpperCase() || 'U'}
                                                            </div>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-xs font-bold text-blue-900 dark:text-blue-200">
                                                                        {response.author}
                                                                    </span>
                                                                    {String(response.authorId) === String(user._id) && (
                                                                        <span className="text-[9px] bg-blue-200 text-blue-800 px-1.5 py-0.5 rounded font-bold">BẠN</span>
                                                                    )}
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-xs text-gray-500 dark:text-slate-400">{formatDate(response.timestamp)}</span>
                                                                    {(String(response.authorId) === String(user._id) || canEdit) && (
                                                                        <button
                                                                            onClick={() => handleDeleteResponse(comment._id, response._id)}
                                                                            disabled={deletingResponseId === response._id}
                                                                            className="p-1 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 rounded transition-colors disabled:opacity-50"
                                                                            title="Xóa phản hồi"
                                                                        >
                                                                            {deletingResponseId === response._id ? (
                                                                                <Loader2 className="w-3 h-3 animate-spin" />
                                                                            ) : (
                                                                                <Trash2 className="w-3 h-3" />
                                                                            )}
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <p className="text-sm text-gray-700 dark:text-slate-200">{response.text}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Form phản hồi */}
                                    {responseId === comment._id && (
                                        <div className="mt-4 ml-14 animate-in fade-in slide-in-from-top-2">
                                            <div className="flex gap-2">
                                                <textarea
                                                    autoFocus
                                                    value={responseText}
                                                    onChange={(e) => setResponseText(e.target.value)}
                                                    placeholder="Viết phản hồi cho bình luận này..."
                                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none resize-none min-h-[80px]"
                                                />
                                            </div>
                                            <div className="flex gap-2 mt-2 justify-end">
                                                <button
                                                    onClick={() => setResponseId(null)}
                                                    className="px-3 py-2 bg-gray-200 dark:bg-slate-600 text-gray-700 dark:text-slate-200 rounded-lg font-bold hover:bg-gray-300 dark:hover:bg-slate-500 transition-colors"
                                                >
                                                    Hủy
                                                </button>
                                                <button
                                                    onClick={handleCommentResponse}
                                                    disabled={responding || !responseText.trim()}
                                                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed gap-2"
                                                >
                                                    {responding && <Loader2 className="w-4 h-4 animate-spin" />}
                                                    Gửi phản hồi
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const AttachmentTab = ({ report, handleDownloadAttachedFile }) => {
    return (
        <div className="p-6">
            {report.attachedFile ? (
                <div className="w-full">
                    <div className="flex items-center justify-between p-4 bg-blue-50/50 dark:bg-slate-800/50 border border-blue-200 dark:border-slate-700 rounded-xl hover:shadow-md transition-all">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 flex-shrink-0">
                                <FileText size={24} />
                            </div>
                            <div>
                                <div className="text-sm font-bold text-gray-900 dark:text-slate-100 break-all line-clamp-1">
                                    {report.attachedFile.originalName}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-slate-400 mt-1 font-medium">
                                    {(report.attachedFile.size / 1024 / 1024).toFixed(2)} MB
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 pl-4 border-l border-blue-200 dark:border-slate-600 ml-4">
                            <button
                                type="button"
                                onClick={() => window.open(`/api/reports/${report._id}/download-file`, '_blank')}
                                className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-slate-700 rounded-lg transition-colors tooltip-trigger"
                                title="Xem file"
                            >
                                <Eye size={18} />
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadAttachedFile}
                                className="p-2 text-blue-600 dark:text-white hover:bg-blue-100 dark:hover:bg-slate-700 rounded-lg transition-colors tooltip-trigger"
                                title="Tải xuống"
                            >
                                <Download size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="w-full py-16 text-center bg-gray-50 dark:bg-slate-800 rounded-2xl border border-dashed border-gray-300 dark:border-slate-700">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white dark:bg-slate-700 text-gray-300 dark:text-slate-500 mb-3 shadow-sm border border-gray-100 dark:border-slate-600">
                        <FileText size={24} />
                    </div>
                    <p className="text-gray-500 dark:text-slate-400 text-sm font-medium">Báo cáo này chưa có file đính kèm.</p>
                </div>
            )}
        </div>
    );
};

const getDisplayReportContentHtml = (html) => {
    let input = String(html || '').replace(/ï¿½/g, '')
    if (!input.trim()) return ''
    if (typeof document === 'undefined') return input

    const container = document.createElement('div')
    container.innerHTML = input

    // 1. Remove all elements with data-criteria-hint
    container.querySelectorAll('[data-criteria-hint="true"], [data-criteria-hint]').forEach((el) => el.remove())

    // 2. Process data-criteria-eval blocks: remove hint children and unwrap answers
    container.querySelectorAll('[data-criteria-eval="true"], [data-criteria-eval]').forEach((evalEl) => {
        evalEl.querySelectorAll('[data-criteria-hint="true"], [data-criteria-hint]').forEach((el) => el.remove())

        // Remove any non-answer child nodes inside eval block (e.g. indicators list, hint paragraphs)
        Array.from(evalEl.children).forEach((child) => {
            const isAnswer = child.getAttribute('data-criteria-answer') === 'true' || child.querySelector('[data-criteria-answer="true"]')
            if (!isAnswer) {
                child.remove()
            }
        })

        // Unwrap evalEl: move all remaining children before evalEl
        const parent = evalEl.parentNode
        if (parent) {
            while (evalEl.firstChild) {
                parent.insertBefore(evalEl.firstChild, evalEl)
            }
            evalEl.remove()
        }
    })

    // 3. Process data-criteria-answer blocks
    container.querySelectorAll('[data-criteria-answer="true"], [data-criteria-answer]').forEach((el) => {
        const text = (el.textContent || '').replace(/\u00A0/g, ' ').trim()
        const hasMedia = el.querySelector('img,table,ul,ol,a,span.evidence-link,iframe,video,audio')
        if (!text && !hasMedia) {
            el.remove()
            return
        }
        if (el?.style) {
            el.style.marginLeft = '0px'
            el.style.paddingLeft = '0px'
            el.style.textIndent = '0px'
        }
        el.removeAttribute('data-criteria-answer')
    })

    // 4. Remove standalone hint titles/paragraphs if any remain
    container.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6').forEach((el) => {
        const text = (el.textContent || '').replace(/\u00A0/g, ' ').trim()
        if (
            text === 'Tiêu chí đánh giá' ||
            text === 'Tiêu chí đánh giá:' ||
            text === 'Hướng dẫn' ||
            text === 'Chỉ số' ||
            (text.startsWith('Tiêu chí đánh giá') && text.length < 300)
        ) {
            el.remove()
        }
    })

    // 5. Remove empty leading elements
    while (container.firstChild) {
        const first = container.firstChild
        if (first.nodeType === 3 && !first.textContent.trim()) {
            first.remove()
        } else if (first.nodeType === 1 && (first.tagName === 'P' || first.tagName === 'DIV')) {
            const text = (first.textContent || '').replace(/\u00A0/g, ' ').trim()
            const hasMedia = first.querySelector('img,table,ul,ol,a,iframe,span.evidence-link')
            if (!text && !hasMedia) {
                first.remove()
            } else {
                break
            }
        } else {
            break
        }
    }

    // 6. Normalize all evidence links to absolute /public/evidences/ paths
    container.querySelectorAll('a.evidence-link, a[data-id], a[href*="public/evidences"]').forEach((a) => {
        const evidenceId = a.getAttribute('data-id') || a.getAttribute('data-evidence-id')
        let href = a.getAttribute('href') || ''
        if (evidenceId) {
            a.setAttribute('href', `/public/evidences/id-${encodeURIComponent(evidenceId)}`)
        } else if (href.includes('public/evidences/')) {
            const match = href.match(/public\/evidences\/(.+)$/)
            if (match && match[1]) {
                let cleanTarget = match[1].trim().replace(/^id[\s%20_.-]*([a-fA-F0-9]{24})/i, 'id-$1')
                a.setAttribute('href', `/public/evidences/${cleanTarget}`)
            }
        }
        a.setAttribute('target', '_blank')
        a.setAttribute('rel', 'noopener noreferrer')
    })

    return container.innerHTML
}

const ConfirmDialog = ({
    open,
    title = 'Xác nhận',
    message = 'Bạn có chắc chắn?',
    confirmText = 'Xác nhận',
    cancelText = 'Hủy',
    danger = false,
    loading = false,
    onConfirm,
    onCancel,
}) => {
    if (!open) return null
    if (typeof document === 'undefined') return null

    const dialog = (
        <div className="fixed inset-0 z-[9999]">
            <button
                type="button"
                aria-label="Đóng"
                onClick={loading ? undefined : onCancel}
                className="absolute inset-0 bg-black/50"
            />
            <div className="absolute inset-0 flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-white/10 overflow-hidden">
                    <div className="flex items-start gap-3 px-5 py-4 border-b border-gray-100 dark:border-white/10">
                        <div className={`mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center ${danger ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300' : 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300'}`}>
                            <AlertTriangle size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="text-base font-bold text-gray-900 dark:text-slate-100">{title}</div>
                            <div className="mt-1 text-sm text-gray-600 dark:text-slate-300 whitespace-pre-line break-words">{message}</div>
                        </div>
                        <button
                            type="button"
                            onClick={loading ? undefined : onCancel}
                            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-white/10"
                            title="Đóng"
                        >
                            <XCircle size={18} />
                        </button>
                    </div>

                    <div className="px-5 py-4 flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={loading}
                            className="px-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-60"
                        >
                            {cancelText}
                        </button>
                        <button
                            type="button"
                            onClick={onConfirm}
                            disabled={loading}
                            className={`px-4 py-2 rounded-xl text-white font-semibold disabled:opacity-60 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            {loading ? (
                                <span className="inline-flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Đang xử lý...
                                </span>
                            ) : (
                                confirmText
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )

    return createPortal(dialog, document.body)
}

export default function ReportDetail() {

    const router = useRouter()
    const { id } = router.query
    const { user, isLoading } = useAuth()

    const embedded = String(router?.query?.embedded || '') === '1'
    const didRedirectRef = useRef(false)

    const [report, setReport] = useState(null)

    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(null)
    const [activeTab, setActiveTab] = useState('content')
    const [evidences, setEvidences] = useState([])
    const [actionLoading, setActionLoading] = useState({})
    const [programName, setProgramName] = useState(null)

    const [versions, setVersions] = useState([])
    const [versionsLoading, setVersionsLoading] = useState(false)
    const [previewVersionIndex, setPreviewVersionIndex] = useState(null)
    const [previewContent, setPreviewContent] = useState(null)
    const [applyingVersionIndex, setApplyingVersionIndex] = useState(null)
    const [comments, setComments] = useState([])
    const [showPopup, setShowPopup] = useState(true)
    const [isContentDownloadOpen, setIsContentDownloadOpen] = useState(false)
    const [popupSections, setPopupSections] = useState({
        info: true,
        file: true,
        criteriaEval: false,
        content: true,
        evidences: false,
        comments: false,
        versions: false,
    })

    const [criteriaDetail, setCriteriaDetail] = useState(null)
    const [criteriaDetailLoading, setCriteriaDetailLoading] = useState(false)

    const [showCriteriaAiModal, setShowCriteriaAiModal] = useState(false)
    const [criteriaAiLoading, setCriteriaAiLoading] = useState(false)
    const [criteriaAiResult, setCriteriaAiResult] = useState(null)

    const [showWorkflowModal, setShowWorkflowModal] = useState(false)
    const [showEditRequestsModal, setShowEditRequestsModal] = useState(false)
    const [workflowTaskDetail, setWorkflowTaskDetail] = useState(null)
    const [workflowTaskLoading, setWorkflowTaskLoading] = useState(false)
    const [workflowTaskDenied, setWorkflowTaskDenied] = useState(false)

    const [confirmState, setConfirmState] = useState({
        open: false,
        action: null,
        title: 'Xác nhận',
        message: 'Bạn có chắc chắn?',
        confirmText: 'Xác nhận',
        danger: false,
    })
    const [confirmLoading, setConfirmLoading] = useState(false)

    const userRoles = Array.isArray(user?.roles) ? user.roles : [];
    const isManagerOrAdmin = userRoles.includes('manager') || userRoles.includes('admin');

    useEffect(() => {
        if (!router.isReady) return
        if (embedded) return
        if (didRedirectRef.current) return

        const returnTo = router?.query?.returnTo
        const reportId = Array.isArray(id) ? id[0] : id

        if (typeof returnTo === 'string' && returnTo.trim() && reportId) {
            didRedirectRef.current = true
            const sep = returnTo.includes('?') ? '&' : '?'
            router.replace(`${returnTo}${sep}viewReportId=${encodeURIComponent(String(reportId))}`)
        }
    }, [router.isReady, router?.query?.returnTo, embedded, id])

    useEffect(() => {
        if (!showWorkflowModal) return

        const taskFromReport = report?.taskId && typeof report.taskId === 'object' ? report.taskId : null
        const taskId = taskFromReport?._id || (typeof report?.taskId === 'string' ? report.taskId : null)

        if (taskFromReport) {
            setWorkflowTaskDetail(taskFromReport)
        } else {
            setWorkflowTaskDetail(null)
        }

        if (!taskId || typeof taskId !== 'string') {
            setWorkflowTaskLoading(false)
            setWorkflowTaskDenied(false)
            return
        }

        // Nếu task đã có createdBy populated (có fullName/name/email) thì không cần gọi thêm
        const createdBy = taskFromReport?.createdBy
        const hasCreatorName = typeof createdBy === 'object' && !!(createdBy?.fullName || createdBy?.name || createdBy?.email)
        if (hasCreatorName) {
            setWorkflowTaskDenied(false)
            setWorkflowTaskLoading(false)
            return
        }

        // Tránh gọi lại nếu đã biết bị chặn hoặc đang loading
        if (workflowTaskDenied || workflowTaskLoading) return

        let alive = true
        setWorkflowTaskLoading(true)
        apiMethods.tasks
            .getById(taskId)
            .then((res) => {
                const raw = res?.data
                const t = raw?.data?.task || raw?.data || raw?.task || raw
                if (!alive) return
                setWorkflowTaskDetail(t || taskFromReport || null)
                setWorkflowTaskDenied(false)
            })
            .catch((error) => {
                if (!alive) return
                const status = error?.response?.status
                setWorkflowTaskDenied(status === 403)
            })
            .finally(() => {
                if (!alive) return
                setWorkflowTaskLoading(false)
            })

        return () => { alive = false }
    }, [report, showWorkflowModal, workflowTaskDenied, workflowTaskLoading])

    const workflowSteps = useMemo(() => {
        const steps = []

        const getName = (u) => {
            if (!u) return '---'
            if (typeof u === 'string') return u
            return u.fullName || u.name || u.email || '---'
        }

        const getNonObjectIdName = (value, fallback = '---') => {
            if (!value) return fallback
            if (typeof value === 'string') {
                const isObjectId = /^[a-fA-F0-9]{24}$/.test(value)
                return isObjectId ? fallback : value
            }
            return value.fullName || value.name || value.email || fallback
        }

        const status = String(report?.status || '').toLowerCase()
        const task = workflowTaskDetail && typeof workflowTaskDetail === 'object'
            ? workflowTaskDetail
            : (report?.taskId && typeof report.taskId === 'object' ? report.taskId : null)

        const taskCode = task?.taskCode || task?.code || task?._id || '---'
        const taskCreatorFromTask = getNonObjectIdName(task?.createdBy, null)
        const taskCreator = taskCreatorFromTask
            || (workflowTaskDenied
                ? 'Ẩn'
                : (workflowTaskLoading ? 'Đang tải…' : 'Ẩn'))
        const taskCreatedAt = task?.createdAt || null

        const writer = getName(report?.createdBy)
        const reportCreatedAt = report?.createdAt || null

        const submittedAt = report?.submittedAt || report?.publicAt || task?.submittedAt || null
        const approvedAt = report?.approvedAt || report?.evaluatedAt || report?.publishedAt || report?.metadata?.approvedAt || null
        const publishedAt = report?.publishedAt || null
        const rejectedAt = report?.rejectedAt || null

        const rejectionCount = Number(report?.rejectionCount || 0)
        const rejectionFeedback = String(report?.rejectionFeedback || task?.rejectionReason || '').trim()

        steps.push({
            key: 'task',
            title: `Task: ${taskCode}`,
            subtitle: `Người giao: ${taskCreator}`,
            at: taskCreatedAt,
            icon: Layers,
            tone: 'indigo',
        })

        steps.push({
            key: 'created',
            title: 'Người viết báo cáo',
            subtitle: writer,
            at: reportCreatedAt,
            icon: User,
            tone: 'blue',
        })

        const editRequestsRaw = Array.isArray(report?.editRequests) ? report.editRequests : []
        const editRequestSteps = []

        const toTime = (d) => {
            const t = d ? new Date(d).getTime() : NaN
            return Number.isFinite(t) ? t : null
        }

        editRequestsRaw.forEach((r, idx) => {
            if (!r) return
            const requester = getNonObjectIdName(r.requesterId, '---')
            const responder = getNonObjectIdName(r.respondedBy, '---')
            const statusText = String(r.status || '').toLowerCase()

            editRequestSteps.push({
                key: `edit-request-${idx}-requested`,
                title: 'Yêu cầu quyền chỉnh sửa',
                subtitle: `Người yêu cầu: ${requester}`,
                at: r.requestedAt || null,
                icon: Users,
                tone: statusText === 'pending' ? 'amber' : 'indigo',
            })

            if (statusText === 'approved') {
                editRequestSteps.push({
                    key: `edit-request-${idx}-approved`,
                    title: 'Duyệt yêu cầu chỉnh sửa',
                    subtitle: `Người duyệt: ${responder}`,
                    at: r.respondedAt || null,
                    icon: CheckCircle,
                    tone: 'green',
                })
            }

            if (statusText === 'rejected') {
                const reason = String(r.rejectReason || '').trim()
                editRequestSteps.push({
                    key: `edit-request-${idx}-rejected`,
                    title: 'Từ chối yêu cầu chỉnh sửa',
                    subtitle: reason ? `${responder}: ${reason}` : `Người từ chối: ${responder}`,
                    at: r.respondedAt || null,
                    icon: XCircle,
                    tone: 'red',
                })
            }

            if (r.consumedAt) {
                editRequestSteps.push({
                    key: `edit-request-${idx}-consumed`,
                    title: 'Đã sử dụng quyền chỉnh sửa',
                    subtitle: `Người yêu cầu: ${requester}`,
                    at: r.consumedAt,
                    icon: CheckSquare,
                    tone: 'amber',
                })
            }
        })

        editRequestSteps.sort((a, b) => {
            const atA = toTime(a.at)
            const atB = toTime(b.at)
            if (atA == null && atB == null) return 0
            if (atA == null) return 1
            if (atB == null) return -1
            return atA - atB
        })

        steps.push(...editRequestSteps)

        const submittedDone = ['submitted', 'public', 'approved', 'in_evaluation', 'published', 'evaluated'].includes(status)
        steps.push({
            key: 'submit',
            title: rejectionCount > 0 ? 'Nộp báo cáo (lần gần nhất)' : 'Nộp báo cáo',
            subtitle: submittedDone ? 'Đã nộp' : 'Chưa nộp',
            at: submittedAt,
            icon: Send,
            tone: submittedDone ? 'cyan' : 'slate',
        })

        if (rejectionCount > 0 || status === 'rejected') {
            steps.push({
                key: 'reject',
                title: `Từ chối${rejectionCount > 0 ? ` (${rejectionCount} lần)` : ''}`,
                subtitle: rejectionFeedback || 'Không có lý do',
                at: rejectedAt,
                icon: XCircle,
                tone: 'red',
            })

            steps.push({
                key: 'back-to-edit',
                title: 'Quay lại chỉnh sửa',
                subtitle: ['draft', 'in_progress', 'rejected'].includes(status) ? 'Đang chỉnh sửa' : 'Đã chỉnh sửa',
                at: null,
                icon: RotateCcw,
                tone: 'amber',
            })

            if (submittedDone && status !== 'rejected') {
                steps.push({
                    key: 'resubmit',
                    title: 'Nộp lại',
                    subtitle: 'Đã nộp lại để chờ duyệt',
                    at: submittedAt,
                    icon: Send,
                    tone: 'cyan',
                })
            }
        }

        if (['approved', 'in_evaluation', 'published', 'evaluated'].includes(status)) {
            steps.push({
                key: 'approve',
                title: status === 'published' ? 'Đã duyệt (và phát hành)' : 'Đã duyệt',
                subtitle: status === 'published' ? 'Báo cáo đã được phát hành' : 'Báo cáo đã được duyệt',
                at: approvedAt,
                icon: CheckCircle,
                tone: 'green',
            })
        }

        if (report?.editedAfterApproval) {
            steps.push({
                key: 'edited-after-approval',
                title: 'Đã sửa sau khi duyệt',
                subtitle: 'Báo cáo đã được chỉnh sửa sau khi đã duyệt',
                at: report?.editedAfterApprovalAt || null,
                icon: CheckSquare,
                tone: 'amber',
            })
        }

        if (status === 'published') {
            steps.push({
                key: 'published',
                title: 'Phát hành',
                subtitle: 'Báo cáo đã được phát hành',
                at: publishedAt,
                icon: Disc,
                tone: 'purple',
            })
        }

        const getPriority = (key) => {
            if (key === 'task') return 0
            if (key === 'created') return 1
            return 2
        }

        const withOrder = steps.map((s, i) => ({ ...s, __order: i, __priority: getPriority(s.key) }))
        withOrder.sort((a, b) => {
            if (a.__priority !== b.__priority) return a.__priority - b.__priority
            const atA = toTime(a.at)
            const atB = toTime(b.at)
            if (atA == null && atB == null) return a.__order - b.__order
            if (atA == null) return 1
            if (atB == null) return -1
            if (atA === atB) return a.__order - b.__order
            return atA - atB
        })
        return withOrder.map(({ __order, __priority, ...rest }) => rest)
    }, [report])

    const getWorkflowToneClass = (tone) => {
        if (tone === 'red') return 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20'
        if (tone === 'green') return 'bg-green-50 text-green-600 border-green-200 dark:bg-green-500/10 dark:text-green-300 dark:border-green-500/20'
        if (tone === 'cyan') return 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/10 dark:text-cyan-300 dark:border-cyan-500/20'
        if (tone === 'amber') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20'
        if (tone === 'purple') return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20'
        if (tone === 'indigo') return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/20'
        if (tone === 'blue') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20'
        return 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10'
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

    const stripCriteriaEvalHintsFromContent = (html) => {
        if (typeof document === 'undefined') return String(html || '')
        const wrapper = document.createElement('div')
        wrapper.innerHTML = String(html || '')
        wrapper.querySelectorAll('[data-criteria-hint="true"]').forEach((el) => el.remove())
        return wrapper.innerHTML
    }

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

    const handleOpenCriteriaAiEvaluate = () => {
        setCriteriaAiResult(null)
        setShowCriteriaAiModal(true)
    }

    const handleRunCriteriaAiEvaluate = async () => {
        const criteriaRef = report?.criteriaId
        const criteriaId = typeof criteriaRef === 'object' ? criteriaRef?._id : criteriaRef
        if (!criteriaId) {
            toast.error('Báo cáo chưa có Tiêu chí để AI kiểm tra')
            return
        }

        try {
            setCriteriaAiLoading(true)
            setCriteriaAiResult(null)
            const rawContent = previewContent || report?.content || ''
            const requirementAnswers = extractRequirementAnswersFromHtml(rawContent)
            const cleaned = stripCriteriaEvalHintsFromContent(rawContent)
            const reportContentText = getPlainTextFromHtml(cleaned)

            const programRef = report?.programId || report?.program
            const programId = typeof programRef === 'object' ? programRef?._id : programRef
            const standardRef = report?.standardId
            const standardId = typeof standardRef === 'object' ? standardRef?._id : standardRef

            const res = await apiMethods.criteriaAi.evaluate({
                criteriaId,
                reportContentText,
                requirementAnswers,
                programId,
                standardId,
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

    const breadcrumbItems = [
        { name: 'Quản lý báo cáo', href: '/reports/reports', icon: FileText },
        { name: report?.code || 'Chi tiết' }
    ]

    const getPermissions = useCallback((currentReport, currentUser) => {
        if (!currentReport || !currentUser) return {};
        const userIdStr = String(currentUser._id)
        const reportCreatorId = typeof currentReport.createdBy === 'object'
            ? (currentReport.createdBy?._id || currentReport.createdBy?.id)
            : currentReport.createdBy
        const isCreator = String(reportCreatorId) === userIdStr;

        const isAssignedReporter = currentReport.assignedReporters?.some(r => {
            const rid = typeof r === 'object' ? (r?._id || r?.id) : r
            return String(rid) === userIdStr
        });
        const roles = Array.isArray(currentUser.roles) ? currentUser.roles : [];
        const isManager = roles.includes('manager');
        const isAdmin = roles.includes('admin');
        const isPublicStatus = ['public', 'published', 'approved', 'in_evaluation', 'submitted'].includes(currentReport.status);
        const lockedStatuses = ['approved', 'published', 'in_evaluation', 'evaluated', 'submitted', 'public']
        const isLockedStatus = lockedStatuses.includes(currentReport.status)
        const getRequesterId = (req) => {
            if (!req) return null
            const raw = req.requesterId
            return typeof raw === 'object' ? (raw?._id || raw?.id) : raw
        }
        const hasApprovedRequest = currentReport.editRequests?.some(req => String(getRequesterId(req)) === userIdStr && req.status === 'approved' && !req.consumedAt);
        const hasPendingRequest = currentReport.editRequests?.some(req => String(getRequesterId(req)) === userIdStr && req.status === 'pending');
        const hasBaseEditPermission = isCreator || isManager || isAdmin || isAssignedReporter || hasApprovedRequest;
        const canEditStatus = ['draft'].includes(currentReport.status) || (isLockedStatus && hasApprovedRequest);
        const canDeleteStatus = ['draft', 'rejected'].includes(currentReport.status);
        const canShowEditButton = hasBaseEditPermission && canEditStatus;
        const isPrimaryEditor = isCreator || isManager || isAdmin;
        const isReporterOnly = !isPrimaryEditor && (isAssignedReporter || hasApprovedRequest);
        const editButtonLabel = isReporterOnly ? 'Tiếp tục sửa' : 'Chỉnh sửa';
        const canDelete = canDeleteStatus && (isCreator || isAdmin);
        const isTaskCreator = currentReport.taskId && String(currentReport.taskId.createdBy?._id || currentReport.taskId.createdBy) === String(currentUser._id);
        const canApproveOrRejectReport = (isManager || isAdmin || isTaskCreator) && ['submitted', 'public'].includes(currentReport.status);
        const isReporterWithoutBaseAccess = !(isCreator || isManager || isAdmin || isAssignedReporter || hasApprovedRequest);
        const canRequestEditPermission = (
            (isReporterWithoutBaseAccess && !isPublicStatus && !hasPendingRequest)
            || (isCreator && ['approved', 'published'].includes(currentReport.status) && !hasPendingRequest && !hasApprovedRequest)
        );
        const canView = hasBaseEditPermission || isPublicStatus;

        const windowMs = 8 * 60 * 60 * 1000;
        const retractBaseRaw = currentReport.status === 'public'
            ? currentReport.publicAt
            : (currentReport.submittedAt || currentReport.taskId?.submittedAt);
        const retractBaseDate = retractBaseRaw ? new Date(retractBaseRaw) : null;
        const withinRetractWindow = !retractBaseDate || Number.isNaN(retractBaseDate.getTime())
            ? true
            : (Date.now() - retractBaseDate.getTime() <= windowMs);

        // Rule mới: Chỉ cho sửa khi status là nháp (draft)
        // Trừ trường hợp user có role manager thì vẫn được phép.
        const isDraft = currentReport.status === 'draft'
        const isManagerOnly = Array.isArray(currentUser?.roles) ? currentUser.roles.includes('manager') : false
        const canEditByStatusOrManager = isDraft || isManagerOnly

        return {
            canView, 
            canEdit: canShowEditButton && canEditByStatusOrManager, 
            canShowEditButton: canShowEditButton && canEditByStatusOrManager,
            editButtonLabel, 
            canDelete,
            canMakePublic: ['draft', 'rejected'].includes(currentReport.status) && hasBaseEditPermission,
            canRetractPublic: ['public', 'submitted'].includes(currentReport.status) && isCreator && withinRetractWindow,
            canApproveOrRejectReport,
            canPublish: (isManager || isAdmin) && ['approved', 'in_evaluation'].includes(currentReport.status),
            canUnpublish: (isManager || isAdmin) && currentReport.status === 'published',
            canRequestEditPermission, hasPendingRequest, isCreator,
            isOverallTdg: currentReport.type === 'overall_tdg',
            canViewEvaluations: false,
            hasBaseEditPermission,
            canAcceptRejection: currentReport.status === 'rejected' && hasBaseEditPermission
        };
    }, [isManagerOrAdmin]);

    const permissions = getPermissions(report, user);

    const fetchReportDetail = useCallback(async () => {
        if (!id || !user) return;
        try {
            setLoading(true);
            setLoadError(null);
            const response = await apiMethods.reports.getById(id);
            const reportData = response.data?.data || response.data;
            setReport(reportData);
            setComments(Array.isArray(reportData?.reviewerComments) ? reportData.reviewerComments : []);
            if (getPermissions(reportData, user).canView) {
                fetchEvidences();
            }
        } catch (error) {
            console.error('Fetch error:', error);
            const status = error?.response?.status;
            const serverMsg = error?.response?.data?.message;
            const message = serverMsg || (status === 404
                ? 'Không tìm thấy báo cáo'
                : status === 403
                    ? 'Bạn không có quyền xem báo cáo này'
                    : 'Không thể tải báo cáo');
            setLoadError({ status, message });
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [id, user, getPermissions]);

    const fetchProgramName = useCallback(async (currentReport) => {
        if (!currentReport) return;
        try {
            const programRef = currentReport.programId || currentReport.program || null;

            if (programRef && typeof programRef === 'object' && programRef.name) {
                setProgramName(programRef.name);
            } else {
                const programId = typeof programRef === 'object' ? programRef._id : programRef;

                if (programId) {
                    const programRes = await apiMethods.programs.getById(programId);
                    const program = programRes.data?.data || programRes.data;
                    setProgramName(program?.name || null);
                } else {
                    setProgramName(null);
                }
            }
        } catch (error) {
            console.error('Fetch program error:', error);
        }
    }, []);

    const fetchEvidences = async () => {
        try {
            const response = await apiMethods.reports.getEvidences(id);
            setEvidences(response.data?.data || []);
        } catch (error) { console.error('Fetch evidences error:', error); }
    };

    const fetchVersions = useCallback(async () => {
        if (!id) return;
        try {
            setVersionsLoading(true);
            const response = await apiMethods.reports.getVersions(id);
            const data = response.data?.data || response.data || [];
            setVersions(Array.isArray(data) ? data : []);
        } catch (error) { console.error('Versions error:', error); } finally { setVersionsLoading(false); }
    }, [id]);

    useEffect(() => {
        if (!isLoading && !user) { router.replace('/login'); return; }
        fetchReportDetail();
    }, [fetchReportDetail, user, isLoading, router]);

    useEffect(() => {
        if (!report) return;
        fetchProgramName(report);
    }, [report, fetchProgramName]);

    useEffect(() => {
        const fetchCriteriaDetail = async () => {
            if (!report || report.type !== 'criteria') {
                setCriteriaDetail(null)
                setCriteriaDetailLoading(false)
                return
            }

            const criteriaRef = report.criteriaId
            const criteriaId = typeof criteriaRef === 'object' ? criteriaRef?._id : criteriaRef

            if (!criteriaId) {
                setCriteriaDetail(null)
                setCriteriaDetailLoading(false)
                return
            }

            try {
                setCriteriaDetailLoading(true)
                const res = await apiMethods.criteria.getById(criteriaId)
                const data = res.data?.data || res.data
                setCriteriaDetail(data || null)
            } catch (error) {
                console.error('Fetch criteria detail error:', error)
                setCriteriaDetail(null)
            } finally {
                setCriteriaDetailLoading(false)
            }
        }

        fetchCriteriaDetail()
    }, [report?.type, report?.criteriaId])

useEffect(() => {
    if (id && permissions.isCreator) fetchVersions();
}, [id, permissions.isCreator]);

useEffect(() => {
    const close = () => setIsContentDownloadOpen(false)
    if (isContentDownloadOpen) window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
}, [isContentDownloadOpen])

const getDefaultReturnTo = () => {
    const type = report?.type
    const programRef = report?.programId || report?.program
    const programId = typeof programRef === 'object' ? programRef?._id : programRef
    if (type && programId) {
        return `/reports/reports?programId=${encodeURIComponent(programId)}&type=${encodeURIComponent(type)}`
    }
    return '/reports/reports'
}

const handleClosePopup = () => {
    setShowPopup(false)

    if (embedded && typeof window !== 'undefined') {
        try {
            window.parent?.postMessage({ type: 'closeReportDetailModal' }, '*')
        } catch {
        }
        return
    }

    const returnTo = router?.query?.returnTo
    if (typeof returnTo === 'string' && returnTo.trim()) {
        router.push(returnTo)
    } else {
        router.push(getDefaultReturnTo())
    }
}

const togglePopupSection = (key) => {
    setPopupSections(prev => ({ ...prev, [key]: !prev[key] }))
}

    const executeAction = async (action) => {
        try {
            setActionLoading(prev => ({ ...prev, [action]: true }))
            if (action === 'makePublic') {
                const taskId = typeof report?.taskId === 'object' ? (report?.taskId?._id || report?.taskId?.id) : report?.taskId
                if (!taskId) {
                    toast.error('Báo cáo chưa gắn với nhiệm vụ nên không thể nộp.')
                    return
                }
                await apiMethods.reports.submitReportToTask(id, { taskId })
                toast.success('Nộp báo cáo thành công')
            } else if (action === 'retractPublic') {
                await apiMethods.reports.retractPublic(id)
                toast.success('Thu hồi công khai báo cáo thành công')
            } else if (action === 'delete') {
                await apiMethods.reports.delete(id)
                toast.success('Xóa báo cáo thành công')
                const returnTo = router?.query?.returnTo
                if (typeof returnTo === 'string' && returnTo.trim()) {
                    router.push(returnTo)
                } else {
                    router.push(getDefaultReturnTo())
                }
                return
            } else if (action === 'publish') {
                await apiMethods.reports.publish(id)
                toast.success('Phát hành báo cáo thành công')
            } else if (action === 'unpublish') {
                await apiMethods.reports.unpublish(id)
                toast.success('Thu hồi Phát hành báo cáo thành công')
            } else if (action === 'acceptRejection') {
                await apiMethods.reports.acceptRejection(id)
                toast.success('Tiếp nhận báo cáo thành công')
            } else if (action === 'requestEdit') {
                await apiMethods.reports.requestEditPermission(id)
                toast.success('Đã gửi yêu cầu chỉnh sửa. Vui lòng chờ người tạo báo cáo xác nhận.')
            } else {
                toast.error(`Hành động ${action} chưa được hỗ trợ.`)
                return
            }
            await fetchReportDetail()
        } catch (error) {
            console.error('Action error:', error)
            toast.error(error?.response?.data?.message || `Lỗi khi thực hiện ${action}`)
        } finally {
            setActionLoading(prev => ({ ...prev, [action]: false }))
        }
    }

    const getConfirmConfig = (action) => {
        if (action === 'makePublic') {
            return {
                title: 'Nộp báo cáo',
                message: 'Bạn có chắc chắn muốn nộp báo cáo này?',
                confirmText: 'Nộp báo cáo',
                danger: false,
            }
        }
        if (action === 'retractPublic') {
            return {
                title: 'Thu hồi báo cáo',
                message: 'Thu hồi về nháp?',
                confirmText: 'Thu hồi',
                danger: false,
            }
        }
        if (action === 'delete') {
            return {
                title: 'Xóa báo cáo',
                message: 'Xóa báo cáo? Thao tác không thể hoàn tác.',
                confirmText: 'Xóa',
                danger: true,
            }
        }
        if (action === 'publish') {
            return {
                title: 'Phát hành báo cáo',
                message: 'Bạn có chắc chắn muốn phát hành báo cáo này?',
                confirmText: 'Phát hành',
                danger: false,
            }
        }
        if (action === 'unpublish') {
            return {
                title: 'Thu hồi phát hành',
                message: 'Bạn có chắc chắn muốn thu hồi phát hành báo cáo này?',
                confirmText: 'Thu hồi',
                danger: false,
            }
        }
        if (action === 'acceptRejection') {
            return {
                title: 'Tiếp nhận báo cáo',
                message: 'Tiếp nhận báo cáo bị từ chối và chuyển về nháp để chỉnh sửa?',
                confirmText: 'Tiếp nhận',
                danger: false,
            }
        }
        if (action === 'requestEdit') {
            return {
                title: 'Yêu cầu chỉnh sửa',
                message: 'Gửi yêu cầu xin quyền chỉnh sửa báo cáo này?',
                confirmText: 'Gửi yêu cầu',
                danger: false,
            }
        }
        return null
    }

    const handleAction = async (action) => {
        if (action === 'edit') {
            router.push(`/reports/${id}/edit`)
            return
        }

        const cfg = getConfirmConfig(action)
        if (cfg) {
            setConfirmState({ open: true, action, ...cfg })
            return
        }

        await executeAction(action)
    }

    useEffect(() => {
        if (!confirmState.open) return
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setConfirmState(prev => ({ ...prev, open: false, action: null }))
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [confirmState.open])

    const handleDownloadReport = async (format = 'html') => {
        try {
            setActionLoading(prev => ({ ...prev, download: true }))
            const response = await apiMethods.reports.download(id, format)
            const url = window.URL.createObjectURL(new Blob([response.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `${report.code}-report.${format}`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
            toast.success('Tải xuống thành công')
        } catch (error) { toast.error('Lỗi tải xuống') }
        finally { setActionLoading(prev => ({ ...prev, download: false })) }
    }

    const handleDownloadContentOnly = () => {
        try {
            if (typeof window === 'undefined') return
            const raw = previewContent || report?.content || ''
            const contentHtml = getDisplayReportContentHtml(raw)
            const title = String(report?.title || report?.code || 'report')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;')

            const doc = `<!doctype html><html><head><meta charset="utf-8" /><title>${title}</title><style>body { font-family: 'Times New Roman', Times, serif; font-size: 14pt; line-height: 1.5; color: #000; padding: 40px; max-width: 900px; margin: 0 auto; text-align: justify; } p { margin-bottom: 1em; text-align: justify; } a.evidence-link, span.evidence-link { color: inherit; font-weight: normal; text-decoration: none; cursor: pointer; } table { border-collapse: collapse; width: 100%; margin-bottom: 1em; } th, td { border: 1px solid #d1d5db; padding: 8px 12px; }</style></head><body>${contentHtml || ''}</body></html>`
            const blob = new Blob([doc], { type: 'text/html;charset=utf-8' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `${report?.code || report?._id || 'report'}-content.html`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
            toast.success('Tải nội dung thành công')
        } catch (e) {
            console.error('Download content only error:', e)
            toast.error('Lỗi tải nội dung')
        }
    }

    const handleDownloadContentOnlyDocx = async () => {
        try {
            if (typeof window === 'undefined') return
            setActionLoading(prev => ({ ...prev, downloadContent: true }))
            const response = await apiMethods.reports.download(id, 'docx')
            const url = window.URL.createObjectURL(new Blob([response.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `${report?.code || report?._id || 'report'}-content.docx`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
            toast.success('Tải nội dung DOCX thành công')
        } catch (e) {
            console.error('Download content DOCX error:', e)
            toast.error('Lỗi tải nội dung DOCX')
        } finally {
            setActionLoading(prev => ({ ...prev, downloadContent: false }))
        }
    }

    const handleDownloadAttachedFile = async () => {
        if (!report?.attachedFile) return
        try {
            await reportService.downloadFile(id, report.attachedFile.originalName)
        } catch (error) {
            console.error('Download attached file error:', error)
            toast.error(error.response?.data?.message || 'Lỗi tải file đính kèm')
        }
    }

    const handlePreviewVersion = (version, index) => {
        setPreviewContent(version.content);
        setPreviewVersionIndex(index);
    }

    const handleApplyVersion = async (index) => {
        const version = versions[index - 1]
        if (!version || !version.content) {
            toast.error('Phiên bản không có nội dung để áp dụng')
            return
        }
        try {
            setApplyingVersionIndex(index)
            await apiMethods.reports.update(id, { content: version.content })
            toast.success(`Đã áp dụng phiên bản v${index} làm bản chính`)
            setPreviewContent(null)
            setPreviewVersionIndex(null)
            await fetchReportDetail()
        } catch (error) {
            console.error('Apply version error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi áp dụng phiên bản')
        } finally {
            setApplyingVersionIndex(null)
        }
    }

    const getStatusLabel = (status) => {
        const labels = {
            draft: 'Bản nháp',
            in_progress: 'Đang thực hiện',
            submitted: 'Chờ duyệt',
            public: 'Công khai',
            approved: 'Đã duyệt',
            rejected: 'Bị từ chối',
            in_evaluation: 'Đang đánh giá',
            published: 'Đã phát hành',
        };
        return labels[status] || status;
    };

    const getStatusColorClass = (status) => {
        const colors = {
            draft: '',
            submitted: '',
            public: '',
            approved: '',
            rejected: '',
        }
        return colors[status]
    }

    if (isLoading || loading) {
        return (
            <Layout title="Đang tải...">
                <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-blue-600 animate-spin" /></div>
            </Layout>
        )
    }

    if (loadError) {
        return (
            <Layout title="Không thể tải báo cáo" breadcrumbItems={[{ name: 'Quản lý báo cáo', href: '/reports/reports', icon: FileText }, { name: 'Chi tiết' }]}>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                    <div className="text-lg font-bold text-gray-900 mb-2">Không thể tải báo cáo</div>
                    <div className="text-sm text-gray-700 mb-6">{loadError.message}</div>
                    <div className="flex gap-3 flex-wrap">
                        <button
                            type="button"
                            onClick={handleClosePopup}
                            className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                        >
                            Về danh sách báo cáo
                        </button>
                        <button
                            type="button"
                            onClick={() => fetchReportDetail()}
                            className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50"
                        >
                            Thử lại
                        </button>
                    </div>
                </div>
            </Layout>
        )
    }

    if (!report || !user) {
        return (
            <Layout title="Không tìm thấy báo cáo" breadcrumbItems={[{ name: 'Quản lý báo cáo', href: '/reports/reports', icon: FileText }, { name: 'Chi tiết' }]}>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                    <div className="text-lg font-bold text-gray-900 mb-2">Không tìm thấy báo cáo</div>
                    <div className="text-sm text-gray-700 mb-6">Báo cáo không tồn tại hoặc đã bị xóa.</div>
                    <button
                        type="button"
                        onClick={handleClosePopup}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                    >
                        Về danh sách báo cáo
                    </button>
                </div>
            </Layout>
        )
    }

    if (embedded) {
        return (
            <ReportDetailPopup
                reportId={String(id || '')}
                onClose={handleClosePopup}
                show
                embedded
            />
        )
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="flex items-start justify-center p-6">
                <ReportDetailPopup
                    reportId={String(id || '')}
                    onClose={handleClosePopup}
                    show
                />
            </div>
        </Layout>
    )
}
