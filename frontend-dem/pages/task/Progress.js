import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { apiMethods } from '../../services/api';
import TaskProgressModal from '../../components/task/TaskProgressModal';
import { useAuth } from '../../contexts/AuthContext';
import Layout from '../../components/common/Layout';
import Loading from '../../components/common/Loading';
import { FolderTree, Activity } from 'lucide-react';

export default function TaskProgressPage() {
  const router = useRouter();
  const { taskId } = router.query;
  const { user } = useAuth();
  
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTask = async () => {
      if (!taskId) return;
      
      try {
        setLoading(true);
        const response = await apiMethods.tasks.getById(taskId);
        
        if (response.data?.success) {
          setTask(response.data.data);
        } else {
          setError('Không tìm thấy thông tin công việc');
        }
      } catch (err) {
        console.error('Error fetching task:', err);
        setError('Đã xảy ra lỗi khi tải thông tin công việc');
      } finally {
        setLoading(false);
      }
    };

    fetchTask();
  }, [taskId]);

  const handleClose = () => {
    router.back();
  };

  const breadcrumbItems = [
    { name: 'Nhiệm vụ', href: '/tasks', icon: FolderTree },
    { name: 'Theo dõi tiến độ', icon: Activity }
  ];

  if (loading) {
    return (
      <Layout title="Đang tải..." breadcrumbItems={breadcrumbItems}>
        <div className="flex items-center justify-center h-[calc(100vh-140px)]">
          <Loading size="md" message="Đang tải thông tin nhiệm vụ" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Lỗi" breadcrumbItems={breadcrumbItems}>
        <div className="flex items-center justify-center h-[calc(100vh-100px)]">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-red-100 dark:border-red-900 px-6 py-4 max-w-lg w-full">
            <h2 className="text-red-600 dark:text-red-400 font-semibold mb-2">Lỗi</h2>
            <p className="text-gray-700 dark:text-gray-300 text-sm">{error}</p>
            <button 
                onClick={handleClose}
                className="mt-4 px-4 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
            >
                Quay lại
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  if (!task) {
    return (
      <Layout title="Không tìm thấy" breadcrumbItems={breadcrumbItems}>
        <div className="flex items-center justify-center h-[calc(100vh-100px)]">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-yellow-100 dark:border-yellow-900 px-6 py-4 max-w-lg w-full">
            <h2 className="text-yellow-700 dark:text-yellow-500 font-semibold mb-2">Không tìm thấy dữ liệu</h2>
            <p className="text-gray-700 dark:text-gray-300 text-sm">Không tìm thấy thông tin công việc.</p>
            <button 
                onClick={handleClose}
                className="mt-4 px-4 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
            >
                Quay lại
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={``} breadcrumbItems={breadcrumbItems}>
      <div className="space-y-6">
        <TaskProgressModal 
          task={task} 
          onClose={handleClose} 
          show={true}
          currentUserId={user?._id || user?.id}
        />
      </div>
    </Layout>
  );
}