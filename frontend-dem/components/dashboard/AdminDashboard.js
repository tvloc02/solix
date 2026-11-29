import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
    Users, FileText, Calendar, Clock, Shield, Database,
    Activity, BarChart3, Loader2, List, Settings, ArrowRight,
    CheckCircle, AlertTriangle, File, PieChart, Layers, LineChart as LineChartIcon
} from 'lucide-react';
import api, { apiMethods } from '../../services/api';
import { useApp } from '../../contexts/AppContext';

const StatCard = ({ title, value, icon: Icon, color, loading }) => (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 flex items-center justify-between transition-all duration-300 group">
        <div>
            <p className="text-sm font-bold text-gray-500 dark:text-gray-300 mb-2 uppercase tracking-wider">{title}</p>
            {loading ? (
                <div className="h-9 w-24 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse"></div>
            ) : (
                <h3 className="text-3xl font-extrabold text-sky-900 dark:text-white group-hover:text-sky-600 transition-colors">{value}</h3>
            )}
        </div>
        <div className="p-4 rounded-2xl bg-sky-50 dark:bg-gray-700 transform group-hover:scale-105 transition-transform border border-sky-200 dark:border-gray-500">
            <Icon className="w-7 h-7 text-sky-600 dark:text-sky-400" strokeWidth={2.5} />
        </div>
    </div>
);

const QuickAction = ({ title, description, icon: Icon, onClick }) => (
    <div
        onClick={onClick}
        className="group relative h-full cursor-pointer"
    >
        <div className="flex flex-col justify-center h-full min-h-[110px] rounded-2xl bg-white dark:bg-gray-800 border border-sky-200 dark:border-white px-6 py-5 hover:border-sky-400 transition-all duration-300">
            <div className="flex items-center gap-5">
                <div className="flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 bg-gradient-to-br from-sky-400 to-sky-600 border border-sky-300">
                    <Icon className="w-7 h-7 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                    <h4 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors mb-1">{title}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">{description}</p>
                </div>
            </div>
        </div>
    </div>
);

const LoadingSkeleton = ({ count = 3, className = "" }) => (
    <div className={`space-y-4 ${className}`}>
        {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="h-16 bg-blue-50 dark:bg-gray-700 rounded-xl animate-pulse w-full"></div>
        ))}
    </div>
);

const EmptyState = ({ icon: Icon, title, description }) => (
    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
        <div className="bg-blue-50 dark:bg-gray-700 p-5 rounded-full mb-4 shadow-inner">
            <Icon className="w-10 h-10 text-blue-300 dark:text-gray-400" />
        </div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-[250px]">{description}</p>
    </div>
);

