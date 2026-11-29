import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Folder, FolderOpen, FileText, User, Check } from 'lucide-react'
import { apiMethods } from '../../services/api'
import toast from 'react-hot-toast'

const SquareCheckbox = ({ checked, onChange }) => {
  return (
    <div
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={`
        w-5 h-5 rounded border flex items-center justify-center cursor-pointer transition-all duration-200 flex-shrink-0
        ${checked ? 'bg-blue-600 border-blue-600 shadow-sm dark:bg-blue-500 dark:border-blue-500' : 'bg-white dark:bg-slate-700 border-gray-300 dark:border-slate-500 hover:border-blue-400 dark:hover:border-blue-400'}
      `}
    >
      {checked && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
    </div>
  )
}

const LinkedTaskNode = ({ node, level, onToggle, expandedNodes, onTick, completedReportCode, currentUserId }) => {
  const isExpanded = expandedNodes[node.id]
  const hasChildren = Array.isArray(node.children) && node.children.length > 0
  const hasLinkedTask = Array.isArray(node.linkedTaskCodes) && node.linkedTaskCodes.length > 0
  const firstLinkedCode = hasLinkedTask ? String(node.linkedTaskCodes[0]) : null

  const isUser = level === 'user'
  const isStandard = level === 'standard'
  const isCriteria = level === 'criteria'

  const commonHeaderClass = `
    flex items-center justify-between p-3 cursor-pointer transition-all duration-200 min-h-[60px]
    ${isExpanded ? 'bg-gray-50/50 dark:bg-slate-800/50' : 'bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700'}
  `

  if (isUser) {
    const collectCriteriaStatus = (n, acc) => {
      if (!n) return acc
      if (n.level === 'criteria') {
        acc.push(!!n.completedTick)
      }
      if (Array.isArray(n.children)) {
        n.children.forEach((child) => collectCriteriaStatus(child, acc))
      }
      return acc
    }

    const flags = Array.isArray(node.children)
      ? node.children.reduce((acc, child) => collectCriteriaStatus(child, acc), [])
      : []

    const hasAnyCriteria = flags.length > 0
    const allCriteriaCompleted = hasAnyCriteria ? flags.every((f) => f) : !!completedReportCode
    const showCompletedReportCode = !!completedReportCode

    const cascadeTickCriteria = (n, completed) => {
      if (!n) return
      if (n.level === 'criteria') {
        onTick(n, completed)
      }
      if (Array.isArray(n.children)) {
        n.children.forEach((child) => cascadeTickCriteria(child, completed))
      }
    }

    const handleUserTickChange = (completed) => {
      if (!Array.isArray(node.children) || node.children.length === 0) return
      node.children.forEach((child) => cascadeTickCriteria(child, completed))
    }

    return (
      <div className={`mb-4 border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800 shadow-sm ${isExpanded ? 'ring-1 ring-blue-100 dark:ring-blue-500/30' : ''}`}>
        <div className={commonHeaderClass} onClick={() => onToggle(node.id)}>
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="text-gray-400 dark:text-slate-500 flex-shrink-0 w-6 flex justify-center">
              {hasChildren ? (
                isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />
              ) : (
                <div className="w-5" />
              )}
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-sm text-gray-900 dark:text-slate-100 truncate">{node.name}</div>
              <div className="text-[11px] text-blue-600 dark:text-blue-400 mt-0.5 font-medium">Người thực hiện</div>
            </div>
          </div>

          <div className="flex items-center gap-3 pl-3 ml-2 border-l border-gray-100 dark:border-slate-700 flex-shrink-0 h-8">
            {showCompletedReportCode && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                <FileText className="w-3 h-3" />
                <span className="font-mono text-[10px] truncate max-w-[80px]" title={completedReportCode}>
                  {completedReportCode}
                </span>
              </div>
            )}
            <SquareCheckbox checked={allCriteriaCompleted} onChange={handleUserTickChange} />
          </div>
        </div>
        
        {hasChildren && isExpanded && (
          <div className="border-t border-gray-100 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-900/20 p-3 pl-6 space-y-3">
            {node.children.map((child) => (
              <LinkedTaskNode
                key={child.id}
                node={child}
                level={child.level || 'standard'}
                onToggle={onToggle}
                expandedNodes={expandedNodes}
                onTick={onTick}
                completedReportCode={completedReportCode}
                currentUserId={currentUserId}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (isStandard) {
    const directCriteriaFlags = Array.isArray(node.children)
      ? node.children.map((c) => !!c.completedTick)
      : []

    const hasAnyCriteria = directCriteriaFlags.length > 0
    const allCriteriaCompleted = hasAnyCriteria && directCriteriaFlags.every((f) => f)

    const handleStandardTickChange = (completed) => {
      if (!Array.isArray(node.children) || node.children.length === 0) return
      node.children.forEach((child) => {
        if (child.level === 'criteria') {
          onTick(child, completed)
        }
      })
    }

    return (
      <div className={`mb-3 border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800 ${isExpanded ? 'border-indigo-200 dark:border-indigo-500/50' : ''}`}>
        <div className={commonHeaderClass} onClick={() => onToggle(node.id)}>
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="text-gray-400 dark:text-slate-500 flex-shrink-0 w-6 flex justify-center">
              {hasChildren ? (
                isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />
              ) : (
                <div className="w-5" />
              )}
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
              {isExpanded ? (
                <FolderOpen className="w-5 h-5" />
              ) : (
                <Folder className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-gray-800 dark:text-slate-200 truncate" title={node.label || node.name}>
                {node.label || node.name}
              </div>
              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">Tiêu chuẩn</div>
            </div>
          </div>
          <div className="flex items-center gap-2 pl-3 flex-shrink-0 border-l border-gray-100 dark:border-slate-700 h-8 ml-2">
            {hasLinkedTask && firstLinkedCode && (
              <div className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20 text-[10px] font-mono">
                {firstLinkedCode}
              </div>
            )}
            <SquareCheckbox checked={allCriteriaCompleted} onChange={handleStandardTickChange} />
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="border-t border-indigo-50 dark:border-indigo-500/10 bg-white dark:bg-slate-800 p-3 pl-6 space-y-2">
            {hasLinkedTask && firstLinkedCode ? (
              <LinkedTaskProgress linkedTaskCode={firstLinkedCode} currentUserId={currentUserId} />
            ) : (
              node.children.map((child) => (
                <LinkedTaskNode
                  key={child.id}
                  node={child}
                  level="criteria"
                  onToggle={onToggle}
                  expandedNodes={expandedNodes}
                  onTick={onTick}
                  completedReportCode={completedReportCode}
                  currentUserId={currentUserId}
                />
              ))
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`
      mb-2 border rounded-lg transition-all duration-200 overflow-hidden
      ${node.completedTick ? 'bg-emerald-50/30 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700'}
    `}>
      <div className="flex items-center justify-between p-3 min-h-[60px]">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-6 flex-shrink-0" /> 
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${node.completedTick ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-gray-100 dark:bg-slate-700'}`}>
            <FileText className={`w-5 h-5 ${node.completedTick ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-slate-400'}`} />
          </div>
          <div className="min-w-0 flex-1">
            <div
              className={`truncate text-sm ${node.completedTick ? 'text-emerald-800 dark:text-emerald-300 font-medium' : 'text-gray-700 dark:text-slate-300'}`}
              title={node.label || node.name}
            >
              {node.label || node.name}
            </div>
             <div className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5">Tiêu chí</div>
          </div>
        </div>
        <div className="flex items-center gap-2 pl-3 flex-shrink-0 border-l border-gray-100 dark:border-slate-700 h-8 ml-2">
          {hasLinkedTask && firstLinkedCode && (
            <div className="px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20 text-[10px] font-mono">
              {firstLinkedCode}
            </div>
          )}
          <SquareCheckbox checked={!!node.completedTick} onChange={(val) => onTick(node, val)} />
        </div>
      </div>

      {isCriteria && hasLinkedTask && firstLinkedCode && (
        <div className="border-t border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50 p-3 pl-6">
          <LinkedTaskProgress linkedTaskCode={firstLinkedCode} currentUserId={currentUserId} />
        </div>
      )}
    </div>
  )
}

const buildUserStandardCriteriaTree = (root, task) => {
  if (!root) return []

  if (root.level === 'criteria') {
    let rawUsers = Array.isArray(task?.assignedTo) ? task.assignedTo : []

    if (!rawUsers.length && Array.isArray(root.assignees)) {
      rawUsers = root.assignees
    }

    return rawUsers.map((u, idx) => ({
      id: `link-user-criteria-${task._id}-${u._id || u.id || idx}`,
      level: 'user',
      name: u.fullName || u.name || u.email || 'Người được giao',
      assignee: u,
      children: [],
    }))
  }

  if (root.level === 'standard') {
    const criterias = Array.isArray(root.children) ? root.children : []
    const userMap = new Map()

    criterias.forEach((critNode, cIdx) => {
      const assignees = Array.isArray(critNode.assignees) ? critNode.assignees : []
      assignees.forEach((u) => {
        const userKey = u?._id || u?.id || u?.email || u?.fullName || u?.name
        if (!userKey) return

        let userNode = userMap.get(userKey)
        if (!userNode) {
          userNode = {
            id: `link-user-standard-${task._id}-${userKey}`,
            level: 'user',
            name: u.fullName || u.name || u.email || 'Người được giao',
            assignee: u,
            children: [],
          }
          userMap.set(userKey, userNode)
        }

        let stdNode = userNode.children[0]
        if (!stdNode) {
          stdNode = {
            ...root,
            id: `${userNode.id}-std-${root.standardId || root.id || 'std'}`,
            level: 'standard',
            standardId: root.standardId || root.id,
            label: root.label || root.name || 'Tiêu chuẩn',
            children: [],
          }
          userNode.children.push(stdNode)
        }

        const critClone = { ...critNode }
        critClone.id = `link-${task._id}-${critNode.id || critNode.criteriaId || 'criteria'}-${userKey}-${cIdx}`
        stdNode.children.push(critClone)
      })
    })

    if (userMap.size > 0) {
      return Array.from(userMap.values())
    }

    const rawUsers = Array.isArray(task?.assignedTo) ? task.assignedTo : []
    const fallbackUserNodes = rawUsers.map((u, idx) => ({
      id: `link-user-standard-${task._id}-${u._id || idx}`,
      level: 'user',
      name: u.fullName || u.name || u.email || 'Người được giao',
      assignee: u,
      children: criterias.map((c, cIdx) => ({
        ...c,
        id: `link-${task._id}-${c.id || c.criteriaId || 'criteria'}-${u._id || idx}-${cIdx}`,
      })),
    }))

    return fallbackUserNodes
  }

  const userMap = new Map()
  const standards = Array.isArray(root.children) ? root.children : []

  standards.forEach((stdNode) => {
    const stdId = stdNode.standardId || stdNode.id
    const stdLabel = stdNode.label || stdNode.name || 'Tiêu chuẩn'
    const criterias = Array.isArray(stdNode.children) ? stdNode.children : []

    criterias.forEach((critNode) => {
      const assignees = Array.isArray(critNode.assignees) ? critNode.assignees : []

      assignees.forEach((u) => {
        const userKey = u?._id || u?.id || u?.email || u?.fullName || u?.name
        if (!userKey) return

        let userNode = userMap.get(userKey)
        if (!userNode) {
          userNode = {
            id: `link-user-${task._id}-${userKey}`,
            level: 'user',
            name: u.fullName || u.name || u.email || 'Người được giao',
            assignee: u,
            children: [],
          }
          userMap.set(userKey, userNode)
        }

        let userStdNode = userNode.children.find((c) => c.standardId === stdId)
        if (!userStdNode) {
          userStdNode = {
            ...stdNode,
            id: `${userNode.id}-std-${stdId || userNode.children.length}`,
            level: 'standard',
            standardId: stdId,
            label: stdLabel,
            children: [],
          }
          userNode.children.push(userStdNode)
        }

        const critClone = { ...critNode }
        userStdNode.children.push(critClone)
      })
    })
  })

  const userNodes = Array.from(userMap.values())
  return userNodes
}

const LinkedTaskProgress = ({ linkedTaskCode, currentUserId }) => {
  const [loading, setLoading] = useState(true)
  const [tree, setTree] = useState([])
  const [expandedNodes, setExpandedNodes] = useState({})
  const [task, setTask] = useState(null)
  const [reportInfo, setReportInfo] = useState({
    hasApproved: false,
    code: null,
    reporterName: '',
    statusText: '',
  })

  useEffect(() => {
    const fetchData = async () => {
      if (!linkedTaskCode) return
      try {
        setLoading(true)

        const byCodeRes = await apiMethods.tasks.getByCode(linkedTaskCode)
        const byCodeTask = byCodeRes?.data?.data || byCodeRes?.data || null

        if (!byCodeTask || !byCodeTask._id) {
          setLoading(false)
          return
        }

        const briefTask = byCodeTask
        const detailRes = await apiMethods.tasks.getById(briefTask._id)
        const childTask = detailRes?.data?.data || detailRes?.data || briefTask
        setTask(childTask)

        const [progRes, reportsRes] = await Promise.all([
          apiMethods.tasks.getProgress(childTask._id),
          apiMethods.reports.getByTask({ taskId: childTask._id, reportType: childTask.reportType }),
        ])

        const data = progRes?.data?.data || progRes?.data || {}
        const reports = reportsRes?.data?.data?.reports || []

        if (Array.isArray(reports) && reports.length > 0) {
          const approved = reports.find((r) =>
            ['approved', 'published'].includes(String(r.status || '').toLowerCase())
          )

          if (approved) {
            const reporter = approved.createdBy || approved.assignedReporters?.[0] || {}
            setReportInfo({
              hasApproved: true,
              code: approved.code || null,
              reporterName: reporter.fullName || reporter.name || reporter.email || '',
              statusText: 'Báo cáo đã được duyệt',
            })
          } else {
            const first = reports[0]
            const status = String(first.status || '').toLowerCase()
            let statusText = ''
            if (status === 'draft') statusText = 'Báo cáo đang soạn'
            else if (status === 'submitted') statusText = 'Báo cáo đã gửi chờ duyệt'
            else if (status === 'rejected') statusText = 'Báo cáo bị từ chối'
            else statusText = first.statusText || 'Chưa có báo cáo hoàn thành'

            const reporter = first.createdBy || first.assignedReporters?.[0] || {}
            setReportInfo({
              hasApproved: false,
              code: first.code || null,
              reporterName: reporter.fullName || reporter.name || reporter.email || '',
              statusText,
            })
          }
        } else {
          setReportInfo({
            hasApproved: false,
            code: null,
            reporterName: '',
            statusText: 'Chưa có báo cáo nào',
          })
        }
        let root = data.tree
        if (!root) {
          setTree([])
          setLoading(false)
          return
        }

        const linkedChildTasks = Array.isArray(data.linkedChildTasks)
          ? data.linkedChildTasks
          : []

        if (linkedChildTasks.length > 0) {
          const normalizeId = (val) => {
            if (!val) return null
            if (typeof val === 'object') return val._id || val.id || null
            return String(val)
          }

          const attachLinked = (node) => {
            if (!node) return

            const nodeLevel = node.level
            const nodeStdId = normalizeId(node.standardId)
            const nodeCritId = normalizeId(node.criteriaId)

            linkedChildTasks.forEach((link) => {
              const linkLevel = link.level
              const linkStdId = normalizeId(link.standardId)
              const linkCritId = normalizeId(link.criteriaId)

              if (linkLevel !== nodeLevel) return
              if (linkStdId && nodeStdId && linkStdId !== nodeStdId) return
              if (linkLevel === 'criteria') {
                if (!linkCritId || !nodeCritId || linkCritId !== nodeCritId) return
              }

              const existing = Array.isArray(node.linkedTaskCodes)
                ? node.linkedTaskCodes
                : []
              const incoming = Array.isArray(link.taskCodes) ? link.taskCodes : []
              const merged = Array.from(new Set([...existing, ...incoming]))
              node.linkedTaskCodes = merged
            })

            if (Array.isArray(node.children)) {
              node.children.forEach(attachLinked)
            }
          }

          attachLinked(root)
        }

       let structure = []
        if (Array.isArray(root.children) && root.children.length > 0 && root.children[0].level === 'user') {
          structure = root.children
        } else {
          structure = buildUserStandardCriteriaTree(root, childTask)
        }

       if (
          (!structure || structure.length === 0) &&
          root.level === 'standard' &&
          (!Array.isArray(root.children) || root.children.length === 0)
        ) {
          structure = []
        } else if (!structure || structure.length === 0) {
          if (Array.isArray(root.children)) {
            structure = root.children
          }
        }

        setTree(structure)

        const expanded = {}
        structure.forEach((u) => {
          expanded[u.id] = true
          u.children?.forEach((s) => {
            expanded[s.id] = true
          })
        })
        setExpandedNodes(expanded)
      } catch (err) {
        toast.error('Không tải được tiến độ task liên kết')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [linkedTaskCode, currentUserId])

  const handleToggle = (id) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const handleTick = async (node, completed) => {
    if (!task) return
    try {
      await apiMethods.tasks.updateProgressTicks(task._id, {
        items: [
          {
            level: node.level,
            standardId: node.standardId,
            criteriaId: node.criteriaId,
            completed,
          },
        ],
      })
      const progRes = await apiMethods.tasks.getProgress(task._id)
      const data = progRes?.data?.data || progRes?.data || {}
      let root = data.tree
      if (!root) return

      const linkedChildTasks = Array.isArray(data.linkedChildTasks)
        ? data.linkedChildTasks
        : []

      if (linkedChildTasks.length > 0) {
        const normalizeId = (val) => {
          if (!val) return null
          if (typeof val === 'object') return val._id || val.id || null
          return String(val)
        }

        const attachLinked = (node) => {
          if (!node) return

          const nodeLevel = node.level
          const nodeStdId = normalizeId(node.standardId)
          const nodeCritId = normalizeId(node.criteriaId)

          linkedChildTasks.forEach((link) => {
            const linkLevel = link.level
            const linkStdId = normalizeId(link.standardId)
            const linkCritId = normalizeId(link.criteriaId)

            if (linkLevel !== nodeLevel) return
            if (linkStdId && nodeStdId && linkStdId !== nodeStdId) return
            if (linkLevel === 'criteria') {
              if (!linkCritId || !nodeCritId || linkCritId !== nodeCritId) return
            }

            const existing = Array.isArray(node.linkedTaskCodes)
              ? node.linkedTaskCodes
              : []
            const incoming = Array.isArray(link.taskCodes) ? link.taskCodes : []
            const merged = Array.from(new Set([...existing, ...incoming]))
            node.linkedTaskCodes = merged
          })

          if (Array.isArray(node.children)) {
            node.children.forEach(attachLinked)
          }
        }

        attachLinked(root)
      }

      let structure = []
      if (Array.isArray(root.children) && root.children.length > 0 && root.children[0].level === 'user') {
        structure = root.children
      } else {
        structure = buildUserStandardCriteriaTree(root, task)
      }

      if (
        (!structure || structure.length === 0) &&
        root.level === 'standard' &&
        (!Array.isArray(root.children) || root.children.length === 0)
      ) {
        structure = []
      } else if (!structure || structure.length === 0) {
        if (Array.isArray(root.children)) {
          structure = root.children
        }
      }

      setTree(structure)
    } catch (err) {
      toast.error('Không cập nhật được tiến độ của task liên kết')
    }
  }

  if (!linkedTaskCode) return null

  return (
    <div className="mt-2 rounded-xl border border-dashed border-blue-200 dark:border-blue-800 bg-blue-50/20 dark:bg-blue-900/10 p-4">
      <div className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-3 uppercase tracking-wide flex items-center gap-2">
        <FolderOpen className="w-4 h-4" />
        Tiến độ task liên kết: {linkedTaskCode}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400 py-2">
          <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          Đang tải...
        </div>
      ) : tree.length === 0 ? (
        <div className="text-xs text-gray-500 dark:text-slate-400 italic px-2">Chưa có cấu trúc tiêu chuẩn/tiêu chí cho task này.</div>
      ) : (
        <div className="space-y-3">
          {tree.map((node) => (
            <LinkedTaskNode
              key={node.id}
              node={node}
              level="user"
              onToggle={handleToggle}
              expandedNodes={expandedNodes}
              onTick={handleTick}
              completedReportCode={reportInfo.hasApproved ? reportInfo.code : null}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default LinkedTaskProgress