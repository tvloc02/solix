import axios from 'axios'
import { getLocalStorage, removeLocalStorage } from '../utils/helpers'
import toast from 'react-hot-toast'

const normalizeBaseUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return rawUrl
    const trimmed = rawUrl.replace(/\/+$/, '')
    if (trimmed.endsWith('/api')) return trimmed.slice(0, -4)
    return trimmed
}

const baseURL = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000')

export const api = axios.create({
    baseURL,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json'
    }
})

export const publicApi = axios.create({
    baseURL,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json'
    }
})

api.interceptors.request.use(
    (config) => {
        const token = getLocalStorage('token')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }

        const hasExplicitAcademicYearHeader = Boolean(
            config?.headers &&
            (config.headers['x-academic-year'] || config.headers['X-Academic-Year'] || config.headers['X-ACADEMIC-YEAR'])
        )

        const selectedYear = getLocalStorage('selected_academic_year')
        const selectedYearId = selectedYear?._id || selectedYear?.id
        let canSwitchYear = false
        try {
            const storedUserRole = getLocalStorage('userRole')
            const storedUser = getLocalStorage('user')
            const roles = Array.isArray(storedUser?.roles) ? storedUser.roles : (storedUserRole ? [storedUserRole] : [])
            const normalized = roles
                .filter(r => typeof r === 'string')
                .map(r => r.toLowerCase())
            canSwitchYear = normalized.includes('admin') || normalized.includes('manager')
        } catch {
            canSwitchYear = false
        }

        if (!hasExplicitAcademicYearHeader) {
            if (selectedYearId && canSwitchYear) {
                config.headers['x-academic-year'] = selectedYearId
            }
        }

        return config
    },
    (error) => {
        return Promise.reject(error)
    }
)

api.interceptors.response.use(
    (response) => {
        return response
    },
    (error) => {
        const status = error.response?.status
        const message = error.response?.data?.message

        if (status === 401) {
            if (message === 'Phiên đăng nhập đã thay đổi, vui lòng đăng nhập lại.') {
                toast(message || 'Phiên đăng nhập đã thay đổi, vui lòng đăng nhập lại.')
            }

            removeLocalStorage('token')
            removeLocalStorage('user')
            if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
                window.location.href = '/login'
            }
        }

        if (status === 403) {
            toast.error('Bạn không có quyền thực hiện hành động này')
        }

        if (status >= 500) {
            toast.error('Có lỗi xảy ra từ máy chủ. Vui lòng thử lại sau.')
        }

        return Promise.reject(error)
    }
)

publicApi.interceptors.response.use(
    (response) => {
        return response
    },
    (error) => {
        return Promise.reject(error)
    }
)

export default api
