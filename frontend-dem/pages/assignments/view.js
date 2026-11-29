import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/common/Layout';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import { apiMethods } from '../../services/api';
import { Loader2, Calendar, User, FileText, MessageSquare, ExternalLink, Edit, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AssignmentViewPage() {
    const router = useRouter();
    const { id } = router.query;
    const { user, isLoading } = useAuth();

    useEffect(() => {
        if (isLoading) return
        if (!user) return

        const roles = Array.isArray(user?.roles) && user.roles.length
            ? user.roles
            : (user?.role ? [user.role] : [])

        if (roles.includes('evaluator')) {
            router.replace('/reports/reports')
        }
    }, [isLoading, user, router])

    const [assignment, setAssignment] = useState(null);
    const [loading, setLoading] = useState(true);

    const breadcrumbItems = [
        { name: 'Phân quyền', path: '/assignments/my-assignments' },
        { name: assignment?.reportId?.code || 'Chi tiết', path: router.asPath }
    ];

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login');
        }
    }, [user, isLoading, router]);

    useEffect(() => {
        if (id && user) {
            fetchAssignment();
        }
    }, [id, user]);

    const fetchAssignment = async () => {
        try {
            setLoading(true);
            const res = await apiMethods.assignments.getById(id);
            const assignmentData = res.data.data;
            setAssignment(assignmentData);
        } catch (error) {
            console.error('Fetch assignment error:', error);
            toast.error(error.response?.data?.message || 'Không thể tải phân quyền');
            if (error.response?.status === 403) {
                setTimeout(() => router.back(), 1000);
            }
        } finally {
            setLoading(false);
        }
    };

    if (isLoading || loading) {
        return (
            <Layout title="Chi tiết Phân quyền" breadcrumbItems={breadcrumbItems}>
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400 mx-auto mb-3" />
                        <p className="text-gray-600 dark:text-slate-400">Đang tải dữ liệu...</p>
                    </div>
                </div>
            </Layout>
        )
    }

    if (!assignment) {
        return (
            <Layout title="Chi tiết Phân quyền" breadcrumbItems={breadcrumbItems}>
                <div className="bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500 dark:border-red-500/50 p-6 rounded-lg">
                    <h3 className="text-red-800 dark:text-red-400 font-bold">Không tìm thấy</h3>
                    <p className="text-red-600 dark:text-red-300">Phân quyền này không tồn tại hoặc bạn không có quyền xem.</p>
                </div>
            </Layout>
        )
    }

    const normalizedRoles = Array.isArray(user?.roles) && user.roles.length
        ? user.roles
        : (user?.role ? [user.role] : [])
    const isManagerOrAdmin = normalizedRoles.includes('manager') || normalizedRoles.includes('admin');

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-6 max-w-4xl mx-auto">
                <PageHeader
                    title={`Phân quyền: ${assignment.reportId?.code || ''}`}
                    icon={FileText}
                    subtitle={assignment.reportId?.title}
                    actions={
                        <PageHeaderButton
                            variant="secondary"
                            icon={ArrowLeft}
                            label="Quay lại"
                            onClick={() => router.back()}
                        />
                    }
                />

                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border-l-4 border-blue-500 dark:border-blue-500 p-6 dark:border-t dark:border-r dark:border-b dark:border-white/40">
                    <p className="text-sm font-semibold text-gray-600 dark:text-slate-400 mb-2">Trạng thái hiện tại</p>
                    <div className="flex items-center justify-between">
                        <span className={`text-xl font-bold ${assignment.status === 'completed' ? 'text-green-600 dark:text-green-400' : assignment.status === 'overdue' ? 'text-red-600 dark:text-red-400' : 'text-blue-600 dark:text-blue-400'}`}>
                            {assignment.statusText || assignment.status}
                        </span>

                        {isManagerOrAdmin && assignment.status !== 'completed' && assignment.status !== 'cancelled' && (
                            <button
                                onClick={() => router.push(`/reports/assignments/${id}/edit`)}
                                className="px-4 py-2 bg-purple-600 dark:bg-purple-700 text-white rounded-lg hover:bg-purple-700 dark:hover:bg-purple-600 font-semibold flex items-center transition-all"
                            >
                                <Edit className='w-4 h-4 mr-2' /> Chỉnh sửa phân quyền
                            </button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <DetailCard icon={Calendar} title="Hạn chót" value={new Date(assignment.deadline).toLocaleDateString('vi-VN')} />
                    <DetailCard icon={FileText} title="Báo cáo" value={assignment.reportId?.title} link={`/reports/${assignment.reportId?._id}`}/>
                    <DetailCard icon={User} title="Người đánh giá" value={assignment.evaluatorId?.fullName} />
                    <DetailCard icon={User} title="Người phân công" value={assignment.assignedBy?.fullName} />
                </div>

                {assignment.assignmentNote && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg p-6 border-2 border-gray-100 dark:border-white/40">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100 mb-2 flex items-center">
                            <MessageSquare className="h-5 w-5 mr-2 text-blue-500 dark:text-blue-400" />
                            Ghi chú phân công
                        </h3>
                        <p className="text-gray-700 dark:text-slate-300 whitespace-pre-wrap">{assignment.assignmentNote}</p>
                    </div>
                )}
            </div>
        </Layout>
    );
}

const DetailCard = ({ icon: Icon, title, value, link }) => (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg p-6 border-2 border-gray-100 dark:border-white/40">
        <Icon className="h-6 w-6 text-gray-500 dark:text-slate-500 mb-3" />
        <p className="text-sm font-semibold text-gray-600 dark:text-slate-400">{title}</p>
        {link ? (
            <a href={link} className="text-lg font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center transition-colors">
                {value} <ExternalLink className='w-4 h-4 ml-2'/>
            </a>
        ) : (
            <p className="text-lg font-bold text-gray-900 dark:text-slate-100">{value}</p>
        )}
    </div>
);