const isDocker = process.env.FRONTEND_IN_DOCKER === 'true';
const BACKEND_BASE_URL = isDocker
    ? 'http://backend:5000'
    : 'http://localhost:5000';

const nextConfig = {
    reactStrictMode: true,
    images: {
        domains: ['images.unsplash.com', 'localhost'],
        unoptimized: true
    },
    async rewrites() {
        return [
            {
                source: '/api/auth/:path*',
                destination: '/api/auth/:path*',
            },
            {
                source: '/hybridaction/:path*',
                destination: '/api/hybridaction/:path*',
            },
            {
                source: '/api/:path*',
                // Local: proxy -> http://localhost:5000
                // Docker: proxy -> http://backend:5000
                destination: `${BACKEND_BASE_URL}/api/:path*`,
            },
        ]
    },
    async redirects() {
        return [
            {
                source: '/',
                destination: '/login',
                permanent: false,
            },
        ]
    },
    env: {
        CUSTOM_KEY: process.env.CUSTOM_KEY,
        NEXT_PUBLIC_AZURE_AD_TENANT_ID: process.env.AZURE_AD_TENANT_ID,
    },
}

module.exports = nextConfig