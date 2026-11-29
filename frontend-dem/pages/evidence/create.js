import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Loading from '../../components/common/Loading'

export default function AddEvidencePage() {
    const router = useRouter()

    useEffect(() => {
        if (!router.isReady) return
        const queryParams = new URLSearchParams()
        if (router.query) {
            Object.entries(router.query).forEach(([key, value]) => {
                if (value) queryParams.set(key, String(value))
            })
        }
        queryParams.set('openCreate', 'true')
        router.replace(`/evidence/evidence-management?${queryParams.toString()}`)
    }, [router.isReady, router.query])

    return <Loading fullScreen />
}