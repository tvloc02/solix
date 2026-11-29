import { useState } from 'react'
import { Clock, Users, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'

export default function EditRequestsPopup({ 
    isOpen, 
    onClose, 
    report, 
    user, 
    onActionComplete 
}) {
    const [loading, setLoading] = useState(false)

    const handleEditRequestAction = async (requesterId, action) => {
        try {
            setLoading(true)
            
            const response = await apiMethods.reports[action === 'approve' ? 'approveEditRequest' : 'rejectEditRequest'](
                report._id, 
                { requesterId }
            )

            if (response.data?.success) {
                toast.success(`Đã ${action === 'approve' ? 'duyệt' : 'từ chối'} yêu cầu chỉnh sửa`)
                onActionComplete && onActionComplete()
            } else {
                toast.error(response.data?.message || 'Không thể xử lý yêu cầu')
            }
        } catch (error) {
            console.error('Edit request action error:', error)
            toast.error(error?.response?.data?.message || `Lỗi khi ${action === 'approve' ? 'duyệt' : 'từ chối'} yêu cầu`)
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    // Kiểm tra quyền xem popup
    const canViewEditRequests = report && user && (
        String(report.createdBy?._id) === String(user._id) || 
        user.roles?.includes('admin') || 
        user.roles?.includes('manager')
    )

    const pendingRequests = report?.editRequests?.filter(req => req.status === 'pending') || []

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-[10020] p-4">
            <button
                type="button"
                aria-label="Đóng"
                onClick={onClose}
                className="absolute inset-0"
            />
            <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-[0_24px_90px_rgba(0,0,0,0.35)] w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-2 border-gray-300 dark:border-white/15 ring-1 ring-black/5 dark:ring-white/10">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between bg-gradient-to-r from-amber-50 to-white dark:from-white/5 dark:to-slate-900">
                    <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-amber-600" />
                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">Xử lý yêu cầu chỉnh sửa</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-white/10 text-gray-600 dark:text-slate-300"
                        title="Đóng"
                    >
                        <XCircle className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1">
                    {!canViewEditRequests ? (
                        <div className="text-center py-8">
                            <Clock size={48} className="mx-auto text-gray-300 mb-3" />
                            <p className="text-gray-500">Bạn không có quyền xem yêu cầu chỉnh sửa</p>
                        </div>
                    ) : pendingRequests.length > 0 ? (
                        <div className="space-y-3">
                            <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
                                Có {pendingRequests.length} yêu cầu đang chờ duyệt:
                            </p>
                            {pendingRequests.map(req => (
                                <div key={req._id} className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <Users size={18} className="text-amber-600" />
                                            <div>
                                                <div className="font-semibold text-gray-900 dark:text-slate-100">
                                                    {req.requesterId?.fullName || req.requesterId?.email || 'Người dùng ẩn danh'}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    Yêu cầu lúc: {new Date(req.requestedAt).toLocaleString('vi-VN')}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEditRequestAction(req.requesterId._id || req.requesterId, 'approve')}
                                            disabled={loading}
                                            className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 font-medium flex items-center gap-2 disabled:opacity-50"
                                        >
                                            <CheckCircle size={16} /> Duyệt yêu cầu
                                        </button>
                                        <button
                                            onClick={() => handleEditRequestAction(req.requesterId._id || req.requesterId, 'reject')}
                                            disabled={loading}
                                            className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 font-medium flex items-center gap-2 disabled:opacity-50"
                                        >
                                            <XCircle size={16} /> Từ chối
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <Clock size={48} className="mx-auto text-gray-300 mb-3" />
                            <p className="text-gray-500">Không có yêu cầu nào đang chờ duyệt</p>
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-white/10 text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-white/5 font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                        <XCircle size={16} /> Đóng
                    </button>
                </div>
            </div>
        </div>
    )
}
