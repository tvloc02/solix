import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Upload, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react'

let XLSX = null
const loadXLSX = async () => {
    if (!XLSX) {
        XLSX = await import('xlsx')
    }
    return XLSX
}

export default function ImportExcelModal({ onClose, onImport, title = "Import du lieu tu Excel" }) {
    const [file, setFile] = useState(null)
    const [preview, setPreview] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [mounted, setMounted] = useState(false)
    const fileInputRef = useRef(null)

    useEffect(() => {
        setMounted(true)
        return () => setMounted(false)
    }, [])

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files[0]
        if (!selectedFile) return

        const validTypes = [
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ]

        if (!validTypes.includes(selectedFile.type)) {
            setError('Vui long chon file Excel (.xls hoac .xlsx)')
            return
        }

        if (selectedFile.size > 10 * 1024 * 1024) {
            setError('File khong duoc vuot qua 10MB')
            return
        }

        setFile(selectedFile)
        setError('')

        try {
            const XLSXLib = await loadXLSX()
            const reader = new FileReader()
            reader.onload = (event) => {
                const data = new Uint8Array(event.target.result)
                const workbook = XLSXLib.read(data, { type: 'array' })
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
                const jsonData = XLSXLib.utils.sheet_to_json(firstSheet, { header: 1 })
                setPreview(jsonData.slice(0, 6))
            }
            reader.readAsArrayBuffer(selectedFile)
        } catch (err) {
            console.error('Preview error:', err)
            setError('Khong the xem truoc file')
        }
    }

    const handleImport = async () => {
        if (!file) {
            setError('Vui long chon file')
            return
        }

        try {
            setLoading(true)
            setError('')
            await onImport(file)
        } catch (err) {
            setError(err.message || 'Import that bai')
        } finally {
            setLoading(false)
        }
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        e.stopPropagation()
    }

    const handleDrop = (e) => {
        e.preventDefault()
        e.stopPropagation()

        const droppedFile = e.dataTransfer.files[0]
        if (droppedFile) {
            const event = { target: { files: [droppedFile] } }
            handleFileChange(event)
        }
    }

    if (!mounted) return null

    return createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-lg bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-200 p-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
                            <Upload className="text-green-600" size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
                            <p className="text-sm text-gray-600">Chon file Excel de import du lieu</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={24} />
                    </button>
                </div>

                <div className="max-h-[calc(90vh-200px)] space-y-6 overflow-y-auto p-6">
                    <div
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 p-8 text-center transition-colors hover:border-blue-500"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={handleFileChange}
                            className="hidden"
                        />

                        <div className="flex flex-col items-center gap-4">
                            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                                <FileSpreadsheet className="text-blue-600" size={32} />
                            </div>

                            {file ? (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-green-600">
                                        <CheckCircle size={20} />
                                        <span className="font-medium">{file.name}</span>
                                    </div>
                                    <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            setFile(null)
                                            setPreview(null)
                                            setError('')
                                        }}
                                        className="text-sm text-blue-600 hover:text-blue-700"
                                    >
                                        Chon file khac
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <p className="font-medium text-gray-700">Keo tha file Excel vao day hoac click de chon</p>
                                    <p className="text-sm text-gray-500">Ho tro file .xlsx, .xls (toi da 10MB)</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
                            <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                            <div>
                                <p className="text-sm font-medium text-red-800">Loi</p>
                                <p className="mt-1 text-sm whitespace-pre-line text-red-700">{error}</p>
                            </div>
                        </div>
                    )}

                    {preview && preview.length > 0 && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold text-gray-900">Xem truoc du lieu</h3>
                                <span className="text-sm text-gray-500">Hien thi {preview.length} dong dau tien</span>
                            </div>

                            <div className="overflow-hidden rounded-lg border border-gray-200">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <tbody>
                                            {preview.map((row, rowIndex) => (
                                                <tr
                                                    key={rowIndex}
                                                    className={rowIndex === 0 ? 'bg-blue-50 font-semibold' : 'hover:bg-gray-50'}
                                                >
                                                    {row.map((cell, cellIndex) => (
                                                        <td
                                                            key={cellIndex}
                                                            className="whitespace-nowrap border-b border-gray-200 px-4 py-2"
                                                        >
                                                            {cell || '-'}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                        <h4 className="mb-2 font-semibold text-blue-900">Luu y khi import:</h4>
                        <ul className="space-y-1 text-sm text-blue-800">
                            <li>? Dong dau tien phai la tieu de cot</li>
                            <li>? Cac cot co dau (*) la bat buoc</li>
                            <li>? Du lieu phai dung dinh dang theo huong dan</li>
                            <li>? Tai file mau de xem cau truc chi tiet</li>
                            <li>? Du lieu trung lap se khong duoc import</li>
                        </ul>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 p-6">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-lg px-4 py-2 text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-50"
                    >
                        Huy
                    </button>
                    <button
                        onClick={handleImport}
                        disabled={!file || loading}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                <span>Dang import...</span>
                            </>
                        ) : (
                            <>
                                <Upload size={18} />
                                <span>Import du lieu</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    )
}
