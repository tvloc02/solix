import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { debounce } from '../../utils/debounce'
import { useAuth } from '../../contexts/AuthContext'
import Layout from '../../components/common/Layout'
import Loading from '../../components/common/Loading'
import EvidenceManagement from '../../components/evidence/EvidenceManagement'
import { BookCopy, BookLock, FileText } from 'lucide-react'

export default function EvidenceManagementPage() {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (!isLoading && !user) {
            router.replace('/login')
        }
    }, [user, isLoading, router])

    const breadcrumbItems = [
        { name: 'Quản lý minh chứng', icon: BookLock }
    ]

    if (isLoading) {
        return <Loading fullScreen />
    }

    if (!user) {
        return null
    }

    return (
        <Layout
            title=""
            breadcrumbItems={breadcrumbItems}
        >
            <EvidenceManagement />
        </Layout>
    )
}