import { clearSelectedAcademicYear } from './academicYear';

/**
 * Clears all authentication-related data from browser storage.
 * This includes localStorage and sessionStorage.
 */
export const clearAuthStorage = () => {
    if (typeof window === 'undefined') return;

    // Clear local storage items
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    localStorage.removeItem('loginProvider');
    localStorage.removeItem('ssoEmail');
    localStorage.removeItem('loginTime');
    localStorage.removeItem('postLoginRedirect');

    // Clear session storage items
    sessionStorage.removeItem('sessionLogin');

    // Clear academic year selection
    try {
        clearSelectedAcademicYear();
    } catch (e) {
        console.error('Error clearing selected academic year on logout:', e);
    }
};