const ConfigurableChart = ({ title, data, loading, icon: Icon }) => {
    const [chartType, setChartType] = useState('bar');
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

    const buildSmoothPath = () => {
        if (!data || data.length === 0) return '';

        const points = data.map((d, i) => getCoordinates(i, d.count, data.length));
        if (points.length === 1) {
            const p = points[0];
            return `M ${p.x},${p.y}`;
        }

        let d = `M ${points[0].x},${points[0].y}`;

        for (let i = 1; i < points.length; i++) {
            const prev = points[i - 1];
            const curr = points[i];
            const cx = (prev.x + curr.x) / 2;
            const cy = (prev.y + curr.y) / 2;
            d += ` Q ${prev.x},${prev.y} ${cx},${cy}`;
        }

        const last = points[points.length - 1];
        d += ` T ${last.x},${last.y}`;

        return d;
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg shadow-blue-100/50 dark:shadow-none border border-blue-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    {title}
                </h3>
                <div className="flex bg-blue-50 dark:bg-gray-700 p-1 rounded-lg border border-blue-100 dark:border-gray-600">
                    <button
                        onClick={() => setChartType('bar')}
                        className={`p-1.5 rounded-md transition-all ${chartType === 'bar' ? 'bg-white dark:bg-gray-600 shadow text-blue-600 dark:text-blue-300' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                    >
                        <BarChart3 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setChartType('line')}
                        className={`p-1.5 rounded-md transition-all ${chartType === 'line' ? 'bg-white dark:bg-gray-600 shadow text-blue-600 dark:text-blue-300' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                    >
                        <LineChartIcon className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="flex-1 min-h-[220px] flex flex-col justify-end pt-4 relative">
                {loading ? (
                    <LoadingSkeleton count={1} className="h-48" />
                ) : data && data.length > 0 ? (
                    <div className="w-full h-full flex flex-col">
                        <div className="flex flex-1 relative pl-8 pb-1">
                            <div className="relative w-full h-full border-l-2 border-b-2 border-blue-100 dark:border-gray-600">
                                {[0, 1, 2, 3, 4].map((i) => {
                                    const percentage = i * 25;
                                    const value = Math.round(safeMax * (i / 4));
                                    return (
                                        <React.Fragment key={i}>
                                            <div
                                                className={`absolute w-full border-t ${i === 0 ? 'border-transparent' : 'border-blue-50 dark:border-gray-700 border-dashed'}`}
                                                style={{ bottom: `${percentage}%`, left: 0, right: 0 }}
                                            ></div>
                                            <div
                                                className="absolute right-full mr-3 flex items-center justify-end"
                                                style={{ bottom: `${percentage}%`, transform: 'translateY(50%)' }}
                                            >
                                                <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap">
                                                    {value}
                                                </span>
                                            </div>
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
                                                        <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-all z-20">
                                                            <div className="bg-blue-900 text-white text-xs py-1 px-2 rounded shadow-lg">
                                                                {item.count}
                                                            </div>
                                                        </div>
                                                        <div
                                                            className="w-12 sm:w-16 rounded-t-lg shadow-md cursor-pointer hover:brightness-110 border-x border-t border-blue-300/50"
                                                            style={{
                                                                height: isVisible ? `${Math.max(percentage, 2)}%` : '0%',
                                                                transition: `height 1000ms cubic-bezier(0.4, 0, 0.2, 1) ${idx * 100}ms`,
                                                                background: 'linear-gradient(to top, #ffffff 0%, #60a5fa 15%, #2563eb 50%, #1e40af 100%)'
                                                            }}
                                                        ></div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                                            <defs>
                                                <linearGradient id={`gradient-${title}`} x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                                </linearGradient>
                                            </defs>

                                            <path
                                                d={buildSmoothPath()}
                                                fill="none"
                                                stroke="#2563eb"
                                                strokeWidth="3"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="drop-shadow-md"
                                                vectorEffect="non-scaling-stroke"
                                                style={{
                                                    strokeDasharray: 1000,
                                                    strokeDashoffset: isVisible ? 0 : 1000,
                                                    transition: 'stroke-dashoffset 2000ms ease-in-out'
                                                }}
                                            />
                                        </svg>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex pl-8 mt-3 justify-around border-t border-transparent">
                            {data.map((item, idx) => (
                                <div key={idx} className="w-full flex justify-center">
                                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase text-center leading-tight truncate px-0.5" title={item.name}>
                                        {item.name}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <EmptyState icon={BarChart3} title="Chưa có dữ liệu" description="Không có dữ liệu để hiển thị" />
                )}
            </div>
        </div>
    );
};

const CustomRadialChart = ({ title, data, total, loading }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 300);
        return () => clearTimeout(timer);
    }, []);

    const manager = data.find(d => d.name === 'Giám sát') || { value: 0 };
    const evaluator = data.find(d => d.name === 'Chuyên gia') || { value: 0 };
    const reporter = data.find(d => d.name === 'Thành viên nhóm chuyên trách') || { value: 0 };

    const rings = [
        { label: 'Giám sát', value: manager.value, color: '#1e40af', radius: 30 },
        { label: 'Chuyên gia', value: evaluator.value, color: '#3b82f6', radius: 50 },
        { label: 'Thành viên nhóm chuyên trách', value: reporter.value, color: '#93c5fd', radius: 70 }
    ];

    const center = 100;
    const strokeWidth = 12;

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg shadow-blue-100/50 dark:shadow-none border border-blue-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    {title}
                </h3>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center">
                {loading ? (
                    <LoadingSkeleton count={1} className="h-48 w-48 rounded-full" />
                ) : total > 0 ? (
                    <div className="flex flex-col items-center gap-6 w-full">
                        <div className="relative w-64 h-64">
                            <svg width="100%" height="100%" viewBox="0 0 200 200" className="transform -rotate-90">
                                {rings.map((ring, idx) => {
                                    const circumference = 2 * Math.PI * ring.radius;
                                    const realPercent = total > 0 ? ring.value / total : 0;
                                    const percent = isVisible ? realPercent : 0;
                                    const dash = percent * circumference;

                                    return (
                                        <g key={idx}>
                                            <circle
                                                cx={center}
                                                cy={center}
                                                r={ring.radius}
                                                fill="none"
                                                stroke="#eff6ff"
                                                strokeWidth={strokeWidth}
                                                strokeLinecap="round"
                                                className="dark:stroke-gray-700"
                                            />
                                            <circle
                                                cx={center}
                                                cy={center}
                                                r={ring.radius}
                                                fill="none"
                                                stroke={ring.color}
                                                strokeWidth={strokeWidth}
                                                strokeDasharray={`${dash} ${circumference}`}
                                                strokeLinecap="round"
                                                className="transition-all ease-out hover:opacity-80 drop-shadow-md"
                                                style={{
                                                    transitionDuration: '1500ms',
                                                    transitionDelay: `${idx * 200}ms`
                                                }}
                                            >
                                                <title>{`${ring.label}: ${ring.value}`}</title>
                                            </circle>
                                        </g>
                                    );
                                })}
                                <text x="50%" y="50%" textAnchor="middle" dy="0.3em" className="text-3xl font-black fill-blue-900 dark:fill-white transform rotate-90 origin-center animate-in fade-in zoom-in duration-1000">
                                    {total}
                                </text>
                                <text x="50%" y="65%" textAnchor="middle" className="text-[10px] uppercase font-bold fill-blue-400 dark:fill-gray-400 transform rotate-90 origin-center animate-in fade-in slide-in-from-bottom-2 duration-1000 delay-300">
                                    Nhân sự
                                </text>
                            </svg>
                        </div>

                        <div className="flex flex-wrap justify-center gap-3 w-full text-xs">
                            {rings.map((ring, idx) => (
                                <div key={idx} className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 dark:bg-gray-700 rounded-lg border border-blue-100 dark:border-gray-600">
                                    <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: ring.color }}></span>
                                    <span className="text-gray-700 dark:text-gray-300 font-medium">{ring.label}</span>
                                    <span className="font-bold text-blue-900 dark:text-white ml-1">{ring.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <EmptyState icon={PieChart} title="Chưa có dữ liệu" description="Chưa có người dùng nào" />
                )}
            </div>
        </div>
    )
}

const translateRole = (roles) => {
    switch (roles) {
        case 'admin': return 'Quản trị viên';
        case 'manager': return 'Cán bộ quản lý';
        case 'reporter': return 'Thành viên nhóm chuyên trách';
        case 'evaluator': return 'Chuyên gia';
        default: return roles;
    }
};

const translateReportAndEvidenceStatus = (status) => {
    switch (status) {
        case 'draft':
            return 'Nháp';
        case 'submitted':
            return 'Đã nộp';
        case 'approved':
            return 'Đã duyệt';
        case 'rejected':
            return 'Từ chối';
        case 'public':
            return 'Công khai';
        case 'in_review':
            return 'Đang duyệt';
        case 'new':
            return 'Mới tạo';
        case 'in_progress':
            return 'Đang thực hiện';
        case 'completed':
            return 'Hoàn thành';
        default:
            return status;
    }
};

const translateReportType = (type) => {
    switch (type) {
        case 'self_assessment': return 'Tự đánh giá';
        case 'external_review': return 'Đánh giá ngoài';
        case 'criteria': return 'Tiêu chí';
        case 'standard': return 'Tiêu chuẩn';
        case 'overall_tdg': return 'TĐG';
        case 'survey': return 'Khảo sát';
        default: return type;
    }
};

const AdminDashboard = ({ programId: propProgramId }) => {
    const router = useRouter();
    const { state: appState } = useApp();
    const programId = propProgramId !== undefined 
        ? propProgramId 
        : ((router.query?.programId ? String(router.query.programId) : '') || (appState?.selectedProgramId ? String(appState.selectedProgramId) : ''));

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalEvidences: 0,
        activeYearLabel: '',
        totalReports: 0,
    });
    const [activities, setActivities] = useState([]);
    const [userChartData, setUserChartData] = useState([]);
    const [evidenceChartData, setEvidenceChartData] = useState([]);
    const [reportChartData, setReportChartData] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchDashboardData();
    }, [programId]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            const params = {};
            if (programId) params.programId = programId;

            const statsResult = await api.get('/api/dashboard/admin/stats', { params });
            const data = statsResult.data.data;

            const userStatusStats = data.userStatusStats || {};
            const rolesKeys = ['manager', 'evaluator', 'reporter'];
            const userData = rolesKeys.map(key => ({
                name: translateRole(key),
                value: userStatusStats[key] || 0,
            }));

            const FIXED_EVIDENCE_STATUSES = ['new', 'in_progress', 'completed', 'approved', 'rejected'];

            const evidenceData = FIXED_EVIDENCE_STATUSES.map(key => ({
                name: translateReportAndEvidenceStatus(key),
                count: data.evidenceStatusStats?.[key] || 0
            }));

            const SAFE_REPORT_TYPE_STATS = data.reportTypeStats || {};
            const FIXED_REPORT_TYPES = ['overall_tdg', 'standard', 'criteria', 'survey'];
            const reportData = FIXED_REPORT_TYPES.map(key => ({
                name: translateReportType(key),
                count: SAFE_REPORT_TYPE_STATS[key] || 0
            }));

            setStats({
                totalUsers: data.totalUsers || 0,
                totalEvidences: data.totalEvidences || 0,
                activeYearLabel: data.activeYearCode || data.activeYearName || 'Chưa thiết lập',
                totalReports: data.totalReports || 0
            });

            setUserChartData(userData);
            setEvidenceChartData(evidenceData);
            setReportChartData(reportData);

            try {
                const logParams = { limit: 5, sortOrder: 'desc' };
                if (programId) logParams.programId = programId;
                const logsRes = await api.get('/api/activity-logs', { params: logParams });
                if (logsRes.data.success) {
                    setActivities(logsRes.data.data.logs || []);
                }
            } catch (e) { console.warn("Fetch logs error", e); }

        } catch (err) {
            console.error('Error fetching dashboard data:', err);
            setError(err.response?.data?.message || 'Không thể tải dữ liệu dashboard');
        } finally {
            setLoading(false);
        }
    };

    const formatTimeAgo = (date) => {
        if (!date) return 'Vừa xong';
        const now = new Date();
        const createdAt = new Date(date);
        const diff = Math.floor((now - createdAt) / 1000);

        if (diff < 60) return `${diff} giây trước`;
        if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
        if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
        return `${Math.floor(diff / 86400)} ngày trước`;
    };

    return (
        <div className="space-y-8 p-0 w-full animate-in fade-in duration-500">

            {error && <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" /> {error}
            </div>}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Tổng Người Dùng"
                    value={stats.totalUsers}
                    icon={Users}
                    color="bg-blue-600"
                    loading={loading}
                />
                <StatCard
                    title="Tổng Minh Chứng"
                    value={stats.totalEvidences}
                    icon={FileText}
                    color="bg-blue-500"
                    loading={loading}
                />
                <StatCard
                    title="Chu Kỳ Hiện Tại"
                    value={stats.activeYearLabel || (loading ? '...' : 'Chưa thiết lập')}
                    icon={Calendar}
                    color="bg-blue-700"
                    loading={loading}
                />
                <StatCard
                    title="Tổng số báo cáo"
                    value={stats.totalReports}
                    icon={Clock}
                    color="bg-indigo-600"
                    loading={loading}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 h-full">
                    <CustomRadialChart
                        title="Phân bố Nhân sự"
                        data={userChartData}
                        total={stats.totalUsers}
                        loading={loading}
                    />
                </div>

                <div className="lg:col-span-2 h-full">
                    <ConfigurableChart
                        title="Trạng thái Minh chứng"
                        data={evidenceChartData}
                        loading={loading}
                        icon={FileText}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-full">
                    <ConfigurableChart
                        title="Phân loại Báo cáo"
                        data={reportChartData}
                        loading={loading}
                        icon={Layers}
                    />
                </div>

                <div className="h-full bg-white dark:bg-gray-800 rounded-2xl shadow-lg shadow-blue-100/50 dark:shadow-none border border-blue-200 dark:border-white p-6 flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                            <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            Hoạt động gần đây
                        </h3>
                        <button
                            onClick={() => router.push('/system/logs')}
                            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 hover:bg-blue-50 dark:hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 border border-transparent hover:border-blue-200"
                        >
                            Xem thêm <ArrowRight className="w-3 h-3" />
                        </button>
                    </div>

                    {loading ? (
                        <LoadingSkeleton count={4} className="space-y-3" />
                    ) : activities.length > 0 ? (
                        <div className="space-y-4 overflow-y-auto max-h-[300px] custom-scrollbar pr-2">
                            {activities.map((activity) => (
                                <div key={activity._id} className="flex gap-3 items-start group">
                                    <div className="mt-1 min-w-[8px] h-2 rounded-full bg-blue-500 shadow-sm shadow-blue-300 group-hover:bg-blue-600 transition-colors"></div>
                                    <div className="flex-1 min-w-0 pb-3 border-b border-blue-50 dark:border-gray-700 group-last:border-0">
                                        <p className="text-sm text-gray-800 dark:text-gray-200 font-medium line-clamp-2 leading-snug">
                                            <span className="font-bold text-blue-700 dark:text-blue-400">{activity.userId?.fullName || 'Hệ thống'}</span> {activity.description}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                            <Clock className="w-3 h-3" /> {formatTimeAgo(activity.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            icon={Activity}
                            title="Không có hoạt động"
                            description="Hệ thống chưa ghi nhận hoạt động nào gần đây"
                        />
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-6">
                <QuickAction
                    title="Quản lý Người dùng"
                    description="Thêm/Sửa/Xóa tài khoản hệ thống"
                    icon={Users}
                    onClick={() => router.push('/users/users')}
                />
                <QuickAction
                    title="Tạo Chu kỳ Mới"
                    description="Khởi tạo chu trình đánh giá"
                    icon={Calendar}
                    onClick={() => router.push('/academic-years/create')}
                />
                <QuickAction
                    title="Cấu hình Mail"
                    description="Cấu hình mail cho hệ thống"
                    icon={Settings}
                    onClick={() => router.push('/system/mail')}
                />
                <QuickAction
                    title="Báo cáo Tổng thể"
                    description="Xem chi tiết các báo cáo toàn hệ thống"
                    icon={BarChart3}
                    onClick={() => router.push('/reports/reports')}
                />
            </div>
        </div>
    );
};

export default AdminDashboard;