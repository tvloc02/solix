import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader'
import { formatDate, formatNumber } from '../../utils/helpers'
import toast from 'react-hot-toast'
import { apiMethods } from '../../services/api'
import {
    FileText,
    Plus,
    Upload,
    Eye,
    CheckCircle,
    Clock,
    AlertCircle,
    XCircle,
    FolderTree,
    RefreshCw,
    BookOpen,
    Loader2,
    Sparkles,
    TrendingUp,
    Hourglass,
    Folder,
    BarChart3,
    LineChart as LineChartIcon
} from 'lucide-react'

const StatCard = ({ title, value, icon: Icon, color, loading, onClick }) => (
    <div
        onClick={onClick}
        className={`bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-white/60 p-5 flex items-center gap-5 hover:shadow-lg transition-all duration-300 group ${onClick ? 'cursor-pointer' : ''}`}
    >
        <div className={`flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-md transform group-hover:scale-110 transition-transform ${color}`}>
            <Icon className="w-7 h-7" strokeWidth={2.5} />
        </div>
        <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mb-1 uppercase tracking-wider">{title}</p>
            {loading ? (
                <div className="h-8 w-24 bg-gray-100 dark:bg-slate-800 rounded-lg animate-pulse"></div>
            ) : (
                <h3 className="text-2xl font-extrabold text-gray-900 dark:text-slate-100 group-hover:text-blue-500 transition-colors truncate" title={formatNumber(value || 0)}>
                    {formatNumber(value || 0)}
                </h3>
            )}
        </div>
    </div>
)

const QuickAction = ({ title, description, icon: Icon, onClick }) => (
    <div
        onClick={onClick}
        className="group relative h-full cursor-pointer"
    >
        <div className="flex flex-col justify-center h-full min-h-[110px] rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-white/60 px-6 py-5 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-blue-400 dark:hover:border-blue-400 transition-all duration-300">
            <div className="flex items-center gap-5">
                <div className="flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110 bg-gradient-to-br from-blue-500 to-blue-700">
                    <Icon className="w-7 h-7" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                    <h4 className="text-base font-bold text-gray-900 dark:text-slate-100 group-hover:text-blue-500 transition-colors mb-1">{title}</h4>
                    <p className="text-xs text-gray-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{description}</p>
                </div>
            </div>
        </div>
    </div>
)

const LoadingSkeleton = ({ count = 3, className = "" }) => (
    <div className={`space-y-4 ${className}`}>
        {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="h-16 bg-gray-50 dark:bg-slate-800/60 rounded-xl animate-pulse w-full"></div>
        ))}
    </div>
)

const EmptyState = ({ icon: Icon, title, description }) => (
    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
        <div className="bg-gray-50 dark:bg-slate-800 p-5 rounded-full mb-4">
            <Icon className="w-10 h-10 text-gray-300 dark:text-slate-600" />
        </div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-slate-100">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 max-w-[250px]">{description}</p>
    </div>
)


