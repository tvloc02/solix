import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
    FileText, Clock, CheckCircle, Target, UserCheck, Plus,
    BarChart3, ArrowRight, Loader2, ClipboardCheck, List,
    PieChart, Activity, Layers, Calendar, FileCode
} from 'lucide-react';
import api, { apiMethods } from '../../services/api';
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

const QuickAction = ({ title, description, icon: Icon, onClick, href }) => {
    const router = useRouter();
    const handleClick = () => {
        if (onClick) onClick();
        else if (href) router.push(href);
    };

    return (
        <div
            onClick={handleClick}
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
};

const LoadingSkeleton = ({ count = 3, className = "" }) => (
    <div className={`space-y-4 ${className}`}>
        {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="h-16 bg-sky-50 dark:bg-gray-700 rounded-xl animate-pulse w-full"></div>
        ))}
    </div>
);

const EmptyState = ({ icon: Icon, title, description }) => (
    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
        <div className="bg-sky-50 dark:bg-gray-700 p-5 rounded-full mb-4">
            <Icon className="w-10 h-10 text-sky-400 dark:text-gray-400" />
        </div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-[250px]">{description}</p>
    </div>
);

// Biểu đồ cột ngang (Dành cho Tiến độ nhiệm vụ)
const CustomHorizontalBarChart = ({ title, data, loading, icon: Icon }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    const maxCount = Math.max(...(data || []).map(d => d.count), 0);
    const safeMax = maxCount > 0 ? maxCount : 1;

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-sky-900 dark:text-sky-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    {title}
                </h3>
            </div>

            <div className="flex-1 min-h-[220px] flex flex-col justify-center relative">
                {loading ? (
                    <LoadingSkeleton count={3} />
                ) : data && data.length > 0 ? (
                    <div className="w-full flex flex-col gap-5">
                        {data.map((item, idx) => {
                            const percentage = (item.count / safeMax) * 100;
                            const displayPercentage = Math.max(percentage, 2);

                            return (
                                <div key={idx} className="w-full group">
                                    <div className="flex justify-between items-end mb-2">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-sky-500"></div>
                                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase">{item.name}</span>
                                        </div>
                                        <span className="text-sm font-extrabold text-sky-900 dark:text-white">{item.count}</span>
                                    </div>
                                    <div className="w-full h-4 bg-sky-50 dark:bg-gray-700 rounded-full overflow-hidden relative">
                                        <div
                                            className="h-full rounded-full relative"
                                            style={{
                                                width: isVisible ? `${displayPercentage}%` : '0%',
                                                transition: `width 1200ms cubic-bezier(0.34, 1.56, 0.64, 1) ${idx * 150}ms`,
                                                background: 'linear-gradient(90deg, #38bdf8 0%, #0ea5e9 50%, #0284c7 100%)'
                                            }}
                                        >
                                            <div className="absolute top-0 left-0 w-full h-1/2 bg-white opacity-20 rounded-t-full"></div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState icon={BarChart3} title="Chưa có dữ liệu" description="Không có dữ liệu để hiển thị" />
                )}
            </div>
        </div>
    );
};

// Biểu đồ cột dọc (Dành cho Minh chứng & Phân loại báo cáo)
const CustomVerticalBarChart = ({ title, data, loading, icon: Icon }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    const maxCount = Math.max(...(data || []).map(d => d.count), 0);
    const safeMax = maxCount > 0 ? Math.ceil(maxCount * 1.2) : 10;

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-sky-900 dark:text-sky-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    {title}
                </h3>
            </div>

            <div className="flex-1 min-h-[220px] flex flex-col justify-end pt-4 relative">
                {loading ? (
                    <LoadingSkeleton count={1} className="h-48" />
                ) : data && data.length > 0 ? (
                    <div className="w-full h-full flex flex-col">
                        <div className="flex flex-1 relative pl-8 pb-1">
                            <div className="relative w-full h-full border-l-2 border-b-2 border-sky-100 dark:border-gray-600">
                                {[0, 1, 2, 3, 4].map((i) => {
                                    const percentage = i * 25;
                                    const value = Math.round(safeMax * (i / 4));
                                    return (
                                        <React.Fragment key={i}>
                                            <div
                                                className={`absolute w-full border-t ${i === 0 ? 'border-transparent' : 'border-sky-50 dark:border-gray-700 border-dashed'}`}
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
                                    <div className="w-full h-full flex items-end justify-around">
                                        {data.map((item, idx) => {
                                            const rawPercentage = (item.count / safeMax) * 100;
                                            const percentage = Math.max(rawPercentage, 2);

                                            return (
                                                <div key={idx} className="h-full flex flex-col justify-end items-center group w-full mx-1 relative">
                                                    <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-all z-20">
                                                        <div className="bg-sky-900 text-white text-xs py-1 px-2 rounded">
                                                            {item.count}
                                                        </div>
                                                    </div>
                                                    <div
                                                        className="w-10 sm:w-14 rounded-t-lg cursor-pointer hover:brightness-105 border-x border-t border-sky-300"
                                                        style={{
                                                            height: isVisible ? `${percentage}%` : '0%',
                                                            transition: `height 1000ms cubic-bezier(0.4, 0, 0.2, 1) ${idx * 100}ms`,
                                                            background: 'linear-gradient(to top, #ffffff 0%, #bae6fd 10%, #38bdf8 50%, #0284c7 100%)'
                                                        }}
                                                    ></div>
                                                </div>
                                            );
                                        })}
                                    </div>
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

const CustomDonutChart = ({ title, data, loading, icon: Icon }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 300);
        return () => clearTimeout(timer);
    }, []);

    const total = data.reduce((sum, item) => sum + item.count, 0);
    let cumulativePercent = 0;

    const getCoordinatesForPercent = (percent) => {
        const x = Math.cos(2 * Math.PI * percent);
        const y = Math.sin(2 * Math.PI * percent);
        return [x, y];
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-sky-900 dark:text-sky-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    {title}
                </h3>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center">
                {loading ? (
                    <LoadingSkeleton count={1} className="h-48 w-48 rounded-full" />
                ) : total > 0 ? (
                    <div className="flex flex-col items-center gap-6 w-full">
                        <div className="relative w-56 h-56">
                            <svg viewBox="-1 -1 2 2" className="transform -rotate-90 w-full h-full">
                                {data.map((slice, idx) => {
                                    if (slice.count === 0) return null;
                                    const startPercent = cumulativePercent;
                                    const slicePercent = slice.count / total;
                                    cumulativePercent += slicePercent;

                                    const [startX, startY] = getCoordinatesForPercent(startPercent);
                                    const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
                                    const largeArcFlag = slicePercent > 0.5 ? 1 : 0;

                                    const pathData = `M 0 0 L ${startX} ${startY} A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY} Z`;

                                    // Sky blue shades
                                    const skyShade = `hsl(199, 89%, ${88 - (idx * 10)}%)`;

                                    return (
                                        <path
                                            key={idx}
                                            d={pathData}
                                            fill={skyShade}
                                            stroke="white"
                                            strokeWidth="0.02"
                                            className="hover:opacity-80 transition-opacity cursor-pointer"
                                            style={{
                                                opacity: isVisible ? 1 : 0,
                                                transition: 'opacity 1s ease-in-out',
                                                transitionDelay: `${idx * 100}ms`
                                            }}
                                        >
                                            <title>{`${slice.name}: ${slice.count}`}</title>
                                        </path>
                                    );
                                })}
                                <circle cx="0" cy="0" r="0.6" fill="white" className="dark:fill-gray-800" />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-3xl font-black text-sky-900 dark:text-white">{total}</span>
                                <span className="text-[10px] uppercase font-bold text-sky-500 dark:text-gray-400">Tổng số</span>
                            </div>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2 w-full text-xs">
                            {data.map((item, idx) => item.count > 0 && (
                                <div key={idx} className="flex items-center gap-1.5 px-2 py-1 bg-sky-50 dark:bg-gray-700 rounded-lg border border-sky-200 dark:border-gray-600">
                                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: `hsl(199, 89%, ${88 - (idx * 10)}%)` }}></span>
                                    <span className="text-gray-700 dark:text-gray-300 font-medium">{item.name}</span>
                                    <span className="font-bold text-sky-900 dark:text-white ml-1">{item.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <EmptyState icon={PieChart} title="Chưa có dữ liệu" description="Không có dữ liệu báo cáo" />
                )}
            </div>
        </div>
    );
};

const translateReportAndEvidenceStatus = (status) => {
    switch (status) {
        case 'draft': return 'Nháp';
        case 'submitted': return 'Đã nộp';
        case 'approved': return 'Đã duyệt';
        case 'rejected': return 'Bị từ chối';
        case 'public': return 'Công khai';
        case 'in_review': return 'Đang duyệt';
        case 'in_evaluation': return 'Đang đánh giá';
        case 'published': return 'Phát hành';
        case 'new': return 'Mới tạo';
        case 'pending': return 'Chờ xử lý';
        case 'in_progress': return 'Đang thực hiện';
        case 'completed': return 'Hoàn thành';
        default: return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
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
        default: return type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ');
    }
};

const ManagerDashboard = ({ programId: propProgramId }) => {
    const router = useRouter();
    const { state: appState } = useApp();
    const programId = propProgramId !== undefined 
        ? propProgramId 
        : ((router.query?.programId ? String(router.query.programId) : '') || (appState?.selectedProgramId ? String(appState.selectedProgramId) : ''));

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalReports: 0,
        pendingReports: 0,
        totalEvidences: 0
    });
    const [pendingReports, setPendingReports] = useState([]);
    const [chartData, setChartData] = useState({
        reportStatus: [],
        taskStatus: [],
        evidenceStatus: [],
        reportType: []
    });
    const [overviewStats, setOverviewStats] = useState({
        tdgReports: 0,
        standardReports: 0,
        criteriaReports: 0,
        draftReports: 0,
        approvedReports: 0,
        evaluatedReports: 0,
    });
    const [lastUpdated, setLastUpdated] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchDashboardData();
    }, [programId]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const params = {};
            if (programId) params.programId = programId;
            const statsResult = await api.get('/api/dashboard/manager/stats', { params });
            const data = statsResult.data.data;
            const reportStatusStats = data.reportStatusStats || {};
            const evidenceStatusStats = data.evidenceStatusStats || {};
            const taskStatusStats = data.taskStatusStats || {};

            const REPORT_STATUS_ORDER = ['draft', 'submitted', 'in_evaluation', 'approved', 'rejected', 'public', 'published'];
            const TASK_STATUS_ORDER = ['pending', 'in_progress', 'completed'];
            const EVIDENCE_STATUS_ORDER = ['new', 'in_progress', 'completed', 'approved', 'rejected'];

            const formatReportStatus = (rawStats) => REPORT_STATUS_ORDER.map(key => ({
                name: translateReportAndEvidenceStatus(key),
                count: rawStats[key] || 0,
                key_EN: key,
            }));

            const formatEvidenceStatus = (rawStats) => EVIDENCE_STATUS_ORDER.map(key => ({
                name: translateReportAndEvidenceStatus(key),
                count: rawStats[key] || 0,
                key_EN: key,
            }));

            const formatTaskStatus = (rawStats) => TASK_STATUS_ORDER.map(key => ({
                name: translateReportAndEvidenceStatus(key),
                count: rawStats[key] || 0,
                key_EN: key,
            }));

            const formatReportType = (rawStats) => {
                const SAFE_STATS = rawStats || {};
                const FIXED_TYPES = ['overall_tdg', 'standard', 'criteria', 'survey'];
                const base = FIXED_TYPES.map((key) => ({
                    name: translateReportType(key),
                    count: SAFE_STATS[key] || 0,
                    key_EN: key,
                }));
                const extraKeys = Object.keys(SAFE_STATS).filter((k) => !FIXED_TYPES.includes(k));
                const extra = extraKeys.map((key) => ({
                    name: translateReportType(key.toLowerCase()),
                    count: SAFE_STATS[key] || 0,
                    key_EN: key.toLowerCase(),
                }));
                return [...base, ...extra];
            };

            const totalReports = Object.values(reportStatusStats).reduce((sum, count) => sum + count, 0);
            const pendingReportsCount = (reportStatusStats.submitted || 0) + (reportStatusStats.public || 0) + (reportStatusStats.published || 0);
            const totalEvidences = Object.values(evidenceStatusStats).reduce((sum, count) => sum + count, 0);

            setStats({
                totalReports,
                pendingReports: pendingReportsCount,
                totalEvidences,
            });

            setChartData({
                reportStatus: formatReportStatus(reportStatusStats),
                taskStatus: formatTaskStatus(taskStatusStats || {}),
                evidenceStatus: formatEvidenceStatus(evidenceStatusStats),
                reportType: formatReportType(data.reportTypeStats || {}),
            });

            setOverviewStats({
                tdgReports: (data.reportTypeStats?.overall_tdg || 0),
                standardReports: (data.reportTypeStats?.standard || 0),
                criteriaReports: (data.reportTypeStats?.criteria || 0),
                draftReports: (reportStatusStats.draft || 0),
                approvedReports: (reportStatusStats.approved || 0),
                evaluatedReports: (reportStatusStats.evaluated || reportStatusStats.public || 0),
            });

            setLastUpdated(new Date());
            setPendingReports(data.pendingReports || []);

        } catch (err) {
            console.error('Error fetching dashboard data:', err);
            setError(err.response?.data?.message || 'Không thể tải dữ liệu dashboard');
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            submitted: { label: 'Đã nộp', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
            public: { label: 'Công khai', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
            published: { label: 'Công khai', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
            completed: { label: 'Hoàn thành', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
        };
        const config = statusConfig[status] || { label: 'Khác', color: 'bg-gray-100 text-gray-800' };
        return (
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${config.color}`}>
                {config.label}
            </span>
        );
    };

    return (
        <div className="space-y-8 p-0 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <QuickAction
                    title="Quản lý tài liệu"
                    description="Quản lý các tài liệu liên quan"
                    icon={FileCode}
                    href="/documents"
                />
                <QuickAction
                    title="Phân công Đánh giá"
                    description="Giao nhiệm vụ cho Chuyên gia"
                    icon={UserCheck}
                    href="/reports/reports"
                />
                <QuickAction
                    title="Quản lý Nhiệm vụ"
                    description="Theo dõi nhiệm vụ của Thành viên nhóm chuyên trách"
                    icon={Target}
                    href="/task/Task"
                />
                <QuickAction
                    title="Mẫu báo cáo"
                    description="Xem mẫu báo cáo hệ thống"
                    icon={BarChart3}
                    href="/reports/templates"
                />
            </div>

            {error && <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200">{error}</div>}

            <div className="mb-2">
                <div className="flex flex-col lg:flex-row gap-6 items-stretch">
                    <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 flex flex-col justify-between transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <p className="text-sm font-bold text-gray-700 dark:text-sky-300 uppercase tracking-wide">
                                    Báo cáo
                                </p>
                                <p className="text-xs text-gray-500 dark:text-sky-200 mt-1 font-semibold">
                                    TỔNG SỐ BÁO CÁO
                                </p>
                            </div>
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center border border-sky-300">
                                <FileText className="w-6 h-6 text-white" />
                            </div>
                        </div>
                        <div>
                            <p className="text-4xl md:text-5xl font-extrabold text-sky-900 dark:text-white">
                                {loading ? '...' : stats.totalReports}
                            </p>
                            <p className="mt-2 text-sm text-gray-600 dark:text-sky-200">
                                Báo cáo chờ phân công/đánh giá: <span className="font-bold text-sky-600 dark:text-white">{loading ? '...' : stats.pendingReports}</span>
                            </p>
                            <p className="mt-1 text-xs text-gray-400 dark:text-sky-300">
                                Số liệu thống kê cập nhật vào{' '}
                                <span className="font-semibold text-sky-600 dark:text-white">
                                    {lastUpdated ? lastUpdated.toLocaleString('vi-VN') : '...'}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex-[1.5] grid grid-cols-1 gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {[
                                { title: 'Báo cáo TĐG', val: overviewStats.tdgReports, icon: ClipboardCheck },
                                { title: 'Báo cáo Tiêu chuẩn', val: overviewStats.standardReports, icon: FileText },
                                { title: 'Báo cáo Tiêu chí', val: overviewStats.criteriaReports, icon: List }
                            ].map((item, idx) => (
                                <div key={idx} className="bg-white dark:bg-gray-800 rounded-xl p-4 flex flex-col justify-between border border-sky-200 dark:border-white transition-all cursor-pointer group hover:border-sky-400">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                                            {item.title}
                                        </p>
                                        <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-gray-700 border border-sky-200 dark:border-gray-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                                            <item.icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                        </div>
                                    </div>
                                    <p className="mt-2 text-2xl font-extrabold text-sky-600 dark:text-sky-400">
                                        {loading ? '...' : item.val}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {[
                                { title: 'Báo cáo nháp', val: overviewStats.draftReports, icon: Clock },
                                { title: 'Báo cáo đã duyệt', val: overviewStats.approvedReports, icon: CheckCircle },
                                { title: 'Báo cáo đã đánh giá', val: overviewStats.evaluatedReports, icon: BarChart3 }
                            ].map((item, idx) => (
                                <div key={idx} className="bg-white dark:bg-gray-800 rounded-xl p-4 flex flex-col justify-between border border-sky-200 dark:border-white transition-all cursor-pointer group hover:border-sky-400">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                                            {item.title}
                                        </p>
                                        <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-gray-700 border border-sky-200 dark:border-gray-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                                            <item.icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                                        </div>
                                    </div>
                                    <p className="mt-2 text-2xl font-extrabold text-sky-600 dark:text-sky-400">
                                        {loading ? '...' : item.val}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <CustomDonutChart
                    title="Trạng thái Báo cáo"
                    data={chartData.reportStatus}
                    loading={loading}
                    icon={PieChart}
                />

                <CustomHorizontalBarChart
                    title="Tiến độ Nhiệm vụ"
                    data={chartData.taskStatus}
                    loading={loading}
                    icon={Target}
                />

                <CustomVerticalBarChart
                    title="Trạng thái Minh chứng"
                    data={chartData.evidenceStatus}
                    loading={loading}
                    icon={FileText}
                />

                <CustomVerticalBarChart
                    title="Phân loại Báo cáo"
                    data={chartData.reportType}
                    loading={loading}
                    icon={Layers}
                />
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-sky-900 dark:text-white flex items-center uppercase tracking-wide">
                        <FileText className="w-5 h-5 mr-2 text-sky-600 dark:text-sky-400" />
                        Báo cáo cần Duyệt/Phân công
                    </h3>
                    <button
                        onClick={() => router.push('/reports/reports')}
                        className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-200 hover:bg-sky-50 dark:hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 border border-transparent hover:border-sky-200"
                    >
                        Xem tất cả <ArrowRight className="w-3 h-3 inline ml-1" />
                    </button>
                </div>

                {loading ? (
                    <LoadingSkeleton count={3} />
                ) : pendingReports.length > 0 ? (
                    <div className="space-y-3">
                        {pendingReports.map((report) => (
                            <div
                                key={report._id}
                                className="flex items-center justify-between p-4 bg-sky-50/50 dark:bg-gray-700/50 rounded-xl border border-sky-100 dark:border-gray-600 hover:bg-sky-100/60 dark:hover:bg-gray-600 transition-colors cursor-pointer group"
                                onClick={() => router.push(`/reports/${report._id}`)}
                            >
                                <div className="flex items-center space-x-3 flex-1 min-w-0">
                                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-gray-600 flex items-center justify-center border border-sky-200 dark:border-gray-500 group-hover:scale-105 transition-transform">
                                        <List className="w-5 h-5 text-sky-600 dark:text-sky-400 flex-shrink-0" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-sky-900 dark:text-white truncate group-hover:text-sky-700 dark:group-hover:text-sky-300">
                                            {report.title || 'Báo cáo không có tiêu đề'}
                                        </p>
                                        <p className="text-xs text-sky-500 dark:text-gray-400 font-medium">{report.code}</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    {getStatusBadge(report.status)}
                                    <div className="w-8 h-8 rounded-full bg-white dark:bg-gray-600 flex items-center justify-center border border-sky-200 dark:border-gray-500 text-sky-400 group-hover:text-sky-600 group-hover:translate-x-1 transition-all">
                                        <ArrowRight className="w-4 h-4" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        icon={FileText}
                        title="Không có báo cáo chờ xử lý"
                        description="Tất cả báo cáo đã được chuyển sang giai đoạn đánh giá/duyệt"
                    />
                )}
            </div>
        </div>
    );
};

export default ManagerDashboard;