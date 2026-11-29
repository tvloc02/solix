import { useEffect, lazy, Suspense } from 'react';
import { useRouter } from 'next/router';

import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import Layout from '../components/common/Layout';
import Loading from '../components/common/Loading';
import { useInitData } from "../contexts/useInitData";

const AdminDashboard = lazy(() => import('../components/dashboard/AdminDashboard'));
const ManagerDashboard = lazy(() => import('../components/dashboard/ManagerDashboard'));
const ReporterDashboard = lazy(() => import('../components/dashboard/ReporterDashboard'));

const ROLE_PRIORITY = ['admin', 'manager', 'evaluator', 'reporter'];

const breadcrumbItems = [
    { name: 'Tổng quan' }
];

export default function DashboardPage() {
    const { user, isLoading } = useAuth();
    const { state: appState } = useApp();
    const router = useRouter();
    useInitData(user);

    const activeProgramId = (router.query?.programId ? String(router.query.programId) : '') 
        || (appState?.selectedProgramId ? String(appState.selectedProgramId) : '');

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login');
        }
    }, [user, isLoading, router]);

    if (isLoading) {
        return <Loading fullScreen />;
    }

    if (!user) {
        return null;
    }

    const rolesArray = Array.isArray(user.roles)
        ? user.roles
        : (user.role ? [user.role] : []);

    const uniqueRoles = Array.from(new Set(rolesArray));
    const orderedRoles = ROLE_PRIORITY.filter(role => uniqueRoles.includes(role));

    const isEvaluator = Array.isArray(user?.roles) ? user.roles.includes('evaluator') : user?.role === 'evaluator';
    const isPureEvaluator = isEvaluator && !orderedRoles.includes('admin') && !orderedRoles.includes('manager') && !orderedRoles.includes('reporter');

    const renderDashboard = () => {
        if (!orderedRoles.length) {
            return (
                <div className="p-8 text-red-600 font-semibold">
                    Dashboard không tìm thấy cho vai trò hiện tại.
                </div>
            );
        }

        if (isPureEvaluator) {
            return null;
        }

        return (
            <>
                {orderedRoles.includes('admin') && <AdminDashboard programId={activeProgramId} />}
                {orderedRoles.includes('manager') && <ManagerDashboard programId={activeProgramId} />}
                {orderedRoles.includes('reporter') && <ReporterDashboard programId={activeProgramId} />}
            </>
        );
    };

    return (
        <Layout title="" breadcrumbItems={breadcrumbItems}>
            <div className="space-y-8">
                <Suspense fallback={
                    <div className="flex items-center justify-center min-h-[360px] py-12">
                        <Loading size="md" message="Đang tải dữ liệu dashboard" />
                    </div>
                }>
                    {renderDashboard()}
                </Suspense>
            </div>
        </Layout>
    );
}