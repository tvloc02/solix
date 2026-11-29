import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Loading from '../../../../components/common/Loading'

export default function ReportsPublicEvidenceCodeRedirect() {
    const router = useRouter()
    const { code } = router.query

    useEffect(() => {
        if (!router.isReady) return

        let clean = String(code || '').trim()
        const idMatch = clean.match(/^id[\s%20_./-]*([a-fA-F0-9]{24})$/i)
        if (idMatch && idMatch[1]) {
            clean = `id-${idMatch[1]}`
        }

        router.replace(`/public/evidences/${encodeURIComponent(clean)}`)
    }, [router.isReady, code, router])

    return <Loading fullScreen message="Đang mở thông tin minh chứng..." />
}
