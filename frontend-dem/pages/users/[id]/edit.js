import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Loading from '../../../components/common/Loading'

export default function EditUserPage() {
    const router = useRouter()
    const { id } = router.query

    useEffect(() => {
        if (id) {
            router.replace(`/users/users?action=edit&id=${id}`)
        }
    }, [id, router])

    return <Loading fullScreen message="Đang chuyển hướng đến danh sách người dùng..." />
}