import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster, ToastBar, toast } from 'react-hot-toast';
import { SessionProvider } from 'next-auth/react';
import { AuthProvider } from '../contexts/AuthContext';
import { AppProvider } from '../contexts/AppContext';
import { AcademicYearProvider } from '../utils/academicYear';
import Loading from '../components/common/Loading';
import ConfirmModalContainer from '../components/common/ConfirmModal';
import '../styles/globals.css';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 3,
            staleTime: 30 * 60 * 1000, // 30 phút - giữ data fresh lâu hơn
            cacheTime: 60 * 60 * 1000, // 60 phút - cache lâu hơn
            retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
        },
    },
});

const PUBLIC_PAGES = [
    '/',
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/logout',
];

function MyApp({ Component, pageProps: { session, ...pageProps } }) {
    const router = useRouter();
    const isPublicPage = PUBLIC_PAGES.includes(router.pathname);
    const isLogoutPage = router.pathname === '/logout';
    const [pageLoading, setPageLoading] = useState(false);

    useEffect(() => {
        let timer;
        const handleStart = (url) => {
            if (url !== router.asPath) {
                timer = setTimeout(() => setPageLoading(true), 250);
            }
        };
        const handleComplete = () => {
            clearTimeout(timer);
            setPageLoading(false);
        };
        const handleError = () => {
            clearTimeout(timer);
            setPageLoading(false);
        };

        router.events.on('routeChangeStart', handleStart);
        router.events.on('routeChangeComplete', handleComplete);
        router.events.on('routeChangeError', handleError);

        return () => {
            clearTimeout(timer);
            router.events.off('routeChangeStart', handleStart);
            router.events.off('routeChangeComplete', handleComplete);
            router.events.off('routeChangeError', handleError);
        };
    }, [router]);

    // Render the logout page standalone
    if (isLogoutPage) {
        return <Component {...pageProps} />;
    }

    return (
        <SessionProvider
            session={session}
            refetchInterval={0}
            refetchOnWindowFocus={false}
            refetchWhenOffline={false}
        >
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <AppProvider>
                        {isPublicPage ? (
                            <>
                                <Component {...pageProps} />
                                <Toaster
                                    position="top-right"
                                    containerStyle={{ zIndex: 11000 }}
                                    toastOptions={{
                                        duration: 3500,
                                        style: {
                                            background: '#363636',
                                            color: '#fff',
                                            cursor: 'pointer',
                                        },
                                        success: {
                                            duration: 3000,
                                            iconTheme: {
                                                primary: '#4ade80',
                                                secondary: '#fff',
                                            },
                                        },
                                        error: {
                                            duration: 3500,
                                            iconTheme: {
                                                primary: '#ef4444',
                                                secondary: '#fff',
                                            },
                                        },
                                    }}
                                >
                                    {(t) => (
                                        <ToastBar
                                            toast={t}
                                            style={{
                                                ...t.style,
                                                cursor: 'pointer',
                                            }}
                                        >
                                            {({ icon, message }) => (
                                                <div
                                                    onClick={() => toast.dismiss(t.id)}
                                                    className="flex items-center gap-2 cursor-pointer select-none"
                                                    title="Click để đóng thông báo"
                                                >
                                                    {icon}
                                                    {message}
                                                </div>
                                            )}
                                        </ToastBar>
                                    )}
                                </Toaster>
                            </>
                        ) : (
                            <AcademicYearProvider>
                                <Component {...pageProps} />
                                <Toaster
                                    position="top-right"
                                    containerStyle={{ zIndex: 11000 }}
                                    toastOptions={{
                                        duration: 3500,
                                        style: {
                                            background: '#363636',
                                            color: '#fff',
                                            cursor: 'pointer',
                                        },
                                        success: {
                                            duration: 3000,
                                            iconTheme: {
                                                primary: '#4ade80',
                                                secondary: '#fff',
                                            },
                                        },
                                        error: {
                                            duration: 3500,
                                            iconTheme: {
                                                primary: '#ef4444',
                                                secondary: '#fff',
                                            },
                                        },
                                    }}
                                >
                                    {(t) => (
                                        <ToastBar
                                            toast={t}
                                            style={{
                                                ...t.style,
                                                cursor: 'pointer',
                                            }}
                                        >
                                            {({ icon, message }) => (
                                                <div
                                                    onClick={() => toast.dismiss(t.id)}
                                                    className="flex items-center gap-2 cursor-pointer select-none"
                                                    title="Click để đóng thông báo"
                                                >
                                                    {icon}
                                                    {message}
                                                </div>
                                            )}
                                        </ToastBar>
                                    )}
                                </Toaster>
                            </AcademicYearProvider>
                        )}
                        <ConfirmModalContainer />
                        {pageLoading && (
                            <div className="fixed inset-0 z-[99999] bg-white/85 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
                                <Loading size="md" />
                            </div>
                        )}
                    </AppProvider>
                </AuthProvider>
            </QueryClientProvider>
        </SessionProvider>
    );
}

export default MyApp;