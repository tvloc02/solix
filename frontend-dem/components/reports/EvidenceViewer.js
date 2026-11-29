import { useState, useEffect } from 'react'
import { X, FileText, Calendar, Download, ExternalLink, File, Image as ImageIcon, Upload, BookOpen, Target, CheckSquare } from 'lucide-react'
import evidenceService from '../../services/evidenceService'
import { apiMethods } from '../../services/api'
import toast from 'react-hot-toast'

export default function EvidenceViewer({ evidenceId, onClose, onInsert }) {
    const [evidence, setEvidence] = useState(null)
    const [loading, setLoading] = useState(false)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [uploading, setUploading] = useState(false)

    useEffect(() => {
        if (evidenceId) {
            fetchEvidence()
        }
    }, [evidenceId])

    const handleFileChange = (e) => {
        setSelectedFiles(Array.from(e.target.files || []))
    }

    const handleUploadFiles = async () => {
        if (!evidence?._id || selectedFiles.length === 0) return

        try {
            setUploading(true)
            await apiMethods.files.uploadMultiple(selectedFiles, evidence._id)
            toast.success('Tải file minh chứng lên thành công!')
            setSelectedFiles([])
            await fetchEvidence()
        } catch (error) {
            console.error('Upload evidence files error:', error)
            toast.error(error.response?.data?.message || 'Lỗi khi tải file minh chứng')
        } finally {
            setUploading(false)
        }
    }

    const fetchEvidence = async () => {
        try {
            setLoading(true)
            if (!evidenceId) {
                toast.error('Thiếu ID minh chứng')
                return
            }

            const detailResponse = await evidenceService.getEvidenceById(evidenceId)
            setEvidence(detailResponse.data)

        } catch (error) {
            console.error('Fetch evidence error:', error)
            toast.error('Lỗi khi tải thông tin minh chứng')
        } finally {
            setLoading(false)
        }
    }

    const formatDate = (date) => {
        if (!date) return 'N/A'
        return new Date(date).toLocaleDateString('vi-VN')
    }

    const getFileIcon = (fileName) => {
        const ext = fileName?.split('.').pop()?.toLowerCase()
        if (['pdf', 'doc', 'docx', 'txt'].includes(ext)) return <FileText className="h-5 w-5 text-blue-600" />
        if (['xls', 'xlsx', 'csv'].includes(ext)) return <FileText className="h-5 w-5 text-emerald-600" />
        if (['ppt', 'pptx'].includes(ext)) return <FileText className="h-5 w-5 text-orange-500" />
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return <ImageIcon className="h-5 w-5 text-purple-500" />
        return <File className="h-5 w-5 text-gray-500" />
    }

    const handleDownloadFile = async (fileId, fileName) => {
        try {
            toast.success('Bắt đầu tải xuống...')
            // Implement download logic
        } catch (error) {
            toast.error('Lỗi khi tải file')
        }
    }

    // Chiều cao panel trừ phần header chính của app (~64px)
    const panelBaseClass = "fixed right-0 top-16 h-[calc(100vh-4rem)] w-96 bg-white dark:bg-slate-800 shadow-2xl border-l border-gray-200 dark:border-slate-700 z-40 overflow-y-auto";

    if (loading) {
        return (
            <div className={panelBaseClass}>
                <div className="flex items-center justify-center h-full">
                    <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        )
    }

    if (!evidence) {
        return null
    }

    return (
        <div className={panelBaseClass}>
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 p-4 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-slate-200 flex items-center">
                    <FileText className="h-5 w-5 mr-2 text-blue-600" />
                    Chi tiết minh chứng
                </h3>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
                {/* Evidence Code */}
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-blue-900 dark:text-blue-300">MÃ MINH CHỨNG</span>
                        {onInsert && (
                            <button
                                onClick={() => onInsert({ id: evidence._id, code: evidence.code })}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
                            >
                                Chèn vào báo cáo
                            </button>
                        )}
                    </div>
                    <p className="font-mono text-lg font-bold text-blue-700 dark:text-blue-400">
                        {evidence.code}
                    </p>
                </div>

                {/* Evidence Name */}
                <div>
                    <label className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1 block">
                        Tên minh chứng
                    </label>
                    <p className="text-sm text-gray-900 dark:text-slate-100 font-medium">{evidence.name}</p>
                </div>

                {/* Description */}
                {evidence.description && (
                    <div>
                        <label className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1 block">
                            Mô tả
                        </label>
                        <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                            {evidence.description}
                        </p>
                    </div>
                )}

                {/* Metadata */}
                <div className="border-t border-gray-200 dark:border-slate-700 pt-4 space-y-3">
                    {evidence.programId && (
                        <div className="flex items-start">
                            <BookOpen className="h-4 w-4 text-gray-400 dark:text-slate-500 mr-2 mt-0.5" />
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Chuyên đề đánh giá</p>
                                <p className="text-sm text-gray-900 dark:text-slate-200">
                                    {evidence.programId.name}
                                </p>
                            </div>
                        </div>
                    )}

                    {evidence.standardId && (
                        <div className="flex items-start">
                            <Target className="h-4 w-4 text-gray-400 dark:text-slate-500 mr-2 mt-0.5" />
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Tiêu chuẩn</p>
                                <p className="text-sm text-gray-900 dark:text-slate-200">
                                    {evidence.standardId.name}
                                </p>
                            </div>
                        </div>
                    )}

                    {evidence.criteriaId && (
                        <div className="flex items-start">
                            <CheckSquare className="h-4 w-4 text-gray-400 dark:text-slate-500 mr-2 mt-0.5" />
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Tiêu chí</p>
                                <p className="text-sm text-gray-900 dark:text-slate-200">
                                    {evidence.criteriaId.name}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Document Info */}
                {(evidence.documentNumber || evidence.documentType || evidence.issueDate) && (
                    <div className="border-t border-gray-200 dark:border-slate-700 pt-4 space-y-3">
                        <label className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase block">
                            Thông tin văn bản
                        </label>

                        {evidence.documentNumber && (
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Số hiệu</p>
                                <p className="text-sm text-gray-900 dark:text-slate-200 font-medium">
                                    {evidence.documentNumber}
                                </p>
                            </div>
                        )}

                        {evidence.documentType && (
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Loại văn bản</p>
                                <p className="text-sm text-gray-900 dark:text-slate-200">{evidence.documentType}</p>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            {evidence.issueDate && (
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-slate-400">Ngày ban hành</p>
                                    <p className="text-sm text-gray-900 dark:text-slate-200">
                                        {formatDate(evidence.issueDate)}
                                    </p>
                                </div>
                            )}

                            {evidence.effectiveDate && (
                                <div>
                                    <p className="text-xs text-gray-500 dark:text-slate-400">Ngày hiệu lực</p>
                                    <p className="text-sm text-gray-900 dark:text-slate-200">
                                        {formatDate(evidence.effectiveDate)}
                                    </p>
                                </div>
                            )}
                        </div>

                        {evidence.issuingAgency && (
                            <div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">Cơ quan ban hành</p>
                                <p className="text-sm text-gray-900 dark:text-slate-200">{evidence.issuingAgency}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Files + Upload */}
                <div className="border-t border-gray-200 dark:border-slate-700 pt-4 space-y-3">
                    <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase block">
                            Files đính kèm {evidence.files && `(${evidence.files.length})`}
                        </label>
                    </div>

                    {evidence.files && evidence.files.length > 0 ? (
                        <div className="space-y-2">
                            {evidence.files.map((file) => (
                                <div
                                    key={file._id}
                                    className="flex items-center justify-between p-2 bg-gray-50 dark:bg-slate-700/50 rounded border border-gray-200 dark:border-slate-600 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    <div className="flex items-center min-w-0 flex-1">
                                        <span className="mr-2 flex-shrink-0">
                                            {getFileIcon(file.originalName)}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm text-gray-900 dark:text-slate-200 font-medium truncate" title={file.originalName}>
                                                {file.originalName}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-slate-400">
                                                {(file.size / 1024 / 1024).toFixed(2)} MB
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDownloadFile(file._id, file.originalName)}
                                        className="ml-2 p-1.5 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-md"
                                        title="Tải xuống"
                                    >
                                        <Download className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-gray-500 dark:text-slate-400 italic">Chưa có file đính kèm.</p>
                    )}

                    {/* Upload new files */}
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg border border-dashed border-gray-300 dark:border-slate-600">
                        <div className="flex items-start gap-2">
                            <div className="mt-0.5">
                                <Upload className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="flex-1 space-y-2">
                                <p className="text-xs font-medium text-gray-700 dark:text-slate-200">Tải thêm file minh chứng</p>
                                <input
                                    type="file"
                                    multiple
                                    onChange={handleFileChange}
                                    className="block w-full text-xs text-gray-700 dark:text-slate-300 border border-gray-300 dark:border-slate-600 rounded-md cursor-pointer bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 dark:file:bg-blue-500/10 file:text-blue-700 dark:file:text-blue-300 hover:file:bg-blue-100 dark:hover:file:bg-blue-500/20"
                                />
                                {selectedFiles.length > 0 && (
                                    <p className="text-[11px] text-gray-500 dark:text-slate-400">
                                        Đã chọn {selectedFiles.length} file.
                                    </p>
                                )}
                                <button
                                    type="button"
                                    onClick={handleUploadFiles}
                                    disabled={uploading || selectedFiles.length === 0}
                                    className="inline-flex items-center px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {uploading ? (
                                        <span className="animate-pulse">Đang tải lên...</span>
                                    ) : (
                                        <>
                                            <Upload className="h-3 w-3 mr-1" />
                                            Tải file lên
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tags */}
                {evidence.tags && evidence.tags.length > 0 && (
                    <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
                        <label className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-2 block">
                            Tags
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {evidence.tags.map((tag, index) => (
                                <span
                                    key={index}
                                    className="inline-flex items-center px-2 py-1 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs rounded"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Notes */}
                {evidence.notes && (
                    <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
                        <label className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1 block">
                            Ghi chú
                        </label>
                        <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {evidence.notes}
                        </p>
                    </div>
                )}

                
                {/* View Full Details */}
                <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
                    <a
                        href={evidence?._id
                            ? `/public/evidences/id-${encodeURIComponent(evidence._id)}`
                            : (evidence?.code ? `/public/evidences/${encodeURIComponent(evidence.code)}` : '#')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-colors text-sm font-medium"
                    >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Xem chi tiết đầy đủ
                    </a>
                </div>
            </div>
        </div>
    )
}