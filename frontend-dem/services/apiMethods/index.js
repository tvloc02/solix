export { authMethods } from './auth'
export { academicYearsMethods } from './academicYears'
export { academicYearSubCyclesMethods } from './academicYearSubCycles'
export { usersMethods } from './users'
export { permissionsMethods } from './permissions'
export { programsMethods } from './programs'
export { programCyclesMethods } from './programCycles'
export { programSubCyclesMethods } from './programSubCycles'
export { standardsMethods } from './standards'
export { criteriaMethods } from './criteria'
export { tasksMethods } from './tasks'
export { evidencesMethods } from './evidences'
export { filesMethods } from './files'
export { documentsMethods } from './documents'
export { reportsMethods } from './reports'
export { reportTemplatesMethods } from './reportTemplates'
export { assignmentsMethods } from './assignments'
export { notificationsMethods } from './notifications'
export { activityLogsMethods } from './activityLogs'
export { systemMethods } from './system'
export { userGroupsMethods } from './userGroups'
export { publicEvidenceMethods } from './publicEvidence'
export { aiChatMethods } from './aiChat'
export { aiProvidersMethods } from './aiProviders'
export { criteriaAiMethods } from './criteriaAi'

import { authMethods } from './auth'
import { academicYearsMethods } from './academicYears'
import { academicYearSubCyclesMethods } from './academicYearSubCycles'
import { usersMethods } from './users'
import { permissionsMethods } from './permissions'
import { programsMethods } from './programs'
import { programCyclesMethods } from './programCycles'
import { programSubCyclesMethods } from './programSubCycles'
import { standardsMethods } from './standards'
import { criteriaMethods } from './criteria'
import { tasksMethods } from './tasks'
import { evidencesMethods } from './evidences'
import { filesMethods } from './files'
import { documentsMethods } from './documents'
import { reportsMethods } from './reports'
import { reportTemplatesMethods } from './reportTemplates'
import { assignmentsMethods } from './assignments'
import { notificationsMethods } from './notifications'
import { activityLogsMethods } from './activityLogs'
import { systemMethods } from './system'
import { userGroupsMethods } from './userGroups'
import { publicEvidenceMethods } from './publicEvidence'
import { aiChatMethods } from './aiChat'
import { aiProvidersMethods } from './aiProviders'
import { criteriaAiMethods } from './criteriaAi'

export const apiMethods = {
    auth: authMethods,
    academicYears: academicYearsMethods,
    academicYearSubCycles: academicYearSubCyclesMethods,
    users: usersMethods,
    permissions: permissionsMethods,
    programs: programsMethods,
    programCycles: programCyclesMethods,
    programSubCycles: programSubCyclesMethods,
    standards: standardsMethods,
    criteria: criteriaMethods,
    tasks: tasksMethods,
    evidences: evidencesMethods,
    files: filesMethods,
    documents: documentsMethods,
    reports: reportsMethods,
    reportTemplates: reportTemplatesMethods,
    assignments: assignmentsMethods,
    notifications: notificationsMethods,
    activityLogs: activityLogsMethods,
    system: systemMethods,
    userGroups: userGroupsMethods,
    publicEvidence: publicEvidenceMethods,
    aiChat: aiChatMethods,
    aiProviders: aiProvidersMethods,
    criteriaAi: criteriaAiMethods,
}
