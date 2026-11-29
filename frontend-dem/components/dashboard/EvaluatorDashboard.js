import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
    Target, CheckCircle, Clock,
    Edit, Activity, BookOpen, BarChart3, AlertCircle, TrendingUp, Calendar, ArrowRight,
    PieChart, LineChart as LineChartIcon
} from 'lucide-react';
import api from '../../services/api';
import { useApp } from '../../contexts/AppContext';

const StatCard = ({ title, value, icon: Icon, loading }) => (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 flex items-center justify-between transition-all duration-300 group h-full">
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
        if (points.length === 1) return `M ${points[0].x},${points[0].y}`;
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

    const pendingCount = (data.find(d => ['pending', 'accepted', 'Chờ xử lý', 'Đã nhận'].includes(d.name))?.value || 0);
    const inProgressCount = (data.find(d => ['in_progress', 'Đang thực hiện'].includes(d.name))?.value || 0);
    const completedCount = (data.find(d => ['completed', 'Hoàn thành'].includes(d.name))?.value || 0);

    const rings = [
        { label: 'Chờ xử lý', value: pendingCount, color: '#93c5fd', radius: 30 },
        { label: 'Đang làm', value: inProgressCount, color: '#3b82f6', radius: 50 },
        { label: 'Hoàn thành', value: completedCount, color: '#1e40af', radius: 70 }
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
                                    const percent = total > 0 ? ring.value / total : 0;
                                    const dash = isVisible ? percent * circumference : 0;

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
                                    Tổng số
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
                    <EmptyState icon={PieChart} title="Chưa có dữ liệu" description="Chưa có phân công nào" />
                )}
            </div>
        </div>
    );
};

