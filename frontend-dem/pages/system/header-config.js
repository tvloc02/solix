import React from 'react'
import Head from 'next/head'
import GuideConfigManager from '../../components/guide/GuideConfigManager'

export default function HeaderConfigPage() {
    return (
        <>
            <Head>
                <title>Cấu hình HDSD - CMC University</title>
                <meta name="description" content="Trang quản lý và cấu hình hướng dẫn sử dụng hệ thống DEM" />
            </Head>
            <GuideConfigManager />
        </>
    )
}
