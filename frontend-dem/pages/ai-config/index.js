import { useEffect } from 'react'
import { useRouter } from 'next/router'

export default function AiConfigIndex() {
    const router = useRouter()

    useEffect(() => {
        router.replace('/ai-config/models')
    }, [router])

    return null
}
