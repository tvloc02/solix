import { api } from '../apiClient'

export const authMethods = {
    // Đăng nhập tài khoản hệ thống (credentials)
    login: (credentials) => api.post('/api/authC/login', credentials),

    // Quên mật khẩu cho tài khoản hệ thống
    forgotPassword: (email) => api.post('/api/authC/forgot-password', { email }),
}
