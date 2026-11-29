import { useState, useEffect } from 'react';

export default function useDarkMode() {
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        const checkDarkMode = () => {
            if (typeof window !== 'undefined') {
                const isDark = document.documentElement.classList.contains('dark');
                setIsDarkMode(isDark);
            }
        };

        checkDarkMode();

        const observer = new MutationObserver(checkDarkMode);
        if (typeof document !== 'undefined') {
            observer.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ['class'],
            });
        }

        return () => {
            if (typeof document !== 'undefined') {
                observer.disconnect();
            }
        };
    }, []);

    return isDarkMode;
}
