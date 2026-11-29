import { useSession, signIn, signOut } from 'next-auth/react';
import { useRouter } from 'next/router';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

/**
 * Custom Hook for SSO (Single Sign-On)
 * Quản lý SSO login/logout với NextAuth + Backend
 */
export const useSSO = () => {
    const { data: session, status } = useSession();
    const router = useRouter();
    const { syncSSOUser } = useAuth();

    const isAuthenticated = status === 'authenticated';
    const isLoading = status === 'loading';

    /**
     * Đăng nhập bằng Azure AD
     */
    const loginWithAzure = async (callbackUrl = '/dashboard') => {
        try {
            const result = await signIn('azure-ad', {
                callbackUrl,
                redirect: false
            });

            if (result?.error) {
                console.error('Azure login error:', result.error);
                toast.error(`Lỗi đăng nhập: ${result.error}`);
                return { success: false, error: result.error };
            }

            if (result?.ok) {
                console.log('✅ Azure login thành công');
                return { success: true };
            }

            return { success: false };
        } catch (error) {
            console.error('SSO login error:', error);
            toast.error('Lỗi khi đăng nhập SSO');
            return { success: false, error: error.message };
        }
    };

    /**
     * Đăng xuất
     */
    const logout = async () => {
        try {
            await signOut({ redirect: false });
            router.push('/logout');
        } catch (error) {
            console.error('Logout error:', error);
            toast.error('Lỗi khi đăng xuất');
        }
    };

    /**
     * Lấy thông tin user hiện tại
     */
    const getUser = () => {
        if (!session?.user) return null;
        return {
            email: session.user.email,
            name: session.user.name,
            image: session.user.image,
            id: session.user.id
        };
    };

    /**
     * Lấy Azure token
     */
    const getAzureToken = () => {
        return session?.accessToken || null;
    };

    /**
     * Kiểm tra xem user đã đăng nhập qua SSO chưa
     */
    const isSSO = () => {
        return isAuthenticated && session?.user?.email;
    };

    return {
        session,
        isAuthenticated,
        isLoading,
        user: getUser(),
        azureToken: getAzureToken(),
        isSSO: isSSO(),
        loginWithAzure,
        logout,
        syncSSOUser
    };
};

export default useSSO;
