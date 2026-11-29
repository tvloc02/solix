import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import { apiMethods } from '../../services/api'
import { Loader2, ArrowLeft, FileText } from 'lucide-react'
import toast from 'react-hot-toast'

let DocViewer = null
let DocViewerRenderers = null
let AllRenderers = null

const loadDocViewer = async () => {
    if (!DocViewer) {
        const module = await import('@cyntler/react-doc-viewer')
        DocViewer = module.default
        DocViewerRenderers = module.DocViewerRenderers
        AllRenderers = DocViewerRenderers

        const { pdfjs } = await import('react-pdf')
        pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
    }
    return { DocViewer, DocViewerRenderers }
}

export default function DocumentViewerPage() {
    const router = useRouter()
    const { user, isLoading } = useAuth()
    const { id } = router.query

    const [doc, setDoc] = useState(null)
    const [loading, setLoading] = useState(true)
    const [viewerReady, setViewerReady] = useState(false)

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    useEffect(() => {
        if (!id || !user) return

        const fetchDocument = async (docId) => {
            try {
                const res = await apiMethods.documents.getById(docId)
                if (res.data?.success) {
                    setDoc(res.data.data)
                } else {
                    toast.error(res.data?.message || 'Không thể tải thông tin tài liệu')
                }
            } catch (error) {
                console.error('Fetch document error:', error)
                toast.error(error.response?.data?.message || 'Lỗi hệ thống khi tải thông tin tài liệu')
            }
        }

        const init = async () => {
            try {
                setLoading(true)
                const [viewer] = await Promise.all([
                    loadDocViewer(),
                    fetchDocument(id),
                ])
                if (viewer) {
                    setViewerReady(true)
                }
            } catch (error) {
                console.error('Init document viewer error:', error)
            } finally {
                setLoading(false)
            }
        }

        init()
    }, [id, user])

    if (isLoading || !user) {
        return <Loading fullScreen message="Đang tải tài liệu" />
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || ''
    const streamUrl = id
        ? `${baseUrl}/api/documents/${id}/stream${token ? `?token=${token}` : ''}`
        : ''
    const downloadUrl = id
        ? `${baseUrl}/api/documents/${id}/download${token ? `?token=${token}` : ''}`
        : ''

    const extension = (doc?.fileExtension || doc?.fileOriginalName?.split('.').pop() || '')
        .toString()
        .replace('.', '')
        .toLowerCase()
    const isPdf = doc?.fileMimeType === 'application/pdf' || extension === 'pdf'
    const isImage = doc?.fileMimeType?.startsWith('image/')

    return (
        <Layout title="Xem tài liệu">
            <div className="flex flex-col h-[calc(100vh-4rem)] -m-4">
                <div className="flex items-center justify-between px-6 py-3 border-b bg-white/80 backdrop-blur z-10">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push('/documents')}
                            className="inline-flex items-center px-3 py-1.5 text-sm rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1" />
                            Quay lại danh sách
                        </button>
                        <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-blue-50">
                                <FileText className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-gray-900">{doc?.code || 'Tài liệu'}</p>
                                <p className="text-xs text-gray-500 line-clamp-1">{doc?.summary}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 bg-gray-100 p-2 md:p-4">
                    {loading || !viewerReady || !doc ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="flex flex-col items-center gap-3 text-gray-600">
                                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                                <span className="text-sm">Đang tải tài liệu...</span>
                            </div>
                        </div>
                    ) : (
                        <div className="w-full h-full bg-white rounded-xl shadow overflow-hidden flex">
                            {isPdf && DocViewer && AllRenderers && (
                                <DocViewer
                                    prefetchMethod="GET"
                                    documents={[{
                                        uri: streamUrl,
                                        fileName: doc.fileOriginalName || doc.code,
                                        fileType: doc.fileMimeType || undefined,
                                    }]}
                                    pluginRenderers={AllRenderers}
                                    config={{
                                        header: {
                                            disableFileName: false,
                                            disableHeader: false,
                                        },
                                        pdfVerticalScrollByDefault: true,
                                    }}
                                    style={{ height: '100%', width: '100%' }}
                                />
                            )}

                            {!isPdf && isImage && (
                                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                    <img
                                        src={streamUrl}
                                        alt={doc.fileOriginalName || doc.code}
                                        className="max-w-full max-h-full object-contain"
                                    />
                                </div>
                            )}

                            {!isPdf && !isImage && (
                                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gray-50 text-center">
                                    <p className="text-sm font-semibold text-gray-800 mb-2">
                                        Không thể xem trực tiếp định dạng này trong trình duyệt.
                                    </p>
                                    <p className="text-xs text-gray-500 mb-4">
                                        Vui lòng tải xuống và mở bằng phần mềm tương ứng (Word, Excel, PowerPoint, ...).
                                    </p>
                                    <button
                                        onClick={() => {
                                            if (!downloadUrl) return
                                            if (typeof window !== 'undefined') {
                                                window.open(downloadUrl, '_blank')
                                            }
                                        }}
                                        className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                                    >
                                        Tải tài liệu xuống
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    )
}
