import React from 'react'
import Head from 'next/head'
import UserGuideView from '../components/guide/UserGuideView'

export default function GuidePage() {
    return (
        <>
            <Head>
                <title>Hướng dẫn sử dụng hệ thống DEM - CMC University</title>
                <meta name="description" content="Tài liệu hướng dẫn sử dụng Hệ thống Quản lý minh chứng và Tự đánh giá (DEM) - CMC University" />
            </Head>
            <UserGuideView />
        </>
    )
}
