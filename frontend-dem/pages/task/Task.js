import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import TaskList from '../../components/task/TaskList'
import { getLocalStorage } from '../../utils/helpers'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import {FolderTree, CheckSquare} from "lucide-react";


export default function TasksPage() {
    const router = useRouter()
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const token = getLocalStorage('token')

        if (!token) {
            router.push('/login')
            return
        }
        setIsAuthenticated(true)
        setLoading(false)
    }, [router])

    const breadcrumbItems = [
        { name: 'Nhiệm vụ được giao', icon: CheckSquare }
    ]

    if (loading) {
        return <Loading fullScreen message="Đang tải nhiệm vụ được giao" />
    }

    if (!isAuthenticated) {
        return null
    }

    return (
        <Layout
            title=""
            breadcrumbItems={breadcrumbItems}
        >
            <TaskList mode="assigned" hideTabs />
        </Layout>
    )
}