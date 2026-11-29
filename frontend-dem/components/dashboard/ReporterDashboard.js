import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import api, { apiMethods } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useApp } from '../../contexts/AppContext';
import {
    FileText, Target, Folder, Plus, Upload, CheckCircle, Edit,
    ArrowRight, ChevronLeft, ChevronRight, Calendar as CalendarIcon,
    BarChart3, PieChart, Clock, List, Loader2
} from 'lucide-react';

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

const TaskStatCard = ({ title, total, inProgress, completed, icon: Icon, loading }) => (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-sky-200 dark:border-white p-6 transition-all duration-300 group h-full relative overflow-hidden flex flex-col items-center text-center">
        <div className="relative z-10 w-full">
            {/* Header: Icon trước xong đến Tên, căn giữa */}
            <div className="flex flex-col items-center justify-center mb-6">
                <div className="p-4 rounded-2xl bg-sky-50 dark:bg-gray-700 transform group-hover:scale-105 transition-transform border border-sky-200 dark:border-gray-500 mb-3">
                    <Icon className="w-8 h-8 text-sky-600 dark:text-sky-400" strokeWidth={2.5} />
                </div>
                <div>
                    <p className="text-sm font-bold text-gray-500 dark:text-gray-300 uppercase tracking-wider mb-1">{title}</p>
                    {loading ? (
                        <div className="h-10 w-24 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse mx-auto"></div>
                    ) : (
                        <h3 className="text-4xl font-extrabold text-sky-900 dark:text-white">{total}</h3>
                    )}
                </div>
            </div>

            {/* Trạng thái */}
            <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="bg-sky-50 dark:bg-gray-700/50 rounded-xl p-3 border border-sky-100 dark:border-gray-600 flex flex-col items-center justify-center">
                    <div className="flex items-center gap-2 mb-1">
                        <Loader2 className="w-3.5 h-3.5 text-sky-600 animate-spin" />
                        <span className="text-xs font-bold text-sky-700 dark:text-sky-300 uppercase">Đang làm</span>
                    </div>
                    <span className="text-xl font-bold text-gray-800 dark:text-white">{loading ? '...' : inProgress}</span>
                </div>
                <div className="bg-sky-50 dark:bg-gray-700/50 rounded-xl p-3 border border-sky-100 dark:border-gray-600 flex flex-col items-center justify-center">
                    <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="w-3.5 h-3.5 text-sky-600" />
                        <span className="text-xs font-bold text-sky-700 dark:text-sky-300 uppercase">Hoàn thành</span>
                    </div>
                    <span className="text-xl font-bold text-gray-800 dark:text-white">{loading ? '...' : completed}</span>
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
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg shadow-blue-100/50 dark:shadow-none border border-blue-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    {title}
                </h3>
            </div>

            <div className="flex-1 min-h-[400px] flex flex-col justify-end pt-8 relative">
                {loading ? (
                    <LoadingSkeleton count={1} className="h-64" />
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
                                    <div className="w-full h-full flex items-end justify-around">
                                        {data.map((item, idx) => {
                                            const rawPercentage = (item.count / safeMax) * 100;
                                            const percentage = Math.max(rawPercentage, 2);

                                            return (
                                                <div key={idx} className="h-full flex flex-col justify-end items-center group w-full mx-4 relative">
                                                    <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-all z-20">
                                                        <div className="bg-blue-900 text-white text-xs py-1.5 px-3 rounded-lg shadow-lg font-bold">
                                                            {item.count}
                                                        </div>
                                                    </div>
                                                    <div
                                                        className="w-16 sm:w-24 rounded-t-xl shadow-md cursor-pointer hover:brightness-110 border-x border-t border-blue-300/50 relative overflow-hidden"
                                                        style={{
                                                            height: isVisible ? `${percentage}%` : '0%',
                                                            transition: `height 1000ms cubic-bezier(0.4, 0, 0.2, 1) ${idx * 100}ms`,
                                                            background: 'linear-gradient(to top, #ffffff 0%, #60a5fa 10%, #2563eb 50%, #1e40af 100%)'
                                                        }}
                                                    >
                                                        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                                    </div>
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
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg shadow-blue-100/50 dark:shadow-none border border-blue-200 dark:border-white p-6 flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                    <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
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

                                    // Use simple blue shades or specific colors if needed
                                    const colors = ['#1e40af', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];
                                    const color = colors[idx % colors.length];

                                    return (
                                        <path
                                            key={idx}
                                            d={pathData}
                                            fill={color}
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
                                <span className="text-3xl font-black text-blue-900 dark:text-white">{total}</span>
                                <span className="text-[10px] uppercase font-bold text-blue-400 dark:text-gray-400">Tổng số</span>
                            </div>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2 w-full text-xs">
                            {data.map((item, idx) => item.count > 0 && (
                                <div key={idx} className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 dark:bg-gray-700 rounded-lg border border-blue-100 dark:border-gray-600">
                                    <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: ['#1e40af', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'][idx % 6] }}></span>
                                    <span className="text-gray-700 dark:text-gray-300 font-medium">{item.name}</span>
                                    <span className="font-bold text-blue-900 dark:text-white ml-1">{item.count}</span>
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

const MonthPicker = ({ currentDate, onChange, onClose }) => {
    const [year, setYear] = useState(currentDate.getFullYear());
    const months = [
        'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
        'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
        'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];

    return (
        <div className="absolute top-12 right-0 z-50 bg-white dark:bg-gray-800 shadow-2xl rounded-2xl border border-blue-200 dark:border-white p-4 w-80 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4 bg-blue-50 dark:bg-gray-700 p-2 rounded-xl">
                <button onClick={() => setYear(year - 1)} className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded-lg text-blue-600 dark:text-white transition-all">
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-bold text-blue-900 dark:text-white text-lg">{year}</span>
                <button onClick={() => setYear(year + 1)} className="p-2 hover:bg-white dark:hover:bg-gray-600 rounded-lg text-blue-600 dark:text-white transition-all">
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
                {months.map((m, idx) => (
                    <button
                        key={idx}
                        onClick={() => {
                            onChange(new Date(year, idx, 1));
                            onClose();
                        }}
                        className={`text-sm py-2.5 rounded-xl font-medium transition-all ${
                            currentDate.getMonth() === idx && currentDate.getFullYear() === year
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'hover:bg-blue-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300'
                        }`}
                    >
                        {m}
                    </button>
                ))}
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex justify-center">
                <button onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">Đóng</button>
            </div>
        </div>
    );
};

const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
const isSameDay = (d1, d2) => d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
const formatDate = (date) => new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
const translateReportStatus = (status) => {
    if (!status) return '';
    const normalized = status.toString().toLowerCase().replace(/\s+/g, '_');
    switch (normalized) {
        case 'draft': return 'Nháp';
        case 'pending': return 'Chờ xử lý';
        case 'submitted': return 'Đã nộp';
        case 'approved': return 'Đã duyệt';
        case 'rejected': return 'Bị từ chối';
        case 'public': return 'Công khai';
        case 'published': return 'Công khai';
        case 'in_evaluation': return 'Đang thực hiện';
        case 'evaluated': return 'Đang thực hiện';
        case 'in_progress': return 'Đang thực hiện';
        case 'in_review': return 'Đang duyệt';
        case 'completed': return 'Hoàn thành';
        default: return status;
    }
};

const ReporterDashboard = ({ programId: propProgramId }) => {
    const router = useRouter();
    const { user } = useAuth();
    const { state: appState } = useApp();
    const programId = propProgramId !== undefined 
        ? propProgramId 
        : ((router.query?.programId ? String(router.query.programId) : '') || (appState?.selectedProgramId ? String(appState.selectedProgramId) : ''));

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalEvidences: 0,
        createdTotal: 0,
        createdInProgress: 0,
        createdCompleted: 0,
        assignedTotal: 0,
        assignedInProgress: 0,
        assignedCompleted: 0,
    });
    const [reportStatusData, setReportStatusData] = useState([]);
    const [programResultData, setProgramResultData] = useState([]);

    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [showMonthPicker, setShowMonthPicker] = useState(false);

    const [myTasks, setMyTasks] = useState([]);
    const [myReports, setMyReports] = useState([]);
    const [recentEvidences, setRecentEvidences] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            fetchDashboardData();
        }
    }, [programId]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError(null);

            const params = {};
            if (programId) params.programId = programId;

            const statsResult = await api.get('/api/dashboard/reporter/stats', { params });
            const data = statsResult?.data?.data || {};

            const normalizeStats = (rawStats) => {
                const entries = Object.entries(rawStats || {});
                return entries.reduce((acc, [k, v]) => {
                    const key = String(k || '').toLowerCase().trim();
                    const num = Number(v || 0);
                    if (!key) return acc;
                    acc[key] = (acc[key] || 0) + (Number.isFinite(num) ? num : 0);
                    return acc;
                }, {});
            };

            const rawReportStatusStats = normalizeStats(data.myReportStatusStats);
            const sumKeys = (keys) => keys.reduce((sum, k) => sum + (rawReportStatusStats[k] || 0), 0);

            // Map backend Report.status (draft/public/rejected/approved/in_evaluation/evaluated/submitted)
            // into 6 buckets required by the dashboard UI.
            const REPORT_STATUS_GROUPS = [
                { key: 'draft', label: 'Nháp', from: ['draft'] },
                { key: 'in_progress', label: 'Đang thực hiện', from: ['in_progress', 'in_evaluation', 'evaluated'] },
                { key: 'submitted', label: 'Đã nộp', from: ['submitted', 'pending', 'in_review'] },
                { key: 'approved', label: 'Đã duyệt', from: ['approved'] },
                { key: 'public', label: 'Công khai', from: ['public', 'published'] },
                { key: 'rejected', label: 'Bị từ chối', from: ['rejected'] },
            ];

            setReportStatusData(
                REPORT_STATUS_GROUPS.map((g) => ({
                    name: g.label,
                    count: sumKeys(g.from),
                    key_EN: g.key,
                }))
            );

            const taskParams = {};
            if (programId) taskParams.programId = programId;

            const [createdTasksRes, assignedTasksRes] = await Promise.all([
                apiMethods.tasks.getCreatedTasks(taskParams),
                apiMethods.tasks.getAssignedTasks(taskParams),
            ]);

            const createdData = createdTasksRes?.data?.data || [];
            const assignedData = assignedTasksRes?.data?.data || [];

            const countTaskStatuses = (tasks) => {
                let total = tasks.length;
                let inProgress = 0;
                let completed = 0;
                tasks.forEach(t => {
                    const status = (t.status || '').toString().toLowerCase();
                    if (status === 'completed' || status === 'approved') completed += 1;
                    else inProgress += 1;
                });
                return { total, inProgress, completed };
            };

            const createdStats = countTaskStatuses(createdData);
            const assignedStats = countTaskStatuses(assignedData);

            setStats({
                totalEvidences: data.totalEvidences || 0,
                createdTotal: createdStats.total,
                createdInProgress: createdStats.inProgress,
                createdCompleted: createdStats.completed,
                assignedTotal: assignedStats.total,
                assignedInProgress: assignedStats.inProgress,
                assignedCompleted: assignedStats.completed,
            });

            setRecentEvidences(data.recentEvidences || []);
            setMyTasks(assignedData);

            const reportsResult = await api.get('/api/reports', {
                params: {
                    sortOrder: 'desc',
                    createdBy: user?._id,
                }
            });
            const allReports = reportsResult?.data?.data?.reports || [];
            setMyReports(allReports.slice(0, 5));

            const buckets = { pass: 0, conditional: 0, fail: 0 };
            allReports.forEach((r) => {
                const raw = r?.evaluationSummary?.programResult || r?.programResult || r?.evaluationResult;
                const pr = String(raw || '').toLowerCase();
                if (pr === 'pass') buckets.pass += 1;
                else if (pr === 'conditional') buckets.conditional += 1;
                else if (pr === 'fail') buckets.fail += 1;
            });

            setProgramResultData([
                { name: 'Đạt', count: buckets.pass },
                { name: 'Đạt có điều kiện', count: buckets.conditional },
                { name: 'Không đạt', count: buckets.fail },
            ]);

        } catch (err) {
            console.error('Error fetching dashboard data:', err);
            setError('Không thể tải dữ liệu dashboard. Vui lòng kiểm tra kết nối.');
        } finally {
            setLoading(false);
        }
    };

    const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    const handleDateClick = (day) => setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));

    const tasksForSelectedDate = myTasks.filter(task => {
        if (!task.dueDate) return false;
        return isSameDay(new Date(task.dueDate), selectedDate);
    });

    const renderCalendarDays = () => {
        const daysInMonth = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        const days = [];

        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-10 w-full"></div>);
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const dateToCheck = new Date(currentDate.getFullYear(), currentDate.getMonth(), i);
            const hasTask = myTasks.some(task => task.dueDate && isSameDay(new Date(task.dueDate), dateToCheck));
            const isSelected = isSameDay(dateToCheck, selectedDate);
            const isToday = isSameDay(dateToCheck, new Date());

            days.push(
                <div key={i} className="w-full h-10 flex items-center justify-center p-1">
                    <div
                        onClick={() => handleDateClick(i)}
                        className={`
                            h-9 w-9 flex flex-col items-center justify-center rounded-xl cursor-pointer transition-all duration-200 relative group
                            ${isSelected
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-300 scale-105'
                            : 'hover:bg-blue-50 hover:text-blue-600 text-gray-700 dark:text-gray-300 dark:hover:bg-gray-700'
                        }
                            ${isToday && !isSelected ? 'border-2 border-blue-600 font-bold text-blue-600' : ''}
                        `}
                    >
                        <span className="text-xs sm:text-sm z-10 leading-none">{i}</span>
                        {hasTask && (
                            <span className={`absolute -bottom-1 w-1.5 h-1.5 rounded-full z-10 transition-colors ${isSelected ? 'bg-white' : 'bg-red-500'}`}></span>
                        )}
                    </div>
                </div>
            );
        }

        return days;
    };

    return (
        <div className="space-y-8 p-0 w-full animate-in fade-in duration-500">
            {error && (
                <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full" /> {error}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TaskStatCard
                    title="Nhiệm vụ đã giao"
                    total={stats.createdTotal}
                    inProgress={stats.createdInProgress}
                    completed={stats.createdCompleted}
                    icon={Target}
                    loading={loading}
                />
                <TaskStatCard
                    title="Nhiệm vụ được giao"
                    total={stats.assignedTotal}
                    inProgress={stats.assignedInProgress}
                    completed={stats.assignedCompleted}
                    icon={CheckCircle}
                    loading={loading}
                />
            </div>

            <div className="grid grid-cols-1 gap-6">
                <div className="w-full">
                    <CustomVerticalBarChart
                        title="Thống kê trạng thái báo cáo"
                        data={reportStatusData}
                        loading={loading}
                        icon={BarChart3}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
                <div className="xl:col-span-2 flex flex-col gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-blue-200 dark:border-white shadow-lg shadow-blue-100/50 dark:shadow-none overflow-hidden flex flex-col h-full min-h-[600px]">
                        <div className="p-6 border-b border-blue-100 dark:border-gray-700 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-blue-900 dark:text-white flex items-center gap-3">
                                <div className="p-2 bg-blue-50 dark:bg-gray-700 rounded-lg text-blue-600 dark:text-blue-400">
                                    <CalendarIcon className="w-5 h-5" />
                                </div>
                                Lịch Nhiệm Vụ
                            </h3>

                            <div className="flex items-center gap-2">
                                <button onClick={prevMonth} className="p-2 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-all text-gray-600 dark:text-gray-300">
                                    <ChevronLeft className="w-4 h-4" />
                                </button>

                                <div className="relative">
                                    <button
                                        onClick={() => setShowMonthPicker(!showMonthPicker)}
                                        className="text-sm font-bold text-blue-800 dark:text-white px-4 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-gray-700 transition-all select-none min-w-[140px] text-center"
                                    >
                                        Tháng {currentDate.getMonth() + 1}, {currentDate.getFullYear()}
                                    </button>

                                    {showMonthPicker && (
                                        <>
                                            <div className="fixed inset-0 z-40" onClick={() => setShowMonthPicker(false)}></div>
                                            <MonthPicker
                                                currentDate={currentDate}
                                                onChange={setCurrentDate}
                                                onClose={() => setShowMonthPicker(false)}
                                            />
                                        </>
                                    )}
                                </div>

                                <button onClick={nextMonth} className="p-2 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-all text-gray-600 dark:text-gray-300">
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 flex-shrink-0">
                            <div className="grid grid-cols-7 mb-4 gap-2">
                                {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((day, idx) => (
                                    <div
                                        key={day}
                                        className={`
                                            h-10 flex items-center justify-center text-xs font-bold uppercase rounded-lg
                                            ${idx === 0 || idx === 6 ? 'bg-blue-50/60 dark:bg-gray-700/60 text-blue-600 dark:text-blue-300' : 'bg-gray-50 dark:bg-gray-700/30 text-gray-600 dark:text-gray-400'}
                                        `}
                                    >
                                        {day}
                                    </div>
                                ))}
                            </div>

                            <div className="grid grid-cols-7 gap-2">
                                {loading ? <LoadingSkeleton count={1} className="h-64 col-span-7" /> : renderCalendarDays()}
                            </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 border-t border-blue-100 dark:border-gray-700 flex-1 flex flex-col">
                            <div className="flex items-center justify-between mb-5">
                                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-300 uppercase tracking-wide flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
                                    Nhiệm vụ ngày {formatDate(selectedDate)}
                                </h4>
                                <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                                    {tasksForSelectedDate.length} nhiệm vụ
                                </span>
                            </div>

                            {loading ? (
                                <LoadingSkeleton count={2} />
                            ) : tasksForSelectedDate.length > 0 ? (
                                <div className="space-y-3 overflow-y-auto pr-2 max-h-[400px] custom-scrollbar">
                                    {tasksForSelectedDate.map(task => {
                                        const isCompleted = task.status === 'completed' || task.status === 'approved';
                                        const isRejected = task.status === 'rejected';
                                        const dueDate = task.dueDate ? new Date(task.dueDate) : null;
                                        const isOverdue = dueDate && dueDate < new Date() && !isCompleted;

                                        return (
                                            <div key={task._id}
                                                 onClick={() => router.push('/task/Task')}
                                                 className={`
                                                    bg-white dark:bg-gray-700 p-4 rounded-xl border transition-all cursor-pointer group relative overflow-hidden
                                                    ${isCompleted
                                                     ? 'border-green-200 dark:border-green-800 hover:border-green-300'
                                                     : isRejected
                                                         ? 'border-red-200 dark:border-red-800 hover:border-red-300'
                                                         : isOverdue
                                                             ? 'border-orange-200 dark:border-orange-800 hover:border-orange-300'
                                                             : 'border-blue-200 dark:border-blue-800 hover:border-blue-300'
                                                 }
                                                 `}
                                            >
                                                <div className="flex items-start gap-4">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span className="text-[10px] font-mono font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-600 px-2 py-1 rounded">
                                                                {task.taskCode}
                                                            </span>
                                                            <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wide ${
                                                                isCompleted ? 'bg-green-100 text-green-700' :
                                                                    isRejected ? 'bg-red-100 text-red-700' :
                                                                        isOverdue ? 'bg-orange-100 text-orange-700' :
                                                                            'bg-blue-100 text-blue-700'
                                                            }`}>
                                                                {translateReportStatus(task.status)}
                                                            </span>
                                                        </div>
                                                        <p className="font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors text-sm mb-2">
                                                            {task.description}
                                                        </p>
                                                        <div className="flex items-center text-xs text-gray-600 dark:text-gray-400 gap-4">
                                                            <div className="flex items-center gap-1">
                                                                <Clock className="w-3 h-3" />
                                                                <span>{formatDate(new Date(task.createdAt))}</span>
                                                            </div>
                                                            {dueDate && (
                                                                <div className={`flex items-center gap-1 font-medium ${isOverdue ? 'text-orange-600' : ''}`}>
                                                                    <CalendarIcon className={`w-3 h-3 ${isOverdue ? 'text-orange-500' : ''}`} />
                                                                    <span>Hạn: {formatDate(dueDate)}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 opacity-70">
                                    <div className="bg-blue-50 dark:bg-gray-700 w-20 h-20 rounded-full flex items-center justify-center mb-4 border border-dashed border-blue-200 dark:border-gray-600">
                                        <CalendarIcon className="w-8 h-8 text-blue-300 dark:text-gray-400" />
                                    </div>
                                    <p className="text-gray-900 dark:text-white font-semibold text-sm">Trống lịch</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Không có nhiệm vụ nào cho ngày này</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="xl:col-span-1 flex flex-col gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-blue-200 dark:border-white shadow-lg shadow-blue-100/50 dark:shadow-none h-full flex flex-col min-h-[600px]">
                        <div className="p-5 border-b border-blue-100 dark:border-gray-700 flex items-center justify-between rounded-t-2xl">
                            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                Báo Cáo Gần Đây
                            </h3>
                            <button
                                onClick={() => router.push('/reports/reports')}
                                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 hover:bg-blue-50 dark:hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-all"
                            >
                                Xem tất cả
                            </button>
                        </div>

                        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
                            {loading ? (
                                <LoadingSkeleton count={4} />
                            ) : myReports.length > 0 ? (
                                <div className="space-y-4">
                                    {myReports.map((report) => (
                                        <div
                                            key={report._id}
                                            className="group relative p-5 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer bg-white dark:bg-gray-800 overflow-hidden"
                                            onClick={() => router.push(`/reports/reports?viewReportId=${report._id}`)}
                                        >
                                            <div className="absolute top-0 right-0 p-3">
                                                <span className={`text-[10px] uppercase font-bold px-3 py-1 rounded-full border ${
                                                    report.status === 'approved' ? 'bg-green-50 text-green-700 border-green-100' :
                                                        report.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                                                            report.status === 'public' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                                                                report.status === 'submitted' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                                                    'bg-gray-50 text-gray-600 border-gray-200'
                                                }`}>
                                                    {translateReportStatus(report.status)}
                                                </span>
                                            </div>

                                            <div className="flex flex-col h-full">
                                                <div className="mb-3">
                                                    <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest block mb-1">Mã báo cáo</span>
                                                    <span className="text-xs font-mono font-bold text-gray-900 dark:text-white bg-blue-50 dark:bg-gray-700 px-2 py-1 rounded-lg">
                                                        {report.code}
                                                    </span>
                                                </div>

                                                <h4 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors line-clamp-2 mb-4 leading-relaxed pr-16">
                                                    {report.title}
                                                </h4>

                                                <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-50 dark:border-gray-700/50">
                                                    <div className="flex items-center gap-4">
                                                        <div className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400 font-medium">
                                                            <Clock className="w-3.5 h-3.5 text-blue-400" />
                                                            {new Date(report.createdAt).toLocaleDateString('vi-VN')}
                                                        </div>
                                                    </div>
                                                    <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-gray-700 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white shadow-sm transition-all duration-300">
                                                        <ArrowRight className="w-4 h-4" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <EmptyState
                                    icon={FileText}
                                    title="Chưa có báo cáo"
                                    description="Bạn chưa viết báo cáo nào"
                                />
                            )}
                        </div>
                        <div className="p-4 border-t border-blue-100 dark:border-gray-700 bg-blue-50/50 dark:bg-gray-700/30 rounded-b-2xl">
                            <button
                                onClick={() => router.push('/reports/create')}
                                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-200 dark:shadow-none transition-all flex items-center justify-center gap-2 group"
                            >
                                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                                Viết báo cáo mới
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReporterDashboard;