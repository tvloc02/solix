import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
    return (
        <Html lang="vi">
            <Head>
                <meta name="description" content="Hệ thống quản lý minh chứng - DEM" />
                <link
                    rel="icon"
                    type="image/x-icon"
                    href="/images/loc.ico?v=2"
                    sizes="32x24"
                />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
                    rel="stylesheet"
                />
            </Head>
            <body>
            <Main />
            <div id="portal-root"></div>
            <NextScript />
            </body>
        </Html>
    )
}