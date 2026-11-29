import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Loading from '../../components/common/Loading'

export default function CreateUserPage() {
    const router = useRouter()

    useEffect(() => {
        router.replace('/users/users?action=create')
    }, [router])

    return <Loading fullScreen message="Đang chuyển hướng đến danh sách người dùng..." />
}