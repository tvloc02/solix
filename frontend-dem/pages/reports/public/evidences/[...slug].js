import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Loading from '../../../../components/common/Loading'

export default function ReportsPublicEvidenceSlugRedirect() {
    const router = useRouter()
    const { slug } = router.query

    useEffect(() => {
        if (!router.isReady) return

        let identifier = ''
        if (Array.isArray(slug)) {
            identifier = slug.join('/')
        } else if (typeof slug === 'string') {
            identifier = slug
        }

        let clean = identifier.trim()
        const idMatch = clean.match(/^id[\s%20_./-]*([a-fA-F0-9]{24})$/i)
        if (idMatch && idMatch[1]) {
            clean = `id-${idMatch[1]}`
        }

        router.replace(`/public/evidences/${encodeURIComponent(clean)}`)
    }, [router.isReady, slug, router])

    return <Loading fullScreen message="Đang mở thông tin minh chứng..." />
}
