import React, { useEffect } from 'react';
import { signOut } from 'next-auth/react';
import { clearAuthStorage } from '../utils/authUtils';

const LogoutPage = () => {
    useEffect(() => {
        const performSsoLogout = async () => {
            // Clear all local and session storage
            clearAuthStorage();
            
            // Sign out of the NextAuth session without redirecting
            await signOut({ redirect: false });

            // Construct the Microsoft logout URL
            const tenantId = process.env.NEXT_PUBLIC_AZURE_AD_TENANT_ID || 'common';

            const postLogoutRedirectUri = `${window.location.origin}/login`;
            let logoutUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/logout?post_logout_redirect_uri=${encodeURIComponent(postLogoutRedirectUri)}`;
            logoutUrl += '&prompt=select_account';

            // Redirect to the Microsoft logout page
            window.location.href = logoutUrl;
        };

        performSsoLogout();
    }, []);

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            width: '100vw',
            backgroundColor: '#fff',
            flexDirection: 'column',
        }}>
            {/* Simple CSS loader */}
            <style jsx>{`
                .loader {
                    border: 8px solid #f3f3f3; /* Light grey */
                    border-top: 8px solid #3498db; /* Blue */
                    border-radius: 50%;
                    width: 60px;
                    height: 60px;
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
            <div className="loader"></div>
            <p style={{ marginTop: '20px', color: '#333', fontFamily: 'sans-serif' }}>
                Đang đăng xuất...
            </p>
        </div>
    );
};

export default LogoutPage;