const EvaluatorDashboard = ({ programId: propProgramId }) => {
    const router = useRouter();
    const { state: appState } = useApp();
    const programId = propProgramId !== undefined 
        ? propProgramId 
        : ((router.query?.programId ? String(router.query.programId) : '') || (appState?.selectedProgramId ? String(appState.selectedProgramId) : ''));

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalAssignments: 0,
        completionRate: 0,
    });
    const [upcomingAssignments, setUpcomingAssignments] = useState([]);
    const [chartData, setChartData] = useState({
        assignmentStatus: [],
        programResultDistribution: []
    });
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchDashboardData();
    }, [programId]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const params = {};
            if (programId) params.programId = programId;

            const statsResult = await api.get('/api/dashboard/evaluator/stats', { params });
            const data = statsResult.data.data;

            const rawStatus = data.assignmentStatusStats || {};
            const assignmentStatusData = [
                { name: 'pending', value: (rawStatus.pending || 0) + (rawStatus.accepted || 0) },
                { name: 'in_progress', value: rawStatus.in_progress || 0 },
                { name: 'completed', value: rawStatus.completed || 0 }
            ];

            const rawProgramResult = data.byProgramResult || {};
            const programResultDistributionData = [
                { name: 'Đạt', count: rawProgramResult.pass || 0 },
                { name: 'Đạt có điều kiện', count: rawProgramResult.conditional || 0 },
                { name: 'Không đạt', count: rawProgramResult.fail || 0 }
            ];

            const totalAssignments = Object.values(rawStatus).reduce((sum, count) => sum + count, 0);

            setStats({
                totalAssignments: totalAssignments,
                completionRate: data.completionRate || 0,
            });

            setChartData({
                assignmentStatus: assignmentStatusData,
                programResultDistribution: programResultDistributionData
            });

            setUpcomingAssignments(data.upcomingAssignments || []);

        } catch (err) {
            console.error('Error fetching dashboard data:', err);
            setError(err.response?.data?.message || 'Không thể tải dữ liệu dashboard');
        } finally {
            setLoading(false);
        }
    };

    const getDaysRemaining = (deadline) => {
        if (!deadline) return null;
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const diffTime = deadlineDate - now;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    return (
        <div className="space-y-8 p-0 w-full animate-in fade-in duration-500">
            {error && <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" /> {error}
            </div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <StatCard
                    title="Tổng Phân Công"
                    value={stats.totalAssignments}
                    icon={Target}
                    loading={loading}
                />
                <StatCard
                    title="Tỷ lệ Hoàn thành"
                    value={`${stats.completionRate}%`}
                    icon={CheckCircle}
                    loading={loading}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <CustomRadialChart
                    title="Tiến độ Đánh giá"
                    data={chartData.assignmentStatus}
                    total={stats.totalAssignments}
                    loading={loading}
                />
                <ConfigurableChart
                    title="Phân bố Kết quả đánh giá"
                    data={chartData.programResultDistribution}
                    loading={loading}
                    icon={BarChart3}
                />
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg shadow-blue-100/50 dark:shadow-none border border-blue-200 dark:border-white p-6 flex flex-col">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        Phân công Sắp đến Hạn
                    </h3>
                    <button
                        onClick={() => router.push('/assignments?status=accepted,in_progress')}
                        className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 hover:bg-blue-50 dark:hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 border border-transparent hover:border-blue-200"
                    >
                        Xem tất cả <ArrowRight className="w-3 h-3" />
                    </button>
                </div>

                {loading ? (
                    <LoadingSkeleton count={4} />
                ) : upcomingAssignments.length > 0 ? (
                    <div className="space-y-4">
                        {upcomingAssignments.map((assignment) => {
                            const daysRemaining = getDaysRemaining(assignment.deadline);
                            const isUrgent = daysRemaining !== null && daysRemaining <= 3;
                            const reportId = assignment?.reportId?._id || assignment?.reportId;

                            return (
                                <div
                                    key={assignment._id}
                                    className="group flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-blue-50/50 dark:bg-gray-700/50 rounded-xl border border-blue-100 dark:border-gray-600 hover:bg-blue-100 dark:hover:bg-gray-600 transition-all cursor-pointer relative overflow-hidden"
                                    onClick={() => reportId && router.push(`/reports/${reportId}`)}
                                >
                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${isUrgent ? 'bg-red-500' : 'bg-blue-500'}`}></div>

                                    <div className="flex-1 min-w-0 pl-3">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[10px] font-mono font-bold text-blue-600 dark:text-gray-300 bg-white dark:bg-gray-600 px-1.5 py-0.5 rounded border border-blue-200 dark:border-gray-500">
                                                {assignment.reportId?.code || 'N/A'}
                                            </span>
                                            {isUrgent && (
                                                <span className="text-[10px] font-bold text-red-600 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded-full border border-red-100 dark:border-red-800 flex items-center gap-1">
                                                    <AlertCircle className="w-3 h-3" /> Gấp
                                                </span>
                                            )}
                                        </div>
                                        <p className="font-bold text-blue-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors truncate mb-1">
                                            {assignment.reportId?.title || 'Báo cáo chưa đặt tên'}
                                        </p>
                                        <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
                                            <Calendar className="w-3.5 h-3.5 mr-1.5" />
                                            {daysRemaining !== null ? (
                                                <span className={isUrgent ? 'text-red-600 dark:text-red-400 font-semibold' : ''}>
                                                    {daysRemaining >= 0
                                                        ? `Còn ${daysRemaining} ngày`
                                                        : `Quá hạn ${Math.abs(daysRemaining)} ngày`}
                                                </span>
                                            ) : 'Không có hạn'}
                                            <span className="mx-2 text-gray-300 dark:text-gray-600">•</span>
                                            <span className="text-gray-400 dark:text-gray-500">
                                                {new Date(assignment.deadline).toLocaleDateString('vi-VN')}
                                            </span>
                                        </div>
                                    </div>

                                    <button className="mt-3 sm:mt-0 sm:ml-4 px-4 py-2 bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold hover:bg-blue-600 hover:text-white dark:hover:bg-blue-500 dark:hover:text-white transition-all flex items-center gap-1.5 whitespace-nowrap shadow-sm border border-blue-200 dark:border-gray-500">
                                        <Edit className="w-3.5 h-3.5" />
                                        Đánh giá ngay
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState
                        icon={CheckCircle}
                        title="Không có phân công mới"
                        description="Tuyệt vời! Bạn đã hoàn thành hết các nhiệm vụ."
                    />
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-6">
                <QuickAction
                    title="Bắt đầu Đánh giá"
                    description="Xử lý các đánh giá chờ duyệt"
                    icon={Edit}
                    onClick={() => router.push('/reports/reports')}
                />
                <QuickAction
                    title="Lịch sử Đánh giá"
                    description="Xem lại các đánh giá đã nộp"
                    icon={Activity}
                    onClick={() => router.push('/reports/reports')}
                />
                <QuickAction
                    title="Xem Báo cáo"
                    description="Tra cứu báo cáo đã được duyệt"
                    icon={BookOpen}
                    onClick={() => router.push('/reports/reports')}
                />
                <QuickAction
                    title="Thống kê Hiệu suất"
                    description="Xem chi tiết năng suất làm việc"
                    icon={TrendingUp}
                    onClick={() => router.push('/dashboard')}
                />
            </div>
        </div>
    );
};

export default EvaluatorDashboard;