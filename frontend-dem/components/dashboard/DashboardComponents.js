import React from 'react';
import { Users, FileText, Clock, BarChart, Plus, CheckCircle, AlertCircle, Target, Loader2, List, ClipboardCheck, Activity, Calendar, Award, Edit, BookOpen, TrendingUp, Search, Download, Eye, ArrowRight, Upload } from 'lucide-react';
import {
    BarChart as RechartsBarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line,
} from 'recharts';

const CustomTooltip = ({ active, payload, label, title }) => {
    if (active && payload && payload.length) {
        const name = label || (payload[0].payload.name || 'Dữ liệu'); 
        const value = payload[0].value;
        
        return (
            <div className="p-3 bg-white border border-gray-300 rounded-lg shadow-xl text-sm">
                <p className="font-semibold text-gray-900 mb-1">{name}</p>
                <p className="text-gray-700">
                    {title}: <span className="font-bold text-indigo-600">{value}</span>
                </p>
            </div>
        );
    }

    return null;
};

const CustomLegend = (props) => {
    const { payload } = props;
    const entry = payload && payload.length > 0 ? payload[0] : null;

    if (!entry) return null;
    const chartName = entry.value; 

    return (
        <ul className="flex justify-center pt-2 text-sm text-gray-600">
            <li className="flex items-center space-x-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                <span>{chartName}</span>
            </li>
        </ul>
    );
};

const ChartCard = ({
    title,
    data = [],
    type,
    dataKey,
    nameKey,
    loading,
    colors = ['#2563EB', '#10B981', '#F59E0B', '#6366F1', '#EF4444', '#6B7280'],
}) => {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-white p-5 h-96 flex flex-col">
            <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center justify-between">
                <span>{title}</span>
            </h3>

            {loading ? (
                <div className="flex flex-1 items-center justify-center">
                    <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                </div>
            ) : !data || data.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-gray-500 text-sm">
                    <AlertCircle className="w-5 h-5 mr-2" />
                    Không có dữ liệu hiển thị.
                </div>
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                    {type === 'bar' && (
                        <RechartsBarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                            <XAxis dataKey={nameKey} stroke="#6B7280" tick={{ fontSize: 11 }} />
                            <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} />
                            <Tooltip content={<CustomTooltip title={title} />} />
                            <Legend content={<CustomLegend />} wrapperStyle={{ paddingTop: '8px' }} />
                            <Bar
                                dataKey={dataKey}
                                name={title}
                                fill={colors[0]}
                                radius={[12, 12, 0, 0]}
                                maxBarSize={60}
                            />
                        </RechartsBarChart>
                    )}

                    {type === 'pie' && (() => {
                        const originalData = data || [];

                        const pieData = originalData.filter((item) => {
                            const v = item[dataKey];
                            return typeof v === 'number' && v > 0;
                        });

                        const legendPayload = originalData.map((item, index) => ({
                            value: item[nameKey],
                            color: colors[index % colors.length],
                            type: 'square',
                            id: item.key_EN || item[nameKey] || index,
                        }));

                        return (
                            <PieChart>
                                {pieData.length > 0 && (
                                    <Pie
                                        data={pieData}
                                        cx="40%"
                                        cy="50%"
                                        outerRadius={95}
                                        innerRadius={0}
                                        paddingAngle={0}
                                        dataKey={dataKey}
                                        nameKey={nameKey}
                                        labelLine={false}
                                        label={({ name, value }) => `${name}: ${value}`}
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                                        ))}
                                    </Pie>
                                )}
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '8px',
                                        border: '1px solid #E5E7EB',
                                        fontSize: '12px',
                                    }}
                                />
                                <Legend
                                    layout="vertical"
                                    align="right"
                                    verticalAlign="middle"
                                    payload={legendPayload}
                                    wrapperStyle={{ paddingLeft: 16 }}
                                />
                            </PieChart>
                        );
                    })()}

                    {type === 'line' && (
                        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                            <XAxis dataKey={nameKey} stroke="#6B7280" tick={{ fontSize: 11 }} />
                            <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: '8px',
                                    border: '1px solid #E5E7EB',
                                    fontSize: '12px',
                                }}
                            />
                            <Legend wrapperStyle={{ paddingTop: '8px' }} />
                            <Line
                                type="monotone"
                                dataKey={dataKey}
                                stroke={colors[0]}
                                strokeWidth={3}
                                dot={{ stroke: colors[0], strokeWidth: 2, r: 4, fill: '#fff' }}
                                activeDot={{ r: 6 }}
                            />
                        </LineChart>
                    )}
                </ResponsiveContainer>
            )}
        </div>
    );
};

