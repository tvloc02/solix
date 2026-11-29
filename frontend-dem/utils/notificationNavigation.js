const buildReportListUrl = ({ reportId, programId, reportType }) => {
    if (!reportId) return ''

    const params = new URLSearchParams()
    if (programId) {
        params.set('programId', String(programId))
    }
    if (reportType) {
        params.set('type', String(reportType))
    }
    params.set('viewReportId', String(reportId))

    return `/reports/reports?${params.toString()}`
}

const extractReportRouteInfo = (notification) => {
    const rawUrl = typeof notification?.data?.url === 'string'
        ? notification.data.url.trim()
        : ''
    const metadata = notification?.data?.metadata || {}

    const reportId = notification?.data?.reportId
        || metadata.reportId
        || metadata.viewReportId
    const reportType = notification?.data?.reportType
        || metadata.reportType
        || metadata.type
    const programId = notification?.data?.programId
        || metadata.programId

    return {
        rawUrl,
        reportId: reportId ? String(reportId) : '',
        reportType: reportType ? String(reportType) : '',
        programId: programId ? String(programId) : ''
    }
}

export const resolveNotificationActionUrl = async (notification, apiMethods) => {
    const rawUrl = typeof notification?.data?.url === 'string'
        ? notification.data.url.trim()
        : ''

    if (rawUrl) {
        const taskMatch = rawUrl.match(/^\/tasks\/(.+)$/)
        if (taskMatch && taskMatch[1]) {
            return `/task/Task?taskId=${encodeURIComponent(taskMatch[1])}&action=writeReport`
        }
    }

    const reportInfo = extractReportRouteInfo(notification)
    const reportDetailMatch = reportInfo.rawUrl.match(/^\/reports\/([^/?#]+)$/)

    if (reportInfo.reportId && (reportInfo.programId || reportInfo.reportType)) {
        return buildReportListUrl(reportInfo)
    }

    if (reportDetailMatch && reportDetailMatch[1]) {
        const fallbackReportId = reportInfo.reportId || reportDetailMatch[1]

        try {
            const response = await apiMethods.reports.getById(fallbackReportId)
            const report = response?.data?.data || {}
            const resolvedProgramId = report?.programId?._id || report?.programId
            const resolvedType = report?.type

            return buildReportListUrl({
                reportId: fallbackReportId,
                programId: resolvedProgramId,
                reportType: resolvedType
            })
        } catch {
            return buildReportListUrl({ reportId: fallbackReportId })
        }
    }

    if (rawUrl) {
        return rawUrl
    }

    const metaTaskId = notification?.data?.metadata?.taskId
    if (metaTaskId) {
        return `/task/Task?taskId=${encodeURIComponent(String(metaTaskId))}&action=writeReport`
    }

    if (reportInfo.reportId) {
        return buildReportListUrl({ reportId: reportInfo.reportId })
    }

    return '/task/Task'
}
