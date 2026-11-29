import { useEffect, useState } from 'react'
import api from '../services/api'

// Helper: Wrap API call với timeout
const withTimeout = (promise, ms = 10000) => {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), ms)
        )
    ])
}

export const useInitData = (user) => {
    const [data, setData] = useState({
        academicYears: [],
        programs: [],
        notifications: [],
    })
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!user) return

        const fetchInit = async () => {
            try {
                setLoading(true)
                
                // Fetch với timeout 8s mỗi request
                const [years, programs, notif] = await Promise.allSettled([
                    withTimeout(api.get('/api/academic-years/all'), 8000),
                    withTimeout(api.get('/api/programs'), 8000),
                    withTimeout(api.get('/api/notifications?page=1&limit=5'), 8000)
                ])

                // Extract data từ fulfilled promises, fallback empty array nếu rejected
                setData({
                    academicYears: years.status === 'fulfilled' ? (years.value?.data?.data || []) : [],
                    programs: programs.status === 'fulfilled' ? (programs.value?.data?.data || []) : [],
                    notifications: notif.status === 'fulfilled' ? (notif.value?.data?.data || []) : []
                })
            } catch (error) {
                console.error('Error fetching init data:', error)
                // Keep existing data on error
            } finally {
                setLoading(false)
            }
        }

        fetchInit()
    }, [user])

    return { ...data, loading }
}