const ConfigurableChart = ({ title, data, loading, icon: Icon }) => {
    const [chartType, setChartType] = useState('bar'); // 'bar' or 'line'
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        setIsVisible(false);
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 50);
        return () => clearTimeout(timer);
    }, [chartType, data]);

    const maxCount = Math.max(...(data || []).map(d => d.count), 0);
    const safeMax = maxCount > 0 ? Math.ceil(maxCount * 1.2) : 10;

    const getCoordinates = (index, value, length) => {
        const x = (index * (100 / length)) + (100 / length / 2);
        const y = 100 - ((value / safeMax) * 100);
        return { x, y };
    };

    const getSmoothPath = (data) => {
        if (!data || data.length === 0) return '';
        if (data.length === 1) return '';

        const points = data.map((d, i) => {
            const { x, y } = getCoordinates(i, d.count, data.length);
            return [x, y];
        });

        let d = `M ${points[0][0]},${points[0][1]}`;

        for (let i = 0; i < points.length - 1; i++) {
            const [x0, y0] = points[i];
            const [x1, y1] = points[i + 1];

            const cp1x = x0 + (x1 - x0) / 2;
            const cp1y = y0;
            const cp2x = x0 + (x1 - x0) / 2;
            const cp2y = y1;

            d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${x1},${y1}`;
        }

        return d;
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-white/60 p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-blue-600" />
                    {title}
                </h3>
                <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-lg border border-gray-200 dark:border-white/60">
                    <button onClick={() => setChartType('bar')} className={`p-1.5 rounded-md transition-all ${chartType === 'bar' ? 'bg-white dark:bg-slate-950 shadow text-blue-600' : 'text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200'}`} title="Biểu đồ cột"><BarChart3 className="w-4 h-4" /></button>
                    <button onClick={() => setChartType('line')} className={`p-1.5 rounded-md transition-all ${chartType === 'line' ? 'bg-white dark:bg-slate-950 shadow text-blue-600' : 'text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200'}`} title="Biểu đồ đường"><LineChartIcon className="w-4 h-4" /></button>
                </div>
            </div>

            <div className="flex-1 min-h-[280px] flex flex-col justify-end pt-4 relative">
                {loading ? (
                    <LoadingSkeleton count={1} className="h-60" />
                ) : data && data.length > 0 ? (
                    <div className="w-full h-full flex flex-col">
                        <div className="flex flex-1 relative pl-8 pb-1">
                            <div className="relative w-full h-full border-l-2 border-b-2 border-gray-100 dark:border-white/40">
                                {[0, 1, 2, 3, 4].map((i) => {
                                    const percentage = i * 25;
                                    const value = Math.round(safeMax * (i / 4));
                                    return (
                                        <React.Fragment key={i}>
                                            <div className={`absolute w-full border-t ${i === 0 ? 'border-transparent' : 'border-gray-50 dark:border-white/5 border-dashed'}`} style={{ bottom: `${percentage}%`, left: 0, right: 0 }}></div>
                                            <div className="absolute right-full mr-3 flex items-center justify-end" style={{ bottom: `${percentage}%`, transform: 'translateY(50%)' }}><span className="text-[10px] text-gray-400 dark:text-slate-500 font-medium whitespace-nowrap">{value}</span></div>
                                        </React.Fragment>
                                    );
                                })}

                                <div className="absolute inset-0 px-2 pb-[1px] z-10">
                                    {chartType === 'bar' ? (
                                        <div className="w-full h-full flex items-end justify-around">
                                            {data.map((item, idx) => {
                                                const percentage = (item.count / safeMax) * 100;
                                                return (
                                                    <div key={idx} className="h-full flex flex-col justify-end items-center group w-full mx-1 relative">
                                                        <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-all z-20 pointer-events-none"><div className="bg-gray-800 text-white text-xs py-1 px-2 rounded font-bold shadow-lg">{item.count}</div></div>
                                                        <div
                                                            className="w-12 sm:w-16 rounded-t-lg shadow-md cursor-pointer hover:brightness-110 relative overflow-hidden"
                                                            style={{
                                                                height: isVisible ? `${Math.max(percentage, 2)}%` : '0%',
                                                                transition: `height 1000ms cubic-bezier(0.4, 0, 0.2, 1) ${idx * 100}ms`,
                                                                // Gradient: Trắng -> Xanh Blue Nhạt -> Xanh Blue Đậm
                                                                background: 'linear-gradient(to top, #ffffff 0%, #60a5fa 30%, #2563eb 60%, #1e3a8a 100%)',
                                                                boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.5), 0 2px 4px -1px rgba(59, 130, 246, 0.3)'
                                                            }}
                                                        >
                                                            {/* Shine effect for glossy look */}
                                                            <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-white/40 to-transparent pointer-events-none"></div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                                            <defs>
                                                <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#3b82f6" floodOpacity="0.3"/></filter>
                                                <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.5" />
                                                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                                                </linearGradient>
                                            </defs>
                                            <path
                                                d={getSmoothPath(data)}
                                                fill="none"
                                                stroke="#3b82f6"
                                                strokeWidth="3"
                                                className="transition-all duration-700 ease-in-out"
                                                vectorEffect="non-scaling-stroke"
                                                style={{
                                                    strokeDasharray: 1000,
                                                    strokeDashoffset: isVisible ? 0 : 1000,
                                                    filter: 'url(#shadow)'
                                                }}
                                            />
                                        </svg>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex pl-8 mt-3 justify-around border-t border-transparent">
                            {data.map((item, idx) => (<div key={idx} className="w-full flex justify-center"><p className="text-[10px] text-gray-500 dark:text-slate-400 font-bold uppercase text-center leading-tight truncate px-0.5" title={item.name}>{item.name}</p></div>))}
                        </div>
                    </div>
                ) : (
                    <EmptyState icon={BarChart3} title="Chưa có dữ liệu" description="Không có dữ liệu để hiển thị" />
                )}
            </div>
        </div>
    );
};

export default function EvidencePage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    const [loading, setLoading] = useState(true)
    const [statistics, setStatistics] = useState({
        totalEvidences: 0,
        newEvidences: 0,
        inProgressEvidences: 0,
        completedEvidences: 0,
        approvedEvidences: 0,
        rejectedEvidences: 0,
        totalFiles: 0,
        academicYear: null
    })
    const [recentEvidences, setRecentEvidences] = useState([])

    const [isNavigating, setIsNavigating] = useState(false);

    useEffect(() => {
        const handleStart = (url) => {
            if (url !== router.asPath) {
                setIsNavigating(true);
            }
        };
        const handleComplete = () => setIsNavigating(false);

        router.events.on('routeChangeStart', handleStart);
        router.events.on('routeChangeComplete', handleComplete);
        router.events.on('routeChangeError', handleComplete);

        return () => {
            router.events.off('routeChangeStart', handleStart);
            router.events.off('routeChangeComplete', handleComplete);
            router.events.off('routeChangeError', handleComplete);
        };
    }, [router]);


    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    useEffect(() => {
        if (user) {
            fetchData()
        }
    }, [user])

    const breadcrumbItems = [
        { name: 'Tổng quan minh chứng', icon: Folder }
    ]

    const userRoles = Array.isArray(user?.roles)
        ? user.roles
        : []

    const hasAdmin = userRoles.includes('admin')
    const hasEvaluator = userRoles.includes('evaluator')
    const onlyAdminOrEvaluator =
        userRoles.length === 1 && (hasAdmin || hasEvaluator)

    const showQuickActions = !onlyAdminOrEvaluator

    const fetchData = async () => {
        try {
            setLoading(true)

            try {
                const statsResponse = await apiMethods.evidences.getStatistics()
                const stats = statsResponse.data?.data || statsResponse.data || {}
                setStatistics({
                    totalEvidences: stats.totalEvidences || 0,
                    newEvidences: stats.newEvidences || 0,
                    inProgressEvidences: stats.inProgressEvidences || 0,
                    completedEvidences: stats.completedEvidences || 0,
                    approvedEvidences: stats.approvedEvidences || 0,
                    rejectedEvidences: stats.rejectedEvidences || 0,
                    totalFiles: stats.totalFiles || 0,
                    academicYear: stats.academicYear || null
                })
            } catch (statError) {
                console.error('Statistics API Error (Possible 500):', statError)
                toast.error('Lỗi khi tải thống kê minh chứng.')
            }

            try {
                const evidencesResponse = await apiMethods.evidences.getAll({
                    page: 1,
                    limit: 5,
                    sortBy: 'createdAt',
                    sortOrder: 'desc'
                })

                const evidences = evidencesResponse.data?.data?.evidences ||
                    evidencesResponse.data?.evidences ||
                    evidencesResponse.data?.data ||
                    []
                setRecentEvidences(Array.isArray(evidences) ? evidences : [])
            } catch (evidenceError) {
                console.error('Recent Evidences API Error:', evidenceError)
                setRecentEvidences([])
            }

        } catch (error) {
            console.error('Fetch data error:', error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusLabel = (status) => {
        const labels = {
            'new': 'Mới tạo',
            'in_progress': 'Đang thực hiện',
            'completed': 'Hoàn thành',
            'approved': 'Đã duyệt',
            'rejected': 'Từ chối'
        }
        return labels[status] || status
    }

    const getStatusColor = (status) => {
        const colors = {
            'new': 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-500/10 dark:text-gray-300 dark:border-gray-500/30',
            'in_progress': 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30',
            'completed': 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/30',
            'approved': 'bg-green-50 text-green-700 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/30',
            'rejected': 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30'
        }
        return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300'
    }

    const chartData = [
        { name: 'Mới tạo', count: statistics.newEvidences || 0 },
        { name: 'Đang làm', count: statistics.inProgressEvidences || 0 },
        { name: 'Hoàn thành', count: statistics.completedEvidences || 0 },
        { name: 'Đã duyệt', count: statistics.approvedEvidences || 0 },
        { name: 'Từ chối', count: statistics.rejectedEvidences || 0 }
    ];

    if (isLoading || isNavigating) {
        return <Loading fullScreen message="Đang tải danh sách minh chứng" />
    }

    if (!user) {
        return null
    }

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-8 animate-in fade-in duration-500">

                {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
                <PageHeader
                    title="Tổng quan minh chứng"
                    icon={Sparkles}
                    actions={
                        <PageHeaderButton
                            variant="secondary"
                            icon={RefreshCw}
                            label="Làm mới"
                            disabled={loading}
                            onClick={fetchData}
                        />
                    }
                />

                {loading ? (
                    <div className="flex flex-col justify-center items-center py-16">
                        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                        <p className="text-gray-600 dark:text-slate-300 font-medium">Đang tải dữ liệu...</p>
                    </div>
                ) : (
                    <>
                        {showQuickActions && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <QuickAction
                                    title="Thêm minh chứng"
                                    description="Tạo minh chứng mới"
                                    icon={Plus}
                                    onClick={() => router.push('/evidence/evidence-management?openCreate=true')}
                                />
                                <QuickAction
                                    title="Quản lý minh chứng"
                                    description="Xem và chỉnh sửa"
                                    icon={FileText}
                                    onClick={() => router.push('/evidence/evidence-management')}
                                />
                                <QuickAction
                                    title="Cây minh chứng"
                                    description="Cấu trúc phân cấp"
                                    icon={FolderTree}
                                    onClick={() => router.push('/evidence/evidence-tree')}
                                />
                                <QuickAction
                                    title="Import minh chứng"
                                    description="Nhập từ file Excel"
                                    icon={Upload}
                                    onClick={() => router.push('/evidence/evidence-management')}
                                />
                            </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            <StatCard
                                title="Tổng MC"
                                value={statistics.totalEvidences}
                                icon={FileText}
                                color="bg-blue-600"
                                onClick={() => router.push('/evidence/evidence-management')}
                            />
                            <StatCard
                                title="Mới tạo"
                                value={statistics.newEvidences}
                                icon={FileText}
                                color="bg-gray-500"
                                onClick={() => router.push('/evidence/evidence-management?status=new')}
                            />
                            <StatCard
                                title="Hoàn thành"
                                value={statistics.completedEvidences}
                                icon={Hourglass}
                                color="bg-sky-500"
                                onClick={() => router.push('/evidence/evidence-management?status=completed')}
                            />
                            <StatCard
                                title="Đã duyệt"
                                value={statistics.approvedEvidences}
                                icon={CheckCircle}
                                color="bg-green-600"
                                onClick={() => router.push('/evidence/evidence-management?status=approved')}
                            />
                            <StatCard
                                title="Từ chối"
                                value={statistics.rejectedEvidences}
                                icon={XCircle}
                                color="bg-red-500"
                                onClick={() => router.push('/evidence/evidence-management?status=rejected')}
                            />
                            <StatCard
                                title="Files MC"
                                value={statistics.totalFiles}
                                icon={TrendingUp}
                                color="bg-yellow-500"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                            <ConfigurableChart
                                title="Thống kê trạng thái minh chứng"
                                data={chartData}
                                loading={loading}
                                icon={BarChart3}
                                color="bg-blue-600"
                            />
                        </div>

                        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-white/60 overflow-hidden">
                            <div className="px-6 py-5 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-white/60 flex items-center justify-between">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center">
                                    <Clock className="h-5 w-5 mr-2 text-blue-600" />
                                    Minh chứng gần đây
                                </h3>
                                <button
                                    onClick={() => router.push('/evidence/evidence-management')}
                                    className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-bold flex items-center group px-3 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-white/5 transition-all"
                                >
                                    <span>Xem tất cả</span>
                                    <span className="ml-1 group-hover:translate-x-1 transition-transform">→</span>
                                </button>
                            </div>

                            <div className="divide-y divide-gray-100 dark:divide-white/10">
                                {recentEvidences.length === 0 ? (
                                    <div className="p-12 text-center">
                                        <div className="w-20 h-20 bg-gray-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <FileText className="h-10 w-10 text-gray-400 dark:text-slate-600" />
                                        </div>
                                        <h3 className="text-lg font-medium text-gray-900 dark:text-slate-100 mb-2">Chưa có minh chứng nào</h3>
                                        <p className="text-gray-500 dark:text-slate-400 mb-6">Bắt đầu bằng cách tạo minh chứng đầu tiên</p>
                                        <button
                                            onClick={() => router.push('/evidence/evidence-management?openCreate=true')}
                                            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:shadow-lg transition-all font-bold"
                                        >
                                            <Plus className="h-5 w-5 mr-2" />
                                            Tạo minh chứng mới
                                        </button>
                                    </div>
                                ) : (
                                    recentEvidences.map((evidence) => (
                                        <div key={evidence._id} className="p-5 hover:bg-blue-50/30 dark:hover:bg-white/5 transition-colors group">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-start space-x-4 flex-1">
                                                    <div className="w-12 h-12 bg-blue-50 dark:bg-slate-800 rounded-xl flex items-center justify-center flex-shrink-0 text-blue-600 dark:text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                                                        <FileText className="h-6 w-6" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center space-x-2 mb-1">
                                                            <h4 className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate group-hover:text-blue-500 transition-colors">
                                                                {evidence.name}
                                                            </h4>
                                                            <span className="text-[10px] text-gray-500 dark:text-slate-400 font-mono bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-gray-200 dark:border-white/40">
                                                                {evidence.code}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center flex-wrap gap-3 text-xs text-gray-500 dark:text-slate-400">
                                                            <span className="flex items-center">
                                                                <BookOpen className="h-3 w-3 mr-1" />
                                                                {evidence.createdBy?.fullName || 'N/A'}
                                                            </span>
                                                            <span className="text-gray-300 dark:text-slate-600">•</span>
                                                            <span>{evidence.programId?.name || 'N/A'}</span>
                                                            <span className="text-gray-300 dark:text-slate-600">•</span>
                                                            <span>{formatDate(evidence.createdAt)}</span>
                                                        </div>
                                                        {(evidence.standardId?.name || evidence.criteriaId?.name) && (
                                                            <p className="text-xs text-gray-600 dark:text-slate-300 mt-2 line-clamp-1 italic">
                                                                {evidence.standardId?.name} {evidence.criteriaId?.name ? `- ${evidence.criteriaId.name}` : ''}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-3">
                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] uppercase font-bold border ${
                                                        getStatusColor(evidence.status)
                                                    }`}>
                                                        {getStatusLabel(evidence.status)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {statistics.academicYear && (
                            <div className="bg-gradient-to-r from-blue-50 to-white dark:bg-gradient-to-r dark:from-slate-800 dark:to-slate-900 border border-blue-100 dark:border-white/60 rounded-xl p-5 shadow-sm">
                                <div className="flex items-center space-x-4">
                                    <div className="w-12 h-12 bg-blue-100 dark:bg-white/10 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm">
                                        <BookOpen className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wide">Chu kỳ hiện tại</p>
                                        <p className="text-lg font-extrabold text-gray-900 dark:text-slate-100 mt-0.5">
                                            {statistics.academicYear.name} <span className="text-gray-400 dark:text-slate-500 font-normal ml-1">({statistics.academicYear.code})</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </Layout>
    )
}