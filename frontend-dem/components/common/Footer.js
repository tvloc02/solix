export default function Footer({ collapsed, isDesktop }) {
    return (
        <footer
            className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-white mt-auto transition-all duration-300"
            style={{
                width: '100%',
                position: 'relative'
            }}
        >
            <div className="py-6 px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-center">
                    {/* Logo + Text */}
                    <div className="flex items-center space-x-3">
                        <img
                            src="/images/CMC_logo_ver01.png"
                            alt="CMC University Logo"
                            className="h-8 w-auto object-contain flex-shrink-0"
                        />
                        <div>
                            <p 
                                className="text-sm font-bold"
                                style={{ color: 'rgb(1, 131, 254)' }}
                            >
                                CMC University
                            </p>
                            <p className="text-xs text-gray-600 dark:text-slate-400">
                                DEM – Hệ thống quản lý minh chứng
                            </p>
                        </div>
                    </div>

                    {/* Copyright */}
                    <div className="mt-4 md:mt-0 text-center md:text-right">
                        <p className="text-sm text-gray-600 dark:text-slate-400">
                            © 2025 CMC University. Made by Digital University PMU.
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
}