const StatCard = ({ title, value, icon: Icon, color, loading }) => {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg p-6 border-l-4 border-indigo-500 transform hover:scale-[1.02] transition-transform duration-300 border border-transparent dark:border-white">
            <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <p className="text-sm font-medium text-gray-500 uppercase">{title}</p>
                    {loading ? (
                        <div className="h-8 bg-gray-200 rounded w-24 mt-2 animate-pulse"></div>
                    ) : (
                        <p className="text-3xl font-extrabold text-gray-900 mt-1">{value}</p>
                    )}
                </div>
                <div className={`p-3 rounded-full ${color}/10`}>
                    <Icon className={`w-8 h-8 ${color}/70`} strokeWidth={2.5} />
                </div>
            </div>
        </div>
    );
};

const QuickAction = ({ title, description, icon: Icon, color, href, onClick }) => {

    const isExternal = href && (href.startsWith('http') || href.startsWith('mailto'));

    const content = (
        <div className="bg-white dark:bg-slate-900 rounded-2xl transition-all duration-300 p-6 cursor-pointer group border border-sky-200 dark:border-white hover:border-sky-400">
            <div className="flex items-start space-x-4">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 border border-sky-300 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
                    <Icon className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-sky-600 transition-colors mb-1">{title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
                </div>
            </div>
        </div>
    );

    if (href && !isExternal) {
        return <a href={href} className="block w-full h-full">{content}</a>;
    }

    return (
        <div onClick={onClick} className="block w-full h-full">
            {content}
        </div>
    );
};

const LoadingSkeleton = ({ count = 4 }) => (
    <div className="space-y-4">
        {[...Array(count)].map((_, index) => (
            <div key={index} className="flex space-x-4 animate-pulse">
                <div className="h-4 w-4 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
            </div>
        ))}
    </div>
);

const EmptyState = ({ icon: Icon, title, description }) => (
    <div className="text-center p-8 border-2 border-dashed border-gray-300 rounded-xl text-gray-500">
        <Icon className="w-8 h-8 mx-auto mb-3" />
        <p className="font-semibold text-lg">{title}</p>
        <p className="text-sm">{description}</p>
    </div>
);

const ActivityItem = ({ action, user, time, type, severity }) => {
    const typeConfig = {
        task_create: { icon: Plus, color: 'text-green-600', bg: 'bg-green-100' },
        report_update: { icon: FileText, color: 'text-blue-600', bg: 'bg-blue-100' },
        report_approve: { icon: CheckCircle, color: 'text-indigo-600', bg: 'bg-indigo-100' },
        user_login: { icon: Users, color: 'text-purple-600', bg: 'bg-purple-100' },
        default: { icon: List, color: 'text-gray-600', bg: 'bg-gray-100' },
    };

    const config = typeConfig[type] || typeConfig.default;

    return (
        <div className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg bg-white hover:shadow-sm transition-all">
            <div className={`p-2 rounded-full ${config.bg} flex-shrink-0`}>
                <config.icon className={`w-4 h-4 ${config.color}`} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 font-medium truncate">{action}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                    <span className="font-semibold">{user}</span> • {time}
                </p>
            </div>
        </div>
    );
};


export { StatCard, QuickAction, LoadingSkeleton, EmptyState, ChartCard, ActivityItem };