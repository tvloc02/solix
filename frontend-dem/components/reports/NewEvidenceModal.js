import { useState, useEffect, useCallback } from 'react'
import { X, Save, RefreshCw, Upload, FileText, Calendar, Hash, File, Plus, Zap, FilePlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import RoundedSelect from '../common/RoundedSelect'


// Component để tạo và upload minh chứng mới
export default function NewEvidenceModal({ initialCriteriaId, standardId, programId, programSubCycleId, academicYearId, programName, programSubCycleName, academicYearName, onClose, onSuccess }) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        code: '',

        documentNumber: '',
        documentType: 'Khác',
        issueDate: '',
        effectiveDate: '',
        issuingAgency: '',
        notes: '',
        tags: [],
    })

    const [selectedFiles, setSelectedFiles] = useState([])
    const [tagInput, setTagInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [autoGenerateCode, setAutoGenerateCode] = useState(true)
    const [prefixLetter, setPrefixLetter] = useState('H')
    const [previewCode, setPreviewCode] = useState('')

    // Danh sách ký tự tiền tố cho mã minh chứng (A-Y)
    const prefixLetters = Array.from({ length: 25 }, (_, i) => String.fromCharCode(65 + i)) // A đến Y


    const [criteriaDetail, setCriteriaDetail] = useState(null)
    const [standardDetail, setStandardDetail] = useState(null)

    // === STATE MỚI ===
    const [criteriaList, setCriteriaList] = useState([])
    const [selectedCriteriaId, setSelectedCriteriaId] = useState(initialCriteriaId || '')
    const [loadingContext, setLoadingContext] = useState(true)
    // ================

    const fetchContextDetails = useCallback(async () => {
        // SỬA: Phải có standardId VÀ programId mới chạy được
        if (!standardId || !programId || !programSubCycleId || !academicYearId) {
            toast.error("Lỗi: Cần có Tiêu chuẩn và Chuyên đề để tạo minh chứng.");
            onClose();
            return;
        }

        setLoadingContext(true);
        try {
            // 1. Luôn tải chi tiết Tiêu chuẩn
            const sRes = await apiMethods.standards.getById(standardId);
            setStandardDetail(sRes.data.data);

            // 2. Tải Tiêu chí
            if (initialCriteriaId) {
                // Trường hợp 1: Đã biết Tiêu chí (từ Báo cáo Tiêu chí)
                const cRes = await apiMethods.criteria.getById(initialCriteriaId);
                setCriteriaDetail(cRes.data.data);
                setCriteriaList([]); // Không cần danh sách
                setSelectedCriteriaId(initialCriteriaId);
            } else {
                // Trường hợp 2: Chưa biết Tiêu chí (từ Báo cáo Tiêu chuẩn / TĐG)
                // Tải TẤT CẢ tiêu chí thuộc Tiêu chuẩn này

                // === SỬA LỖI 400 ===
                // Thêm programId vào API call
                const cListRes = await apiMethods.criteria.getAll({
                    standardId: standardId,
                    programId: programId,
                    programSubCycleId: programSubCycleId,
                    academicYearId: academicYearId,
                });

                let criteriaData = [];
                if (cListRes.data.data) {
                    if (Array.isArray(cListRes.data.data.criterias)) {
                        criteriaData = cListRes.data.data.criterias;
                    } else if (Array.isArray(cListRes.data.data.criteria)) {
                        criteriaData = cListRes.data.data.criteria;
                    } else if (Array.isArray(cListRes.data.data)) {
                        criteriaData = cListRes.data.data;
                    }
                }

                setCriteriaList(criteriaData);
                setCriteriaDetail(null); // Không có chi tiết 1 tiêu chí cụ thể
            }
        } catch (error) {
            toast.error("Không thể tải thông tin Tiêu chí/Tiêu chuẩn.");
            console.error("Fetch context error:", error);
            onClose();
        } finally {
            setLoadingContext(false);
        }
        // SỬA: Thêm programId vào dependency array
    }, [standardId, initialCriteriaId, programId, programSubCycleId, academicYearId, onClose]);

    useEffect(() => {
        fetchContextDetails();
    }, [fetchContextDetails]);

    useEffect(() => {
        // Cập nhật code preview khi Tiêu chuẩn hoặc Tiêu chí (từ dropdown) thay đổi
        if (autoGenerateCode && standardDetail && prefixLetter) {
            // Lấy tiêu chí được chọn (nếu có)
            const finalCriteria = criteriaDetail || criteriaList.find(c => c._id === selectedCriteriaId);
            generatePreviewCode(finalCriteria);
        } else {
            setPreviewCode('');
        }
    }, [standardDetail, criteriaDetail, criteriaList, selectedCriteriaId, autoGenerateCode, prefixLetter]);

    const generatePreviewCode = (selectedCriteria) => {
        if (!standardDetail || !prefixLetter) {
            setPreviewCode('');
            return;
        }

        const standardCode = String(standardDetail.code).padStart(2, '0');
        const criteriaCode = selectedCriteria ? String(selectedCriteria.code).padStart(2, '0') : 'XX';
        const preview = `${prefixLetter}1.${standardCode}.${criteriaCode}.XX`;
        setPreviewCode(preview);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleAddTag = (e) => {
        if (e.key === 'Enter' && tagInput.trim()) {
            e.preventDefault()
            if (!formData.tags.includes(tagInput.trim())) {
                setFormData(prev => ({
                    ...prev,
                    tags: [...prev.tags, tagInput.trim()]
                }))
            }
            setTagInput('')
        }
    }

    const removeTag = (tagToRemove) => {
        setFormData(prev => ({
            ...prev,
            tags: prev.tags.filter(tag => tag !== tagToRemove)
        }))
    }

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files)
        const maxFiles = 10
        const maxSize = 50 * 1024 * 1024

        if (selectedFiles.length + files.length > maxFiles) {
            toast.error(`Chỉ được upload tối đa ${maxFiles} files`)
            return
        }

        const oversizedFiles = files.filter(f => f.size > maxSize)
        if (oversizedFiles.length > 0) {
            toast.error(`Một số files vượt quá 50MB`)
            return
        }

        setSelectedFiles(prev => [...prev, ...files])
    }

    const removeFile = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        // Lấy ID Tiêu chí cuối cùng (từ prop hoặc từ state dropdown)
        const finalCriteriaId = selectedCriteriaId;

        if (!formData.name || !standardId || !finalCriteriaId) {
            toast.error('Thiếu Tên minh chứng, Tiêu chuẩn hoặc Tiêu chí');
            return;
        }

        const codePattern = /^[A-Y]\d+\.\d{2}\.\d{2}\.\d{2}$/
        if (!autoGenerateCode && formData.code && !codePattern.test(formData.code)) {
            toast.error('Mã minh chứng không đúng định dạng (ký tự đầu phải là A-Y, VD: A1.01.01.04)')
            return
        }

        try {
            setLoading(true)

            const evidenceData = {
                name: formData.name.trim(),
                programId: programId,
                programSubCycleId: programSubCycleId,
                standardId: standardId,
                criteriaId: finalCriteriaId,
                documentNumber: formData.documentNumber?.trim(),
                documentType: formData.documentType,
                issueDate: formData.issueDate,
                effectiveDate: formData.effectiveDate,
                issuingAgency: formData.issuingAgency?.trim(),
                notes: formData.notes?.trim(),
                tags: formData.tags || [],
                autoGenerateCode: autoGenerateCode,
                prefixLetter: autoGenerateCode ? prefixLetter : null,
            }

            if (!autoGenerateCode && formData.code?.trim()) {
                evidenceData.code = formData.code.trim()
            }

            const createResponse = await apiMethods.evidences.create(evidenceData)
            const newEvidenceId = createResponse.data.data._id

            if (selectedFiles.length > 0) {
                setUploading(true)
                try {
                    // Upload files
                    await apiMethods.files.uploadMultiple(selectedFiles, newEvidenceId)
                    toast.success('Tạo minh chứng và upload files thành công')
                } catch (uploadError) {
                    console.error('Upload error:', uploadError)
                    toast.warning('Minh chứng đã được tạo nhưng có lỗi khi upload files')
                }
                setUploading(false)
            } else {
                toast.success('Tạo minh chứng thành công')
            }

            onSuccess() // Đóng modal và thông báo thành công
        } catch (error) {
            console.error('Create evidence error:', error)
            let errorMessage = error.response?.data?.message || 'Lỗi khi tạo minh chứng'
            toast.error(errorMessage)
        } finally {
            setLoading(false)
        }
    }

    if (loadingContext || !standardDetail) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-10 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-8 text-center">
                    <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
                    <p className="text-gray-700 dark:text-slate-200">Đang tải ngữ cảnh Tiêu chuẩn/Tiêu chí...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-700 dark:to-blue-700 text-white">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <FilePlus className="w-6 h-6" /> Tạo Minh chứng Mới
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-all">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-slate-800/50">
                    <div className="bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 p-4 rounded-xl mb-6">
                        <p className="font-semibold text-sm text-yellow-800 dark:text-yellow-200">
                            Ngữ cảnh tạo:
                        </p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                            Chuyên đề: {programName || '---'}
                        </p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                            Chu kỳ: {academicYearName || '---'}
                        </p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                            Giai đoạn: {programSubCycleName || '---'}
                        </p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                            Tiêu chuẩn: {standardDetail.code} - {standardDetail.name}
                        </p>

                        {criteriaDetail ? (
                            // Trường hợp 1: Tiêu chí cố định (từ Báo cáo Tiêu chí)
                            <p className="text-sm text-yellow-700 dark:text-yellow-300">
                                Tiêu chí: {criteriaDetail.code} - {criteriaDetail.name}
                            </p>
                        ) : (
                            // Trường hợp 2: Phải chọn Tiêu chí (từ Báo cáo Tiêu chuẩn)
                            <div className="mt-2">
                                <label className="block text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-1">
                                    Chọn Tiêu chí để gán <span className="text-red-500">*</span>
                                </label>
                                <RoundedSelect
                                    value={selectedCriteriaId}
                                    onChange={(id) => setSelectedCriteriaId(id)}
                                    options={criteriaList.map((c) => ({
                                        _id: c._id,
                                        name: `${c.code} - ${c.name}`,
                                    }))}
                                    placeholder="-- Chọn một Tiêu chí --"
                                    disabled={false}
                                />
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Mã minh chứng & Tên */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                                        <Hash className="h-4 w-4 inline mr-1" /> Mã minh chứng
                                    </label>
                                    <label className="flex items-center space-x-2 text-sm text-gray-600 dark:text-slate-400">
                                        <input
                                            type="checkbox"
                                            checked={autoGenerateCode}
                                            onChange={(e) => setAutoGenerateCode(e.target.checked)}
                                            className="rounded border-gray-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 bg-white dark:bg-slate-700"
                                        />
                                        <span>Tự động tạo mã</span>
                                    </label>
                                </div>
                                {autoGenerateCode ? (
                                    <div className='space-y-3'>
                                        <select
                                            name="prefixLetter"
                                            value={prefixLetter}
                                            onChange={(e) => setPrefixLetter(e.target.value)}
                                            required
                                            className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-800 dark:text-white"
                                        >
                                            {prefixLetters.map(letter => (
                                                <option key={letter} value={letter}>
                                                    {letter}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="px-4 py-3 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl text-xs text-blue-700 dark:text-blue-300">
                                            <span>Mã sẽ được tạo tự động: <strong>{previewCode}</strong> (XX = số thứ tự tiếp theo)</span>
                                        </div>
                                    </div>
                                ) : (
                                    <input
                                        type="text"
                                        name="code"
                                        value={formData.code}
                                        onChange={handleInputChange}
                                        placeholder="VD: A1.01.01.04"
                                        className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-800 dark:text-white"
                                    />
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                    Tên minh chứng <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                    maxLength={500}
                                    placeholder="Nhập tên minh chứng..."
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                        </div>

                        {/* File Upload */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                <Upload className="h-4 w-4 inline mr-1" /> Files đính kèm (sẽ được upload ngay)
                            </label>
                            <div className="border-2 border-dashed border-gray-300 dark:border-slate-600 rounded-xl p-6 hover:border-blue-400 dark:hover:border-blue-500 transition-colors bg-white dark:bg-slate-800/50">
                                <label className="cursor-pointer">
                                    <div className="text-center">
                                        <Upload className="h-10 w-10 text-gray-400 dark:text-slate-500 mx-auto mb-3" />
                                        <p className="text-sm text-gray-600 dark:text-slate-400 mb-1">
                                            <span className="text-blue-600 font-medium">Chọn files</span> hoặc kéo thả vào đây
                                        </p>
                                        <input
                                            type="file"
                                            multiple
                                            onChange={handleFileSelect}
                                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif"
                                            className="hidden"
                                        />
                                    </div>
                                </label>
                                {selectedFiles.length > 0 && (
                                    <div className="mt-4 space-y-2">
                                        {selectedFiles.map((file, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center justify-between p-3 bg-white dark:bg-slate-700 rounded-lg border border-gray-200 dark:border-slate-600 hover:border-gray-300 transition-colors"
                                            >
                                                <span className="text-sm text-gray-700 dark:text-slate-200 truncate flex-1">
                                                    {file.name}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFile(index)}
                                                    className="ml-2 text-red-600 hover:text-red-800 p-1 hover:bg-red-50 dark:hover:bg-red-500/10 rounded transition-colors"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Thông tin văn bản và Mô tả */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="md:col-span-3">
                                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                                    Tags (nhấn Enter để thêm)
                                </label>
                                <input
                                    type="text"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    onKeyDown={handleAddTag}
                                    placeholder="Nhập tag và nhấn Enter..."
                                    className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-800 dark:text-white"
                                />
                                {formData.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        {formData.tags.map((tag, index) => (
                                            <span
                                                key={index}
                                                className="inline-flex items-center px-3 py-1.5 rounded-full text-sm bg-blue-100 dark:bg-blue-500/10 text-blue-800 dark:text-blue-300 font-medium"
                                            >
                                                {tag}
                                                <button
                                                    type="button"
                                                    onClick={() => removeTag(tag)}
                                                    className="ml-2 hover:text-blue-600 dark:hover:text-blue-200 transition-colors"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </form>
                </div>

                <div className="p-6 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading || uploading}
                        className="px-6 py-3 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-xl transition-all font-medium"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading || uploading}
                        className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium"
                    >
                        {loading || uploading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>{uploading ? 'Đang upload files...' : 'Đang tạo...'}</span>
                            </>
                        ) : (
                            <>
                                <Save className="w-5 h-5" />
                                <span>Lưu & Hoàn tất</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
