import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { 
  ChevronDown, ChevronRight, Check, Folder, FolderOpen, 
  FileText, Save, User, ArrowLeft, 
  CheckSquare, X, Edit3, Users, Layers, CheckCircle2,
  BookOpen, Calendar, Clock, Copy, Activity
 } from 'lucide-react'
import PageHeader, { PageHeaderButton } from '../common/PageHeader'
import { ActionButton, GiaoNhiemVuIcon, GanTaskIcon, HoanThanhIcon, HoanThanhUncheckedIcon } from '../ActionButtons'

import { useRouter } from 'next/router'
import * as XLSX from 'xlsx'
import { apiMethods } from '../../services/api'
import { formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'
import LinkedTaskProgress from './LinkedTaskProgress'
import TaskModal from './TaskModal'

const stripCriteriaEvalHintsFromContent = (html) => {
  let input = String(html || '').replace(/ï¿½/g, '')
  if (!input.trim()) return ''
  if (typeof document === 'undefined') return input

  const wrapper = document.createElement('div')
  wrapper.innerHTML = input

  // 1. Remove all elements with data-criteria-hint
  wrapper.querySelectorAll('[data-criteria-hint="true"], [data-criteria-hint]').forEach((el) => el.remove())

  // 2. Process data-criteria-eval blocks: remove hint children and unwrap answers
  wrapper.querySelectorAll('[data-criteria-eval="true"], [data-criteria-eval]').forEach((evalEl) => {
    evalEl.querySelectorAll('[data-criteria-hint="true"], [data-criteria-hint]').forEach((el) => el.remove())

    Array.from(evalEl.children).forEach((child) => {
      const isAnswer = child.getAttribute('data-criteria-answer') === 'true' || child.querySelector('[data-criteria-answer="true"]')
      if (!isAnswer) {
        child.remove()
      }
    })

    const parent = evalEl.parentNode
    if (parent) {
      while (evalEl.firstChild) {
        parent.insertBefore(evalEl.firstChild, evalEl)
      }
      evalEl.remove()
    }
  })

  // 3. Process data-criteria-answer blocks
  wrapper.querySelectorAll('[data-criteria-answer="true"], [data-criteria-answer]').forEach((el) => {
    const text = (el.textContent || '').replace(/\u00A0/g, ' ').trim()
    const hasMedia = el.querySelector('img,table,ul,ol,a,span.evidence-link,iframe,video,audio')

    if (!text && !hasMedia) {
      el.remove()
      return
    }

    if (el.style) {
      el.style.marginLeft = '0px'
      el.style.paddingLeft = '0px'
      el.style.textIndent = '0px'
    }
    el.removeAttribute('data-criteria-answer')
  })

  // 4. Remove standalone hint titles/paragraphs
  wrapper.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6').forEach((el) => {
    const text = (el.textContent || '').replace(/\u00A0/g, ' ').trim()
    if (
      text === 'Tiêu chí đánh giá' ||
      text === 'Tiêu chí đánh giá:' ||
      text === 'Hướng dẫn' ||
      text === 'Chỉ số' ||
      (text.startsWith('Tiêu chí đánh giá') && text.length < 300)
    ) {
      el.remove()
    }
  })

  // 5. Remove empty leading elements
  while (wrapper.firstChild) {
    const first = wrapper.firstChild
    if (first.nodeType === 3 && !first.textContent.trim()) {
      first.remove()
    } else if (first.nodeType === 1 && (first.tagName === 'P' || first.tagName === 'DIV')) {
      const text = (first.textContent || '').replace(/\u00A0/g, ' ').trim()
      const hasMedia = first.querySelector('img,table,ul,ol,a,iframe,span.evidence-link')
      if (!text && !hasMedia) {
        first.remove()
      } else {
        break
      }
    } else {
      break
    }
  }

  return wrapper.innerHTML
}

const SquareCheckbox = ({ checked, onChange, disabled }) => {
  const handleClick = (e) => {
    e.stopPropagation()
    if (disabled) return
    if (typeof onChange === 'function') {
      onChange(!checked)
    }
  }

  const Icon = checked ? HoanThanhIcon : HoanThanhUncheckedIcon

  return (
    <ActionButton
      icon={Icon}
      variant={checked ? 'primary' : 'default'}
      size="sm"
      onClick={handleClick}
      disabled={disabled}
      title={checked ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
      inline
    />
  )
}

const TaskLinkInput = ({ node, onSaveLink, isOwner, currentUserId, disabled }) => {
  const [code, setCode] = useState(node.linkedTaskCodes?.[0] || '')
  const [isEditing, setIsEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [linkedTaskDetail, setLinkedTaskDetail] = useState(null)

  const router = useRouter()
  const canEdit = !disabled && !node.completedTick && !node.linkedTaskCompleted

  const isBlockOwner = (() => {
    if (!currentUserId) return false

    const ownerIdRaw =
      node.ownerBlockUserId ||
      node.assignee?._id ||
      node.assignee?.id ||
      null

    if (!ownerIdRaw) return false
    return String(ownerIdRaw) === String(currentUserId)
  })()

  const canDeleteLink = !disabled && !!currentUserId && (isBlockOwner || isOwner)

  const fetchTasks = async (keyword = '') => {
    try {
      setLoading(true)

      const baseParams = {
        limit: 20,
        page: 1,
      }

      if (keyword.trim()) {
        baseParams.search = keyword.trim()
      }

      const stdId =
        typeof node.standardId === 'object'
          ? node.standardId?._id || node.standardId?.id
          : node.standardId

      const critId =
        typeof node.criteriaId === 'object'
          ? node.criteriaId?._id || node.criteriaId?.id
          : node.criteriaId

      const normalize = (res) => {
        const raw = res?.data?.data || res?.data || []
        const arr = Array.isArray(raw) ? raw : raw.tasks || []
        return arr
      }

      const mergeLists = (lists) => {
        const mapById = new Map()
        lists.forEach((lst) => {
          lst.forEach((t) => {
            if (!t) return
            const id = t._id || t.id
            if (!id) return
            if (!mapById.has(id)) {
              mapById.set(id, t)
            }
          })
        })
        return Array.from(mapById.values())
      }

      if (node.level === 'criteria') {
        const params = { ...baseParams, reportType: 'criteria' }
        if (stdId) params.standardId = stdId
        if (critId) params.criteriaId = critId

        const res = await apiMethods.tasks.getCreatedTasks(params)
        const list = normalize(res)

        setOptions(
          list.map((t) => ({
            id: t._id || t.id,
            code: t.taskCode,
            label: t.description,
          }))
        )
        return
      }

      if (node.level === 'standard') {
        const base = { ...baseParams }
        if (stdId) base.standardId = stdId

        const [stdRes, critRes] = await Promise.all([
          apiMethods.tasks.getCreatedTasks({ ...base, reportType: 'standard' }),
          apiMethods.tasks.getCreatedTasks({ ...base, reportType: 'criteria' }),
        ])

        const merged = mergeLists([
          normalize(stdRes),
          normalize(critRes),
        ])

        setOptions(
          merged.map((t) => ({
            id: t._id || t.id,
            code: t.taskCode,
            label: t.description,
          }))
        )
        return
      }

      const res = await apiMethods.tasks.getCreatedTasks(baseParams)

      const list = normalize(res)

      setOptions(
        list.map((t) => ({
          id: t._id || t.id,
          code: t.taskCode,
          label: t.description,
        }))
      )
    } catch (err) {
      console.error('Fetch linkable tasks error:', err)
      setOptions([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isEditing) {
      fetchTasks('')
    }
  }, [isEditing])

  useEffect(() => {
    const fetchLinkedDetail = async () => {
      if (!node.linkedTaskCodes || !node.linkedTaskCodes.length) return
      const taskCode = node.linkedTaskCodes[0]
      try {
        const res = await apiMethods.tasks.getAll({
          limit: 1,
          page: 1,
          search: taskCode,
        })
        const list = res?.data?.data || []
        if (list.length > 0) {
          setLinkedTaskDetail(list[0])
        } else {
          setLinkedTaskDetail(null)
        }
      } catch (err) {
        console.error('Fetch linked task detail error:', err)
        setLinkedTaskDetail(null)
      }
    }

    fetchLinkedDetail()
  }, [node.linkedTaskCodes && node.linkedTaskCodes[0]])

  const handleSave = () => {
    if (disabled) return
    if (code.trim()) {
      onSaveLink(node, [code.trim()])
      setIsEditing(false)
    }
  }

  const handleSelect = (opt) => {
    if (disabled) return
    setCode(opt.code)
    onSaveLink(node, [opt.code])
    setIsEditing(false)
  }

  if (!isEditing && !node.linkedTaskCodes?.length && !canEdit) return null

  if (!isEditing) {
    return (
      <div className="flex items-center gap-2">
        {node.linkedTaskCodes?.length > 0 ? (
          <>
            <div className="relative max-w-[200px]">
              <div
                className="bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-900 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-0.5"
                onClick={(e) => {
                  if (canEdit) {
                    e.stopPropagation()
                    setIsEditing(true)
                  }
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex-shrink-0">
                    <GanTaskIcon className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate"
                      title={node.linkedTaskCodes[0]}
                    >
                      {node.linkedTaskCodes[0]}
                    </div>
                    {linkedTaskDetail?.description && (
                      <div
                        className="text-[11px] text-gray-500 dark:text-slate-400 truncate"
                        title={linkedTaskDetail.description}
                      >
                        {linkedTaskDetail.description}
                      </div>
                    )}
                  </div>
                </div>

                {(canEdit || canDeleteLink) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setCode('')
                      setLinkedTaskDetail(null)
                      onSaveLink(node, [])
                    }}
                    className="absolute -top-2 -right-2 w-5 h-5 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] shadow hover:bg-red-600"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <ActionButton
            icon={GanTaskIcon}
            onClick={(e) => {
              e.stopPropagation()
              setIsEditing(true)
            }}
            size="sm"
            inline
          />
        )}
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 dark:bg-black/60"
      onClick={() => setIsEditing(false)}
    >
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-gray-200 dark:border-slate-700 w-full max-w-lg mx-3 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-0.5">
              Chọn task liên kết
            </div>
            <div className="text-sm text-gray-700 dark:text-slate-300 truncate max-w-[260px]">
              {node.label || node.name}
            </div>
          </div>
          <button
            onClick={() => setIsEditing(false)}
            className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-500 dark:text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-3">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              const val = e.target.value
              setSearch(val)
              fetchTasks(val)
            }}
            placeholder="Tìm task do bạn tạo (mã hoặc mô tả)..."
            className="w-full text-sm border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100"
          />
        </div>

        <div className="max-h-72 overflow-auto border border-gray-100 dark:border-slate-700 rounded-lg">
          {loading ? (
            <div className="px-3 py-2 text-xs text-gray-500 dark:text-slate-400">Đang tải danh sách task...</div>
          ) : options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-gray-500 dark:text-slate-400">
              Không tìm thấy task phù hợp (chỉ hiển thị các task do bạn tạo).
            </div>
          ) : (
            options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 dark:hover:bg-slate-700 flex flex-col gap-0.5 border-b last:border-b-0 border-gray-100 dark:border-slate-700"
              >
                <span className="font-medium text-gray-800 dark:text-slate-200 truncate">{opt.code}</span>
                <span className="text-[11px] text-gray-500 dark:text-slate-400 truncate">{opt.label}</span>
              </button>
            ))
          )}
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button
            onClick={() => setIsEditing(false)}
            className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            className="px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Lưu mã task
          </button>
        </div>
      </div>
    </div>
  )
}

const InlineActionChip = ({
  icon: Icon,
  label,
  onClick,
  variant = 'blue',
  title,
  disabled = false,
}) => {
  const variants = {
    blue: 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300',
    indigo: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title || label}
      className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-semibold shadow-sm transition-all ${variants[variant] || variants.blue} ${disabled ? 'cursor-not-allowed opacity-50 hover:bg-inherit' : ''}`}
    >
      {Icon ? <Icon className="h-4 w-4" strokeWidth={2.3} /> : null}
      <span>{label}</span>
    </button>
  )
}

const UserChildTaskLinkInput = ({
  node,
  taskReportType,
  parentTask,
  onSaveLink,
  canManage,
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [search, setSearch] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)

  const nextReportType =
    taskReportType === 'standard'
      ? 'criteria'
      : taskReportType === 'overall_tdg'
        ? 'standard'
        : null

  const nextLabel =
    nextReportType === 'standard'
      ? 'báo cáo Tiêu chuẩn'
      : nextReportType === 'criteria'
        ? 'báo cáo Tiêu chí'
        : ''

  const normalizeId = (value) => {
    if (!value) return ''
    if (typeof value === 'object') return String(value._id || value.id || '')
    return String(value)
  }

  const findMatchingNode = (taskItem) => {
    if (!taskItem || !Array.isArray(node.children)) return null

    if (nextReportType === 'standard') {
      const standardId = normalizeId(taskItem.standardId)
      return node.children.find(
        (child) => normalizeId(child.standardId || child.id) === standardId
      ) || null
    }

    const criteriaId = normalizeId(taskItem.criteriaId)

    const directCriteria = node.children.find(
      (child) => (child.level === 'criteria' || !child.level) && normalizeId(child.criteriaId || child.id) === criteriaId
    )
    if (directCriteria) return directCriteria

    for (const standardNode of node.children) {
      const nestedCriteria = Array.isArray(standardNode.children)
        ? standardNode.children.find(
            (child) => normalizeId(child.criteriaId || child.id) === criteriaId
          )
        : null
      if (nestedCriteria) return nestedCriteria
    }

    return null
  }

  const fetchTasks = async (keyword = '') => {
    if (!nextReportType) return

    try {
      setLoading(true)

      const params = {
        page: 1,
        limit: 30,
        reportType: nextReportType,
      }

      if (keyword.trim()) {
        params.search = keyword.trim()
      }

      const standardId = normalizeId(parentTask?.standardId)
      if (nextReportType === 'criteria' && standardId) {
        params.standardId = standardId
      }

      const res = await apiMethods.tasks.getCreatedTasks(params)
      const raw = res?.data?.data || res?.data || []
      const list = Array.isArray(raw) ? raw : raw.tasks || []

      const matched = list
        .map((taskItem) => ({
          taskItem,
          targetNode: findMatchingNode(taskItem),
        }))
        .filter((item) => !!item.targetNode)

      setOptions(
        matched.map(({ taskItem, targetNode }) => ({
          id: taskItem._id || taskItem.id,
          code: taskItem.taskCode,
          label: taskItem.description,
          targetNode,
        }))
      )
    } catch (error) {
      console.error('Fetch child link tasks error:', error)
      setOptions([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isEditing) {
      fetchTasks('')
    }
  }, [isEditing])

  const handleSelect = (option) => {
    if (!option?.targetNode || !option?.code) {
      toast.error(`Không tìm thấy vị trí phù hợp để gắn ${nextLabel}`)
      return
    }

    onSaveLink(option.targetNode, [option.code])
    setIsEditing(false)
  }

  if (!canManage || !nextReportType) return null

  return (
    <>
      <InlineActionChip
        icon={GanTaskIcon}
        label="Gắn nhiệm vụ"
        variant="indigo"
        onClick={(e) => {
          e.stopPropagation()
          setIsEditing(true)
        }}
        title={`Gắn ${nextLabel}`}
      />

      {isEditing && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 dark:bg-black/60"
          onClick={() => setIsEditing(false)}
        >
          <div
            className="mx-3 w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="mb-0.5 text-xs font-semibold uppercase text-gray-500 dark:text-slate-400">
                  Gắn nhiệm vụ con
                </div>
                <div className="text-sm text-gray-700 dark:text-slate-300">
                  Chọn {nextLabel} để gắn vào đúng tầng của người được giao
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  const value = e.target.value
                  setSearch(value)
                  fetchTasks(value)
                }}
                placeholder={`Tìm ${nextLabel} do bạn tạo...`}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="max-h-72 overflow-auto rounded-lg border border-gray-100 dark:border-slate-700">
              {loading ? (
                <div className="px-3 py-2 text-xs text-gray-500 dark:text-slate-400">Đang tải danh sách task...</div>
              ) : options.length === 0 ? (
                <div className="px-3 py-2 text-xs text-gray-500 dark:text-slate-400">
                  Không có task phù hợp để gắn ở tầng này.
                </div>
              ) : (
                options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className="flex w-full flex-col gap-0.5 border-b border-gray-100 px-3 py-2 text-left text-xs hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-700"
                  >
                    <span className="font-medium text-gray-800 dark:text-slate-200">{option.code}</span>
                    <span className="truncate text-[11px] text-gray-500 dark:text-slate-400">{option.label}</span>
                    <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                      Gắn vào: {option.targetNode?.label || option.targetNode?.name || 'Mục con'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

void UserChildTaskLinkInput

const NodeItem = ({
  node,
  level,
  onToggle,
  expandedNodes,
  onTick,
  onLinkTask,
  isTaskCreator,
  currentUserId,
  blockUserId,
  onAssign,
  parentStandardHasTask,
  completedReportCode,
  userReport,
  onWriteReport,
  onSubmitReport,
  onSelectReport,
  taskReportType,
  parentTask,
}) => {
  const isExpanded = expandedNodes[node.id]
  const hasChildren = node.children && node.children.length > 0

  const parseLeadingCode = (rawLabel) => {
    const label = String(rawLabel || '').trim()
    if (!label) return null
    const m = label.match(/^([A-Za-z0-9]+)\s*[-:：]\s*(.+)$/)
    if (!m) return null
    const code = String(m[1] || '').trim()
    const rest = String(m[2] || '').trim()
    if (!code) return null
    return { code, rest }
  }

  const getDisplayTitle = () => {
    let base = node.label || node.name || ''
    base = String(base || '')
      .replace(/^\s*Viết\s+báo\s+cáo\s+Tiêu\s+chuẩn\s+cho\s+/i, '')
      .replace(/^\s*Viết\s+báo\s+cáo\s+Tiêu\s+chí\s+cho\s+/i, '')
      .trim()
    if (level === 'standard') {
      const parsed = parseLeadingCode(base)
      if (parsed) return `Tiêu chuẩn ${parsed.code}: ${parsed.rest}`
      return base ? `Tiêu chuẩn: ${base}` : 'Tiêu chuẩn'
    }
    if (level === 'criteria') {
      const parsed = parseLeadingCode(base)
      if (parsed) return `Tiêu chí ${parsed.code}: ${parsed.rest}`
      return base ? `Tiêu chí: ${base}` : 'Tiêu chí'
    }
    return base
  }

  const isCompleted = !!node.completedTick || !!node.linkedTaskCompleted
  const canTick = node.canTick !== false
  const canTickForCurrentUser = isTaskCreator && canTick

  const isUser = level === 'user'
  const isStandard = level === 'standard'
  const isCriteria = level === 'criteria'

  const hasAssignees = Array.isArray(node.assignees) && node.assignees.length > 0

  const blockOwnerId =
    blockUserId ||
    node.ownerBlockUserId ||
    node.assignee?._id ||
    node.assignee?.id ||
    null

  const isCurrentUserBlock =
    !!currentUserId &&
    !!blockOwnerId &&
    String(blockOwnerId) === String(currentUserId)

  const hasLinkedTask = Array.isArray(node.linkedTaskCodes) && node.linkedTaskCodes.length > 0

  const hasChildCriteriaTask =
    isStandard &&
    Array.isArray(node.children) &&
    node.children.some(
      (c) => Array.isArray(c.linkedTaskCodes) && c.linkedTaskCodes.length > 0
    )

  const hasAnyCompletedCriteriaUnderStandard =
    isStandard &&
    Array.isArray(node.children) &&
    node.children.some((c) => !!c?.completedTick || !!c?.linkedTaskCompleted)

  const standardHasTask = !!parentStandardHasTask || (isStandard && hasLinkedTask)

  const disableAssignHere =
    (isStandard && (hasLinkedTask || hasChildCriteriaTask || hasAnyCompletedCriteriaUnderStandard)) ||
    (isCriteria && (standardHasTask || hasLinkedTask))

  const commonHeaderClass = `
    flex items-center justify-between p-3 min-h-[70px] cursor-pointer transition-all duration-200
    ${isExpanded ? 'bg-gray-50/50 dark:bg-slate-800/50' : 'bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700'}
  `

  if (isUser) {
    const collectCriteriaFlags = (n, acc) => {
      if (!n) return acc
      if (n.level === 'criteria') {
        acc.push(!!n.completedTick || !!n.linkedTaskCompleted)
      }
      if (Array.isArray(n.children)) {
        n.children.forEach((child) => collectCriteriaFlags(child, acc))
      }
      return acc
    }

    const flags = Array.isArray(node.children)
      ? node.children.reduce((acc, child) => collectCriteriaFlags(child, acc), [])
      : []

    const hasAnyCriteria = flags.length > 0

    const allCriteriaCompleted = hasAnyCriteria
      ? flags.every((f) => f)
      : !!completedReportCode

    const displayReportCode = completedReportCode || userReport?.code || null
    const showCompletedReportCode = !!displayReportCode

    const reportStatus = String(userReport?.status || '').toLowerCase()
    const canSubmitReport =
      !!userReport?._id && ['draft', 'rejected', 'in_progress', 'public'].includes(reportStatus)
    const canWriteReport = !userReport?._id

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
      <div className={`mb-4 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 overflow-hidden shadow-sm ${isExpanded ? 'ring-1 ring-sky-100 dark:ring-sky-900' : ''}`}>
        <div
          className={commonHeaderClass}
          onClick={() => onToggle(node.id)}
        >
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="flex-shrink-0 text-gray-400 dark:text-slate-500 w-6 flex justify-center">
              {hasChildren ? (
                isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />
              ) : (
                <div className="w-5" />
              )}
            </div>

            <div className="flex-shrink-0">
              <div
                className={`w-10 h-10 flex items-center justify-center rounded-lg bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400`}
              >
                <User className="w-5 h-5" />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <span className="font-semibold text-gray-900 dark:text-slate-100 block truncate text-sm">
                {node.name}
              </span>
              <div className="text-xs text-sky-600 dark:text-sky-400 font-medium mt-0.5">
                Người được giao thực hiện
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 h-10">
            {showCompletedReportCode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (userReport?._id) {
                    onSelectReport?.(userReport)
                  }
                }}
                className="flex items-center gap-2 px-3 py-1 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800 shadow-sm hover:shadow-md transition-all"
                title={displayReportCode}
              >
                <FileText className="w-3.5 h-3.5" />
                <span
                  className="font-mono text-[11px] leading-none truncate max-w-[160px]"
                  title={displayReportCode}
                >
                  {displayReportCode}
                </span>
              </button>
            )}

            {isCurrentUserBlock && canWriteReport && (
              <InlineActionChip
                icon={FileText}
                label="Viết báo cáo"
                onClick={(e) => {
                  e.stopPropagation()
                  onWriteReport?.(node)
                }}
              />
            )}

            {isCurrentUserBlock && canSubmitReport && (
              <InlineActionChip
                icon={Save}
                label="Nộp báo cáo"
                variant="emerald"
                onClick={(e) => {
                  e.stopPropagation()
                  onSubmitReport?.(node, userReport)
                }}
              />
            )}

            {false && isCurrentUserBlock && canWriteReport && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onWriteReport?.(node)
                }}
                className="px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Viết báo cáo
              </button>
            )}

            {false && isCurrentUserBlock && canSubmitReport && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSubmitReport?.(node, userReport)
                }}
                className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Nộp báo cáo
              </button>
            )}

            {isCurrentUserBlock && (
              <SquareCheckbox
                checked={allCriteriaCompleted}
                onChange={handleUserTickChange}
                disabled={!isTaskCreator}
              />
            )}
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="border-t border-gray-100 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-900/30 p-4 pl-6 space-y-3">
            {node.children.map((child) => (
              <NodeItem
                key={child.id}
                node={child}
                level={child.level || 'standard'}
                onToggle={onToggle}
                expandedNodes={expandedNodes}
                onTick={onTick}
                onLinkTask={onLinkTask}
                isTaskCreator={isTaskCreator}
                currentUserId={currentUserId}
                blockUserId={blockOwnerId}
                onAssign={onAssign}
                completedReportCode={completedReportCode}
                userReport={userReport}
                onWriteReport={onWriteReport}
                onSubmitReport={onSubmitReport}
                onSelectReport={onSelectReport}
                taskReportType={taskReportType}
                parentTask={parentTask}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (isStandard) {
    return (
      <div className={`mb-3 border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800 ${isExpanded ? 'border-indigo-200 dark:border-indigo-900 shadow-sm' : ''}`}>
        <div
          className={commonHeaderClass}
          onClick={() => onToggle(node.id)}
        >
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="flex-shrink-0 text-gray-400 dark:text-slate-500 w-6 flex justify-center">
              {hasChildren ? (
                isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
              ) : (
                <div className="w-4" />
              )}
            </div>

            <div className="flex-shrink-0">
              <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                {isExpanded ? <FolderOpen className="w-5 h-5" /> : <Folder className="w-5 h-5" />}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <span className="font-medium text-gray-900 dark:text-slate-100 block truncate text-sm">
                {getDisplayTitle()}
              </span>
              <div className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 font-medium uppercase">
                  Tiêu chuẩn
                </span>

                {node.children?.length > 0 && <span>• {node.children.length} tiêu chí</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 h-10">
            {(isCurrentUserBlock || isTaskCreator) && !disableAssignHere && !isCompleted && (
              <ActionButton
                icon={GiaoNhiemVuIcon}
                onClick={(e) => {
                  e.stopPropagation()
                  onAssign && onAssign(node)
                }}
                size="sm"
                inline
              />
            )}
            {(isCurrentUserBlock || isTaskCreator) && (hasLinkedTask || !disableAssignHere) && (
              <TaskLinkInput
                node={node}
                onSaveLink={onLinkTask}
                isOwner={isTaskCreator}
                currentUserId={currentUserId}
                disabled={isStandard && hasAnyCompletedCriteriaUnderStandard}
              />
            )}
            <SquareCheckbox
              checked={isCompleted}
              onChange={(val) => onTick(node, val)}
              disabled={!canTickForCurrentUser}
            />
          </div>
        </div>

        {isExpanded && (
          <div className="border-t border-indigo-50 dark:border-indigo-900/30 bg-white dark:bg-slate-800 p-3 pl-6 space-y-3">
            {hasLinkedTask && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3 dark:border-indigo-900/40 dark:bg-indigo-900/10">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-300">
                      Nhiem vu lien ket
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {node.linkedTaskCodes[0]}
                    </div>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300">
                    Theo doi task con
                  </div>
                </div>
                <LinkedTaskProgress
                  linkedTaskCode={node.linkedTaskCodes[0]}
                  currentUserId={currentUserId}
                />
              </div>
            )}

            {hasChildren && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/30">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                      Danh sach tieu chi
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Cac nhiem vu viet bao cao tieu chi thuoc tieu chuan nay
                    </div>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                    {node.children.length} tieu chi
                  </div>
                </div>
                <div className="space-y-2">
                  {node.children.map((child) => (
                    <NodeItem
                      key={child.id}
                      node={child}
                      level={child.level || 'criteria'}
                      onToggle={onToggle}
                      expandedNodes={expandedNodes}
                      onTick={onTick}
                      onLinkTask={onLinkTask}
                      isTaskCreator={isTaskCreator}
                      currentUserId={currentUserId}
                      blockUserId={blockOwnerId}
                      onAssign={onAssign}
                      parentStandardHasTask={hasLinkedTask}
                      completedReportCode={completedReportCode}
                      onSelectReport={onSelectReport}
                      taskReportType={taskReportType}
                      parentTask={parentTask}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`
        mb-2 border rounded-lg transition-all duration-200 overflow-hidden group
        ${isCompleted 
          ? 'bg-emerald-50/30 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' 
          : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-700'}
    `}>
      <div
        className="flex items-center justify-between p-3 min-h-[70px]"
      >
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <div className="flex-shrink-0 text-gray-300 dark:text-slate-600 w-6 flex justify-center">
            {hasAssignees ? <div className="w-4" /> : <ChevronRight className="w-4 h-4" />}
          </div>

          <div className="flex-shrink-0">
            <div
              className={`w-10 h-10 flex items-center justify-center rounded-lg ${isCompleted ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-gray-100 dark:bg-slate-700 group-hover:bg-sky-50 dark:group-hover:bg-sky-900/20'}`}
            >
              <FileText
                className={`w-5 h-5 ${
                  isCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-500 dark:text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400'
                }`}
              />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-medium truncate block ${
                  isCompleted ? 'text-gray-600 dark:text-gray-400' : 'text-gray-800 dark:text-slate-200'
                }`}
                title={getDisplayTitle()}
              >
                {getDisplayTitle()}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap gap-1">
              <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400 rounded border border-gray-200 dark:border-slate-600">
                Tiêu chí
              </span>
              {node.assignees && node.assignees.length > 0 && node.assignees.map((u, i) => (
                <span
                  key={i}
                  className="text-[10px] px-1.5 py-0.5 bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 rounded border border-sky-100 dark:border-sky-800 truncate max-w-[100px]"
                >
                  {u.fullName || u.name || u.email}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 h-10">
          {(isCurrentUserBlock || isTaskCreator) && !disableAssignHere && !isCompleted && (
            <ActionButton
              icon={GiaoNhiemVuIcon}
              onClick={(e) => {
                e.stopPropagation()
                onAssign && onAssign(node)
              }}
              size="sm"
              inline
            />
          )}
          {(isCurrentUserBlock || isTaskCreator) && (hasLinkedTask || !disableAssignHere) && (
            <TaskLinkInput
              node={node}
              onSaveLink={onLinkTask}
              isOwner={isTaskCreator}
              currentUserId={currentUserId}
              disabled={isStandard && hasAnyCompletedCriteriaUnderStandard}
            />
          )}
          <SquareCheckbox
            checked={isCompleted}
            onChange={(val) => onTick(node, val)}
            disabled={!canTickForCurrentUser}
          />
        </div>
      </div>

      {node.level === 'criteria' && node.linkedTaskCodes?.length > 0 && (
        <div className="border-t border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50 p-3 pl-6">
          <div className="mb-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-purple-500 dark:text-purple-300">
              Nhiem vu lien ket
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
              {node.linkedTaskCodes[0]}
            </div>
          </div>
          <LinkedTaskProgress
            linkedTaskCode={node.linkedTaskCodes[0]}
            currentUserId={currentUserId}
          />
        </div>
      )}
    </div>
  )
}

const TaskProgressModal = ({ task, onClose, currentUserId }) => {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [taskData, setTaskData] = useState(null)
  const [expandedNodes, setExpandedNodes] = useState({})
  const [isTaskCreator, setIsTaskCreator] = useState(false)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [linkedChildTasks, setLinkedChildTasks] = useState([])

  const [selectedReport, setSelectedReport] = useState(null)
  const [selectedReportDetail, setSelectedReportDetail] = useState(null)
  const [loadingSelectedReport, setLoadingSelectedReport] = useState(false)

  const [reportStats, setReportStats] = useState({
    totalReports: 0,
    totalReporters: 0,
    completedCriteria: 0,
    completedStandards: 0,
  })

  const [userCompletedReportCodes, setUserCompletedReportCodes] = useState({})
  const [userLatestReports, setUserLatestReports] = useState({})

  const [showReportActionModal, setShowReportActionModal] = useState(false)
  const [reportActionContext, setReportActionContext] = useState(null)

  const [showAssignModal, setShowAssignModal] = useState(false)
  const [assignContext, setAssignContext] = useState(null)
  const [availableUsers, setAvailableUsers] = useState([])
  const [selectedUsers, setSelectedUsers] = useState([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false)
  const [taskDescription, setTaskDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [usersWithStandardTask, setUsersWithStandardTask] = useState({})
  const [usersWithCriteriaTask, setUsersWithCriteriaTask] = useState({})

  const closeAssignModal = () => {
    setShowAssignModal(false)
    setAssignContext(null)
    setAvailableUsers([])
    setSelectedUsers([])
    setTaskDescription('')
    setDueDate('')
    setUserSearch('')
  }

  const toggleSelectUser = (user) => {
    if (!user) return
    const uid = user._id || user.id
    if (!uid) return

    setSelectedUsers((prev) => {
      const exists = prev.some((u) => String(u._id || u.id) === String(uid))
      if (exists) return prev.filter((u) => String(u._id || u.id) !== String(uid))
      return [...prev, user]
    })
  }

  const openAssignModal = async (node) => {
    if (!node) return

    const reportType = node.level === 'standard' ? 'standard' : 'criteria'

    const stdLabel =
      reportType === 'standard'
        ? (node.label || node.name || '')
        : (node.parentStandardLabel || '')

    const standardLabel =
      stdLabel ||
      task?.standardId?.name ||
      task?.standardId?.code ||
      '---'

    setAssignContext({
      reportType,
      standardId: typeof node.standardId === 'object' ? node.standardId?._id || node.standardId?.id : node.standardId,
      criteriaId: typeof node.criteriaId === 'object' ? node.criteriaId?._id || node.criteriaId?.id : node.criteriaId,
      standardLabel,
    })

    setSelectedUsers([])
    setTaskDescription(node.label || node.name || '')
    setDueDate(task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '')
    setShowAssignModal(true)

    try {
      setIsLoadingUsers(true)
      const res = await apiMethods.users.getAll({ role: 'reporter', status: 'active', limit: 200 })
      let list = res?.data?.data || res?.data || []
      if (Array.isArray(list) && list.length > 0 && list[0]?.users) list = list[0].users
      if (list && list.users) list = list.users
      setAvailableUsers(Array.isArray(list) ? list : [])
    } catch (err) {
      console.error('Load users for assign modal error:', err)
      setAvailableUsers([])
    } finally {
      setIsLoadingUsers(false)
    }
  }

  const submitAssign = async () => {
    if (isSubmittingAssign) return
    if (!assignContext) return
    if (!taskDescription.trim()) {
      toast.error('Vui lòng nhập mô tả nhiệm vụ')
      return
    }
    if (!dueDate) {
      toast.error('Vui lòng chọn hạn hoàn thành')
      return
    }
    if (!selectedUsers.length) {
      toast.error('Vui lòng chọn người được giao')
      return
    }

    try {
      setIsSubmittingAssign(true)

      const assignedTo = selectedUsers
        .map((u) => u._id || u.id)
        .filter(Boolean)

      const payload = {
        description: taskDescription.trim(),
        dueDate: new Date(dueDate).toISOString(),
        assignedTo,
        reportType: assignContext.reportType,
        programId: task?.programId?._id || task?.programId || null,
        academicYearId: task?.academicYearId?._id || task?.academicYearId || null,
        programSubCycleId: task?.programSubCycleId?._id || task?.programSubCycleId || null,
        standardId: assignContext.standardId || task?.standardId?._id || task?.standardId || null,
        criteriaId: assignContext.reportType === 'criteria' ? (assignContext.criteriaId || task?.criteriaId?._id || task?.criteriaId || null) : null,
      }

      await apiMethods.tasks.create(payload)
      toast.success('Đã giao nhiệm vụ')
      closeAssignModal()
      await fetchTaskReportStats(task._id)
    } catch (err) {
      console.error('Assign task error:', err)
      toast.error(err?.response?.data?.message || 'Không thể giao nhiệm vụ')
    } finally {
      setIsSubmittingAssign(false)
    }
  }

  const handleWriteReportForUser = (userNode) => {
    setReportActionContext({ userNode, report: userNode?.userReport || null })
    setShowReportActionModal(true)
  }

  const handleSubmitReportForUser = async (userNode, report) => {
    try {
      if (!report?._id) return
      await apiMethods.reports.submitReportToTask(report._id, { taskId: task._id })
      toast.success('Đã nộp báo cáo thành công')
      await fetchTaskReportStats(task._id)
    } catch (error) {
      console.error('Submit report to task error:', error)
      const message = error.response?.data?.message || error.message || 'Lỗi khi nộp báo cáo'
      toast.error(message)
    }
  }

  const handleCreateNewFromTask = () => {
    const returnUrl = encodeURIComponent(router.asPath)
    const programId = task?.programId?._id || task?.programId || ''
    const standardId = task?.standardId?._id || task?.standardId || ''
    const criteriaId = task?.criteriaId?._id || task?.criteriaId || ''
    const reportType = task?.reportType || ''

    router.push({
      pathname: '/reports/create',
      query: {
        taskId: task._id,
        returnUrl,
        reportType,
        standardId,
        criteriaId,
        programId,
        forceModal: true,
      },
    })
  }

  const handleContinueEditReport = (report) => {
    const returnUrl = encodeURIComponent(router.asPath)
    if (!report?._id) return
    router.push({
      pathname: `/reports/${report._id}/edit`,
      query: { returnUrl },
    })
  }

  const handleSelectReport = (report) => {
    if (!report?._id) return
    setSelectedReport(report)
  }

  useEffect(() => {
    const fetchSelected = async () => {
      if (!selectedReport?._id) {
        setSelectedReportDetail(null)
        return
      }

      try {
        setLoadingSelectedReport(true)
        const res = await apiMethods.reports.getById(selectedReport._id)
        const data = res?.data?.data || res?.data || null
        setSelectedReportDetail(data)
      } catch (err) {
        console.error('Fetch selected report detail error:', err)
        toast.error('Không thể tải nội dung báo cáo')
        setSelectedReportDetail(null)
      } finally {
        setLoadingSelectedReport(false)
      }
    }

    fetchSelected()
  }, [selectedReport?._id])

  useEffect(() => {
    if (task?._id) {
      fetchTaskReportStats(task._id)
      const creatorId =
        typeof task.createdBy === 'object' ? task.createdBy._id : task.createdBy
      setIsTaskCreator(String(creatorId) === String(currentUserId))
    }
  }, [task, currentUserId])

  const fetchTaskReportStats = async (taskId) => {
    try {
      const params = {
        taskId,
        reportType: task?.reportType,
      }

      const [progressResResult, reportsResResult] = await Promise.allSettled([
        apiMethods.tasks.getProgress(taskId),
        apiMethods.reports.getByTask(params),
      ])

      if (progressResResult.status !== 'fulfilled') {
        throw progressResResult.reason
      }

      const progressRes = progressResResult.value
      const reportsRes = reportsResResult.status === 'fulfilled' ? reportsResResult.value : null

      const progressData = progressRes?.data?.data || progressRes?.data || {}
      const originalRoot = progressData.tree
      const linkedChildTasksFromApi = Array.isArray(progressData.linkedChildTasks)
        ? progressData.linkedChildTasks
        : []

      const linkedTaskCompletionMap =
        progressData && typeof progressData.linkedTaskCompletionMap === 'object'
          ? progressData.linkedTaskCompletionMap
          : {}

      const linkedTaskGraph = Array.isArray(progressData.linkedTasks)
        ? progressData.linkedTasks
        : []

      const linkedStatusMap = { ...linkedTaskCompletionMap }

      const assignedReporterIds = new Set()

      const addUserToSet = (u) => {
        if (!u) return
        const id = u._id || u.id || u.userId || u.email
        if (!id) return
        assignedReporterIds.add(String(id))
      }

      const rawUsers = Array.isArray(task?.assignedTo) ? task.assignedTo : []
      rawUsers.forEach(addUserToSet)

      if (originalRoot && Array.isArray(originalRoot.children)) {
        originalRoot.children.forEach((stdNode) => {
          const criterias = Array.isArray(stdNode.children) ? stdNode.children : []
          criterias.forEach((critNode) => {
            const assignees = Array.isArray(critNode.assignees)
              ? critNode.assignees
              : []
            assignees.forEach(addUserToSet)
          })
        })
      }

      const mainReports = reportsRes?.data?.data?.reports || []

      let extraReports = []
      try {
        const childTaskIds = Array.from(
          new Set(
            linkedTaskGraph
              .map((t) => t?.taskId)
              .filter(Boolean)
              .map((id) => String(id))
          )
        )

        if (childTaskIds.length > 0) {
          const childResults = await Promise.allSettled(
            childTaskIds.map((childId) =>
              apiMethods.reports.getByTask({
                taskId: childId,
                reportType: task?.reportType,
              })
            )
          )

          childResults.forEach((res) => {
            if (res.status !== 'fulfilled') return
            const data = res.value?.data?.data?.reports || []
            if (Array.isArray(data) && data.length > 0) {
              extraReports = extraReports.concat(data)
            }
          })
        }
      } catch (e) {
        console.error('Fetch child task reports error:', e)
      }

      const reportsMap = new Map()
      const pushReports = (list) => {
        ;(list || []).forEach((r) => {
          if (!r) return
          const id = r._id || r.id
          const key = id ? String(id) : JSON.stringify(r)
          if (!reportsMap.has(key)) {
            reportsMap.set(key, r)
          }
        })
      }

      pushReports(mainReports)
      pushReports(extraReports)

      const allReports = Array.from(reportsMap.values())
      let completedCriteriaByReport = 0
      let completedStandards = 0
      const completedReportCodesByUser = {}
      const latestReportsByUser = {}

      allReports.forEach((r) => {
        const status = String(r.status || '').toLowerCase()
        const isCompleted = ['approved', 'published'].includes(status)
        const isSubmittedOrMore = ['submitted', 'public', 'in_evaluation', 'approved', 'published'].includes(status)

        if (isCompleted) {
          if (r.type === 'criteria') completedCriteriaByReport += 1
          if (r.type === 'standard') completedStandards += 1
        }

        if (isSubmittedOrMore) {
          const creator = r.createdBy || {}

          const userKey =
            creator._id ||
            creator.id ||
            creator.userId ||
            creator.email ||
            creator.fullName ||
            creator.name

          if (userKey) {
            const key = String(userKey)
            if (!completedReportCodesByUser[key]) {
              completedReportCodesByUser[key] = r.code
            } else if (isCompleted) {
              completedReportCodesByUser[key] = r.code
            }
          }
        }

        {
          const creator = r.createdBy || {}
          const userKey =
            creator._id ||
            creator.id ||
            creator.userId ||
            creator.email ||
            creator.fullName ||
            creator.name

          if (userKey && !latestReportsByUser[String(userKey)]) {
            latestReportsByUser[String(userKey)] = {
              _id: r._id || r.id,
              code: r.code,
              status: r.status,
            }
          }
        }
      })

      let completedCriteriaByTick = 0
      let completedStandardsByTick = 0

      const normalizeId = (val) => {
        if (!val) return ''
        if (typeof val === 'object') return String(val._id || val.id || '')
        return String(val)
      }

      const resolveUserId = (u) => {
        if (!u) return ''
        return String(u._id || u.id || u.userId || '')
      }

      const isLinkedDone = (level, stdId, critId, ownerUserId) => {
        const stdKey = String(stdId || '')
        const critKey = String(critId || '')

        const matches = linkedChildTasksFromApi.filter((l) => {
          if (!l) return false
          if (l.level !== level) return false
          if (String(l.standardId || '') !== stdKey) return false
          if (String(l.criteriaId || '') !== critKey) return false
          if (ownerUserId) {
            return String(l.ownerUserId || '') === String(ownerUserId || '')
          }
          return true
        })

        if (!matches.length) return false

        return matches.some((link) =>
          Array.isArray(link.taskCodes)
            ? link.taskCodes.some((c) => linkedStatusMap[String(c || '').trim()])
            : false
        )
      }

      if (originalRoot) {
        if (task?.reportType === 'standard') {
          const stdId = normalizeId(originalRoot.standardId || task.standardId)
          const criterias = Array.isArray(originalRoot.children) ? originalRoot.children : []
          const users = Array.isArray(task?.assignedTo) ? task.assignedTo : []

          users.forEach((u) => {
            const uid = resolveUserId(u)

            let allCritDoneForUser = criterias.length > 0

            criterias.forEach((critNode) => {
              const critId = normalizeId(critNode.criteriaId || critNode.id)
              const linkedCompleted = isLinkedDone('criteria', stdId, critId, uid)
              const done = !!critNode.completedTick || linkedCompleted
              if (done) completedCriteriaByTick += 1
              if (!done) allCritDoneForUser = false
            })

            const stdLinkedDone = isLinkedDone('standard', stdId, '', uid)
            const stdDone = !!originalRoot.completedTick || stdLinkedDone || allCritDoneForUser
            if (stdDone) completedStandardsByTick += 1
          })
        } else if (Array.isArray(originalRoot.children)) {
          originalRoot.children.forEach((stdNode) => {
            const stdId = normalizeId(stdNode.standardId || stdNode.id)
            const criterias = Array.isArray(stdNode.children) ? stdNode.children : []

            const userMap = new Map()
            criterias.forEach((critNode) => {
              const assignees = Array.isArray(critNode.assignees)
                ? critNode.assignees
                : []
              assignees.forEach((u) => {
                const uid = resolveUserId(u)
                if (uid) userMap.set(uid, u)
              })
            })

            userMap.forEach((_u, uid) => {
              const myCriterias = criterias.filter((critNode) => {
                const assignees = Array.isArray(critNode.assignees)
                  ? critNode.assignees
                  : []
                return assignees.some((a) => resolveUserId(a) === uid)
              })

              let allCritDoneForUser = myCriterias.length > 0

              myCriterias.forEach((critNode) => {
                const critId = normalizeId(critNode.criteriaId || critNode.id)
                const linkedCompleted = isLinkedDone('criteria', stdId, critId, uid)
                const done = !!critNode.completedTick || linkedCompleted
                if (done) completedCriteriaByTick += 1
                if (!done) allCritDoneForUser = false
              })

              const stdLinkedDone = isLinkedDone('standard', stdId, '', uid)
              const stdDone = !!stdNode.completedTick || stdLinkedDone || allCritDoneForUser
              if (stdDone) completedStandardsByTick += 1
            })
          })
        }
      }

      setUserCompletedReportCodes(completedReportCodesByUser)
      setUserLatestReports(latestReportsByUser)

      setReportStats({
        totalReports: allReports.length,
        totalReporters: assignedReporterIds.size,
        completedCriteria: completedCriteriaByTick || completedCriteriaByReport,
        completedStandards: completedStandardsByTick || completedStandards,
      })

      await fetchTaskProgress(taskId, completedReportCodesByUser, latestReportsByUser)
    } catch (err) {
      console.error('Fetch task report stats error:', err)
    }
  }

  const getLinkedCodesForOwner = (
    level,
    standardId,
    criteriaId,
    ownerUserId,
    sourceLinks
  ) => {
    const links = Array.isArray(sourceLinks)
      ? sourceLinks
      : Array.isArray(linkedChildTasks)
        ? linkedChildTasks
        : []

    if (!ownerUserId) return []

    const stdKey = standardId ? String(standardId) : ''
    const critKey = criteriaId ? String(criteriaId) : ''
    const ownerKey = String(ownerUserId)

    const result = []

    links.forEach((l) => {
      if (!l) return
      if (l.level !== level) return

      const lStdKey = l.standardId ? String(l.standardId) : ''
      const lCritKey = l.criteriaId ? String(l.criteriaId) : ''
      const lOwnerKey = l.ownerUserId ? String(l.ownerUserId) : ''

      if (lStdKey === stdKey && lCritKey === critKey && lOwnerKey === ownerKey) {
        if (Array.isArray(l.taskCodes)) {
          l.taskCodes.forEach((c) => {
            const code = String(c || '').trim()
            if (code && !result.includes(code)) result.push(code)
          })
        }
      }
    })

    return result
  }

  const fetchTaskProgress = async (taskId, completedCodesMap, latestReportsMap) => {
    try {
      setLoading(true)

      const res = await apiMethods.tasks.getProgress(taskId)
      const data = res?.data?.data || res?.data || {}
      const originalRoot = data.tree

      const linksFromApi = Array.isArray(data.linkedChildTasks) ? data.linkedChildTasks : []
      setLinkedChildTasks(linksFromApi)

      const linkedTaskStatusMap =
        data && typeof data.linkedTaskCompletionMap === 'object'
          ? { ...data.linkedTaskCompletionMap }
          : {}

      if (!data?.linkedTaskCompletionMap) {
        const uniqueCodes = new Set()
        linksFromApi.forEach((l) => {
          if (Array.isArray(l.taskCodes)) l.taskCodes.forEach((c) => c && uniqueCodes.add(c))
        })

        if (uniqueCodes.size > 0) {
          await Promise.all(
            Array.from(uniqueCodes).map(async (code) => {
              try {
                const r = await apiMethods.tasks.getByCode(code)
                const t = r?.data?.data || r?.data
                if (t && ['completed', 'approved'].includes(t.status)) {
                  linkedTaskStatusMap[String(code || '').trim()] = true
                }
              } catch (e) {}
            })
          )
        }
      }

      if (!originalRoot) {
        setTaskData({ structure: [] })
        return
      }

      const codesMap = completedCodesMap || userCompletedReportCodes || {}
      const reportsMapByUser = latestReportsMap || userLatestReports || {}

      if (data.reportType === 'standard') {
        const rawUsers = Array.isArray(task?.assignedTo) ? task.assignedTo : []
        const criterias = Array.isArray(originalRoot.children) ? originalRoot.children : []

        const userNodes = rawUsers.map((u, idx) => {
          const assigneeId = u?._id || u?.id

          const criteriaNodesForUser = criterias.map((c, cIdx) => {
            const stdId = c.standardId || originalRoot.standardId || task.standardId
            const critId = c.criteriaId || c.id

            const linkedCodes = getLinkedCodesForOwner('criteria', stdId, critId, assigneeId, linksFromApi)
            const isLinkedDone = linkedCodes.some(c => linkedTaskStatusMap[c])

            return {
              ...c,
              id: `${critId || 'criteria'}-u-${assigneeId || idx}-${cIdx}`,
              level: 'criteria',
              standardId: stdId,
              criteriaId: critId,
              ownerBlockUserId: assigneeId || null,
              linkedTaskCodes: linkedCodes,
              linkedTaskCompleted: isLinkedDone,
            }
          })

          const userKey = assigneeId || u.email || idx
          const completedReportCode = userKey
            ? codesMap[String(userKey)] || null
            : null

          const userReport = userKey
            ? reportsMapByUser[String(userKey)] || null
            : null

          return {
            id: `user-standard-${assigneeId || u.email || idx}`,
            level: 'user',
            name: u.fullName || u.name || u.email || 'Người được giao',
            assignee: u,
            children: criteriaNodesForUser,
            completedReportCode,
            userReport,
          }
        })

        const standardLabel =
          originalRoot.standardId?.fullName ||
          (originalRoot.standardId?.code
            ? `Tiêu chuẩn ${originalRoot.standardId.code}`
            : null) ||
          task.taskCode ||
          originalRoot.label ||
          originalRoot.name

        const rebuiltRoot = {
          ...originalRoot,
          id: originalRoot.id || originalRoot._id || 'standard_root',
          label: standardLabel,
          children: userNodes,
        }

        const structure = [rebuiltRoot]
        setTaskData({ structure, reportType: data.reportType })

        const expanded = {}
        expanded[rebuiltRoot.id] = true
        userNodes.forEach((userNode) => {
          expanded[userNode.id] = true
        })
        setExpandedNodes(expanded)
        return
      }

      const userMap = new Map()
      const standards = Array.isArray(originalRoot.children) ? originalRoot.children : []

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
                id: `user-${userKey}`,
                level: 'user',
                name: u.fullName || u.name || u.email || 'Người được giao',
                assignee: u,
                children: [],
              }
              userMap.set(userKey, userNode)
            }

            let userStdNode = userNode.children.find((c) => c.standardId === stdId)
            const assigneeId = u?._id || u?.id
            
            const stdLinkedCodes = getLinkedCodesForOwner('standard', stdId, null, assigneeId, linksFromApi)
            const isStdLinkedDone = stdLinkedCodes.some(c => linkedTaskStatusMap[c])

            if (!userStdNode) {
              userStdNode = {
                id: `${userNode.id}-std-${stdId || userNode.children.length}`,
                level: 'standard',
                standardId: stdId,
                label: stdLabel,
                ownerBlockUserId: assigneeId || null,
                linkedTaskCodes: stdLinkedCodes,
                linkedTaskCompleted: isStdLinkedDone,
                children: [],
              }
              userNode.children.push(userStdNode)
            }

            const critLinkedCodes = getLinkedCodesForOwner(
                'criteria',
                stdId,
                critNode.criteriaId || critNode.id,
                assigneeId,
                linksFromApi
            )
            const isCritLinkedDone = critLinkedCodes.some(c => linkedTaskStatusMap[c])

            const critClone = {
              ...critNode,
              ownerBlockUserId: assigneeId || null,
              linkedTaskCodes: critLinkedCodes,
              linkedTaskCompleted: isCritLinkedDone,
            }

            userStdNode.children.push(critClone)
          })
        })
      })

      let userNodes = Array.from(userMap.values()).map((userNode) => {
        const assignee = userNode.assignee || {}
        const assigneeId = assignee._id || assignee.id || assignee.email
        const userKey = assigneeId || userNode.id.replace('user-', '')
        const completedReportCode = userKey
          ? codesMap[String(userKey)] || null
          : null

        const userReport = userKey
          ? reportsMapByUser[String(userKey)] || null
          : null

        return {
          ...userNode,
          completedReportCode,
          userReport,
        }
      })

      if (userNodes.length === 0) {
        const rawUsers = Array.isArray(task?.assignedTo) ? task.assignedTo : []
        userNodes = rawUsers.map((u, idx) => {
          const assigneeId = u?._id || u?.id

          const clonedStandards = standards.map((std) => {
            const stdLinkedCodes = getLinkedCodesForOwner(
                'standard',
                std.standardId || std.id,
                null,
                assigneeId,
                linksFromApi
            )
            const isStdLinkedDone = stdLinkedCodes.some((c) => linkedTaskStatusMap[c])

            const stdClone = {
              ...std,
              ownerBlockUserId: assigneeId || null,
              children: Array.isArray(std.children)
                ? std.children.map((c) => {
                    const critLinkedCodes = getLinkedCodesForOwner(
                      'criteria',
                      std.standardId || std.id,
                      c.criteriaId || c.id,
                      assigneeId,
                      linksFromApi
                    )
                    const isCritLinkedDone = critLinkedCodes.some((x) => linkedTaskStatusMap[x])
                    return {
                        ...c,
                        ownerBlockUserId: assigneeId || null,
                        linkedTaskCodes: critLinkedCodes,
                        linkedTaskCompleted: isCritLinkedDone,
                    }
                  })
                : [],
              linkedTaskCodes: stdLinkedCodes,
              linkedTaskCompleted: isStdLinkedDone,
            }

            return stdClone
          })

          const fallbackUserKey = assigneeId || u.email || idx
          const completedReportCode = fallbackUserKey
            ? userCompletedReportCodes[String(fallbackUserKey)] || null
            : null

          const userReport = fallbackUserKey
            ? reportsMapByUser[String(fallbackUserKey)] || null
            : null

          return {
            id: `user-fallback-${u._id || u.id || u.email || idx}`,
            level: 'user',
            name: u.fullName || u.name || u.email || 'Người được giao',
            assignee: u,
            children: clonedStandards,
            completedReportCode,
            userReport,
          }
        })
      }

      const rebuiltRoot = {
        ...originalRoot,
        id: originalRoot.id || originalRoot._id || 'overall_tdg',
        children: userNodes,
      }

      const structure = [rebuiltRoot]
      setTaskData({ structure, reportType: data.reportType })

      const expanded = {}
      expanded[rebuiltRoot.id] = true
      userNodes.forEach((userNode) => {
        expanded[userNode.id] = true
        ;(userNode.children || []).forEach((stdNode) => {
          expanded[stdNode.id] = true
        })
      })
      setExpandedNodes(expanded)
    } catch (error) {
      console.error('Error fetching task progress:', error)
      toast.error('Không thể tải dữ liệu tiến độ')
    } finally {
      setLoading(false)
    }
  }

  const toggleNode = (nodeId) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }))
  }

  const handleTick = async (node, completed) => {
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

      setTaskData((prev) => {
        if (!prev || !Array.isArray(prev.structure)) return prev

        const updateNode = (n) => {
          if (!n) return n
          let changed = false
          let next = n

          if (n.id === node.id) {
            next = { ...n, completedTick: completed }
            changed = true
          }

          if (Array.isArray(n.children) && n.children.length > 0) {
            const newChildren = n.children.map(updateNode)
            if (newChildren.some((c, idx) => c !== n.children[idx])) {
              next = changed ? next : { ...n }
              next.children = newChildren
              changed = true
            }
          }

          return changed ? next : n
        }

        return {
          ...prev,
          structure: prev.structure.map(updateNode),
        }
      })
    } catch (error) {
      console.error('Update progress tick error:', error)
      toast.error('Không cập nhật được trạng thái hoàn thành')
    }
  }

  const handleLinkTask = async (node, taskCodes) => {
    try {
      const ownerUserId =
        node.ownerBlockUserId ||
        (node.assignee && (node.assignee._id || node.assignee.id)) ||
        currentUserId

      const stdId =
        typeof node.standardId === 'object'
          ? node.standardId?._id || node.standardId?.id
          : node.standardId

      const critId =
        typeof node.criteriaId === 'object'
          ? node.criteriaId?._id || node.criteriaId?.id
          : node.criteriaId

      const res = await apiMethods.tasks.updateProgressLinks(task._id, {
        ownerUserId,
        level: node.level,
        standardId: stdId,
        criteriaId: critId,
        taskCodes,
      })

      const updatedLinks = res?.data?.data
      if (Array.isArray(updatedLinks)) {
        setLinkedChildTasks(updatedLinks)
      }

      fetchTaskProgress(task._id)
    } catch (error) {
      console.error('Update progress links error:', error)
      toast.error('Không lưu được danh sách mã task liên kết')
    }
  }

  const exportTaskProgressToExcel = () => {
    try {
      if (!taskData || !Array.isArray(taskData.structure) || taskData.structure.length === 0) {
        toast.error('Không có dữ liệu để xuất Excel')
        return
      }

      const rows = []

      rows.push(['', '', '', 'Tổng quan nhiệm vụ'])

      rows.push([
        'Báo cáo TĐG',
        'Mục',
        'Nội dung',
        'Mã nhiệm vụ đính kèm',
        'Mã báo cáo đã duyệt',
        'Trạng thái',
      ])

      const root = taskData.structure[0]
      const taskTitle =
        task?.description || task?.taskCode || root?.label || root?.name || 'Báo cáo TĐG'

      const pushRow = (baocao, muc, noidung, maTask, maBaoCao, trangThai) => {
        rows.push([
          baocao || '',
          muc || '',
          noidung || '',
          maTask || '',
          maBaoCao || '',
          trangThai || '',
        ])
      }

      pushRow('Báo cáo TĐG', '', taskTitle, '', '', '')

      const structure = taskData.structure

      structure.forEach((rootNode) => {
        ;(rootNode.children || []).forEach((userNode, userIdx) => {
          const userLabel = userNode.name || `Người dùng ${userIdx + 1}`
          const userReportCode = userNode.completedReportCode || ''
          const userStatus = userReportCode ? 'Hoàn thành' : ''

          pushRow('', `${userIdx + 1}`, userLabel, '', userReportCode, userStatus)

          ;(userNode.children || []).forEach((stdNode, stdIdx) => {
            const stdLabel = stdNode.label || stdNode.name || 'Tiêu chuẩn'
            const stdCode = Array.isArray(stdNode.linkedTaskCodes)
              ? stdNode.linkedTaskCodes[0]
              : ''
            const stdDone = stdNode.linkedTaskCompleted || stdNode.completedTick
            const stdStatus = stdDone ? 'Hoàn thành' : ''

            pushRow(
              '',
              `${userIdx + 1}.${stdIdx + 1}`,
              stdLabel,
              stdCode,
              userReportCode,
              stdStatus,
            )

            ;(stdNode.children || []).forEach((critNode, critIdx) => {
              const critLabel = critNode.label || critNode.name || 'Tiêu chí'
              const critCode = Array.isArray(critNode.linkedTaskCodes)
                ? critNode.linkedTaskCodes[0]
                : ''
              const critDone = !!critNode.completedTick || !!critNode.linkedTaskCompleted
              const critStatus = critDone ? 'Hoàn thành' : ''

              pushRow(
                '',
                `${userIdx + 1}.${stdIdx + 1}.${critIdx + 1}`,
                critLabel,
                critCode,
                userReportCode,
                critStatus,
              )
            })
          })
        })
      })

      const ws = XLSX.utils.aoa_to_sheet(rows)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Tien do TĐG')

      const filename = `${task?.taskCode || 'tien-do-tdg'}.xlsx`
      XLSX.writeFile(wb, filename)
    } catch (err) {
      console.error('Export Excel error:', err)
      toast.error('Không xuất được Excel')
    }
  }

  const handleCopySummaryValue = async (value, label) => {
    try {
      const text = value == null ? '' : String(value)
      if (!text.trim()) {
        toast.error(`Không có dữ liệu để sao chép: ${label}`)
        return
      }
      await navigator.clipboard.writeText(text)
      toast.success(`Đã sao chép: ${label}`)
    } catch (err) {
      console.error('Copy summary value error:', err)
      toast.error('Không thể sao chép')
    }
  }

  const displayedStartDate = task?.startDate || task?.createdAt || null
  const programName = task?.programId?.name || task?.programId?.title || task?.programId?.programName || ''
  const academicYearName = task?.academicYearId?.name || ''
  const academicYearCode = task?.academicYearId?.code || ''
  const academicYearLabel = academicYearName ? (academicYearCode ? `${academicYearName} (${academicYearCode})` : academicYearName) : ''
  const programSubCycleName = task?.programSubCycleId?.name || ''

  if (!task) return null

  return (
    <div className="space-y-6">
      {/* Header đồng bộ theo trang reports/reports với màu xanh da trời */}
      <PageHeader
        title="Theo dõi tiến độ"
        icon={Activity}
        subtitle={task?.taskCode}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={FileText}
              label="Xuất Excel"
              onClick={exportTaskProgressToExcel}
            />
            {onClose && (
              <PageHeaderButton
                variant="secondary"
                icon={ArrowLeft}
                label="Quay lại"
                onClick={onClose}
              />
            )}
          </>
        }
      />

      {/* Thông tin mô tả nhiệm vụ */}
      {task?.description && (
        <div className="bg-white dark:bg-slate-900 rounded-xl px-4 py-3 border border-sky-100 dark:border-white/10 shadow-2xs flex items-center gap-3">
          <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wide">
              Nhiệm vụ: {task.taskCode}
            </div>
            <div className="text-sm sm:text-base font-bold text-gray-800 dark:text-slate-100 truncate" title={task.description}>
              {task.description}
            </div>
          </div>
        </div>
      )}

      {/* 5 mục thông tin tổng quan nhỏ gọn, dòng tiêu mục trên kèm icon bên trái, bên dưới là button nội dung */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {/* 1. Chuyên đề */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs flex flex-col justify-between hover:border-sky-300 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 dark:bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 border border-sky-200/60 dark:border-sky-500/20">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
              Chuyên đề
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleCopySummaryValue(programName || '-', 'Chuyên đề')}
            className="w-full text-left px-3 py-2 rounded-lg bg-sky-50/70 hover:bg-sky-100/90 dark:bg-sky-950/30 dark:hover:bg-sky-900/40 border border-sky-200 hover:border-sky-300 dark:border-sky-500/30 dark:hover:border-sky-500/50 transition-all group flex items-center justify-between gap-1.5 shadow-2xs"
            title={`Click để sao chép: ${programName || '-'}`}
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-300">
              {programName || '-'}
            </span>
            <Copy className="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-600 dark:text-sky-500 dark:group-hover:text-sky-300 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>

        {/* 2. Chu kỳ */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs flex flex-col justify-between hover:border-sky-300 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 dark:bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 border border-sky-200/60 dark:border-sky-500/20">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
              Chu kỳ
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleCopySummaryValue(academicYearLabel || '-', 'Chu kỳ')}
            className="w-full text-left px-3 py-2 rounded-lg bg-sky-50/70 hover:bg-sky-100/90 dark:bg-sky-950/30 dark:hover:bg-sky-900/40 border border-sky-200 hover:border-sky-300 dark:border-sky-500/30 dark:hover:border-sky-500/50 transition-all group flex items-center justify-between gap-1.5 shadow-2xs"
            title={`Click để sao chép: ${academicYearLabel || '-'}`}
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-300">
              {academicYearLabel || '-'}
            </span>
            <Copy className="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-600 dark:text-sky-500 dark:group-hover:text-sky-300 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>

        {/* 3. Giai đoạn */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs flex flex-col justify-between hover:border-sky-300 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 dark:bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 border border-sky-200/60 dark:border-sky-500/20">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
              Giai đoạn
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleCopySummaryValue(programSubCycleName || '-', 'Giai đoạn')}
            className="w-full text-left px-3 py-2 rounded-lg bg-sky-50/70 hover:bg-sky-100/90 dark:bg-sky-950/30 dark:hover:bg-sky-900/40 border border-sky-200 hover:border-sky-300 dark:border-sky-500/30 dark:hover:border-sky-500/50 transition-all group flex items-center justify-between gap-1.5 shadow-2xs"
            title={`Click để sao chép: ${programSubCycleName || '-'}`}
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-300">
              {programSubCycleName || '-'}
            </span>
            <Copy className="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-600 dark:text-sky-500 dark:group-hover:text-sky-300 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>

        {/* 4. Ngày giao */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs flex flex-col justify-between hover:border-sky-300 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 dark:bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 border border-sky-200/60 dark:border-sky-500/20">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
              Ngày giao
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleCopySummaryValue(displayedStartDate ? formatDate(displayedStartDate) : '-', 'Ngày giao')}
            className="w-full text-left px-3 py-2 rounded-lg bg-sky-50/70 hover:bg-sky-100/90 dark:bg-sky-950/30 dark:hover:bg-sky-900/40 border border-sky-200 hover:border-sky-300 dark:border-sky-500/30 dark:hover:border-sky-500/50 transition-all group flex items-center justify-between gap-1.5 shadow-2xs"
            title={`Click để sao chép: ${displayedStartDate ? formatDate(displayedStartDate) : '-'}`}
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-300">
              {displayedStartDate ? formatDate(displayedStartDate) : '-'}
            </span>
            <Copy className="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-600 dark:text-sky-500 dark:group-hover:text-sky-300 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>

        {/* 5. Hạn nộp */}
        <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs flex flex-col justify-between hover:border-sky-300 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-lg bg-sky-50 dark:bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0 border border-sky-200/60 dark:border-sky-500/20">
              <Clock className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
              Hạn nộp
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleCopySummaryValue(task?.dueDate ? formatDate(task.dueDate) : '-', 'Hạn nộp')}
            className="w-full text-left px-3 py-2 rounded-lg bg-sky-50/70 hover:bg-sky-100/90 dark:bg-sky-950/30 dark:hover:bg-sky-900/40 border border-sky-200 hover:border-sky-300 dark:border-sky-500/30 dark:hover:border-sky-500/50 transition-all group flex items-center justify-between gap-1.5 shadow-2xs"
            title={`Click để sao chép: ${task?.dueDate ? formatDate(task.dueDate) : '-'}`}
          >
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-300">
              {task?.dueDate ? formatDate(task.dueDate) : '-'}
            </span>
            <Copy className="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-600 dark:text-sky-500 dark:group-hover:text-sky-300 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </div>

      {/* 3 chỉ số thống kê */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="flex items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-xl px-5 py-4 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs hover:border-sky-300 transition-all">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Thành viên nhóm chuyên trách
            </div>
            <div className="mt-2 text-3xl font-extrabold text-sky-600 dark:text-sky-400 leading-none">
              {reportStats.totalReporters}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl border border-sky-200 bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-xl px-5 py-4 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs hover:border-sky-300 transition-all">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Tổng số báo cáo
            </div>
            <div className="mt-2 text-3xl font-extrabold text-sky-600 dark:text-sky-400 leading-none">
              {reportStats.totalReports}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl border border-sky-200 bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-xl px-5 py-4 border border-sky-200/80 dark:border-sky-500/30 shadow-2xs hover:border-sky-300 transition-all">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Tiêu chí hoàn thành
            </div>
            <div className="mt-2 text-3xl font-extrabold text-sky-600 dark:text-sky-400 leading-none">
              {reportStats.completedCriteria}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl border border-sky-200 bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <div
          className={`bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 min-h-[400px] min-w-0 ${
            selectedReport ? 'lg:w-[44%]' : 'lg:w-full'
          }`}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400 dark:text-slate-500">
              <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm font-medium">Đang tải dữ liệu...</p>
            </div>
          ) : taskData?.structure?.length > 0 ? (
            <div className="space-y-6">
              {taskData.structure.map((root) => {
                const rootExpanded = expandedNodes[root.id];
                return (
                  <div key={root.id} className={`border border-sky-100 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 ${rootExpanded ? 'shadow-md' : 'shadow-sm'}`}>
                    <div
                      onClick={() => toggleNode(root.id)}
                      className="w-full flex items-center justify-between px-5 py-4 bg-sky-50/60 dark:bg-sky-900/20 cursor-pointer hover:bg-sky-100/60 dark:hover:bg-sky-900/30 transition-all min-h-[80px]"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2.5 rounded-xl bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400`}>
                          {rootExpanded ? <FolderOpen className="w-6 h-6" /> : <Folder className="w-6 h-6" />}
                        </div>
                        <div className="flex flex-col items-start">
                          <span
                            className="font-bold text-gray-800 dark:text-slate-100 text-lg truncate max-w-xs"
                            title={root.label || root.name || 'Báo cáo TĐG'}
                          >
                            {root.label || root.name || 'Báo cáo TĐG'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="px-3 py-1.5 rounded-full bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 text-xs font-bold">
                          {(root.children || []).length} người
                        </div>
                        {isTaskCreator && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowTaskModal(true);
                            }}
                            className="p-2 rounded-lg bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-600 border border-sky-200 dark:border-slate-600 transition-all shadow-sm"
                            title="Chỉnh sửa nhiệm vụ"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {rootExpanded ? (
                          <ChevronDown className="w-5 h-5 text-gray-400 dark:text-slate-500" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-400 dark:text-slate-500" />
                        )}
                      </div>
                    </div>

                    {rootExpanded && (
                      <div className="border-t border-sky-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 pl-6">
                        {(root.children || []).map((userNode) => (
                          <NodeItem
                            key={userNode.id}
                            node={userNode}
                            level="user"
                            onToggle={toggleNode}
                            expandedNodes={expandedNodes}
                            onTick={handleTick}
                            onLinkTask={handleLinkTask}
                            isTaskCreator={isTaskCreator}
                            currentUserId={currentUserId}
                            onAssign={openAssignModal}
                            completedReportCode={userNode.completedReportCode}
                            userReport={userNode.userReport}
                            onWriteReport={handleWriteReportForUser}
                            onSubmitReport={handleSubmitReportForUser}
                            onSelectReport={handleSelectReport}
                            taskReportType={taskData?.reportType || task?.reportType}
                            parentTask={task}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 bg-gray-50 dark:bg-slate-900 rounded-2xl border-2 border-dashed border-gray-200 dark:border-slate-700">
              <FileText className="w-16 h-16 text-gray-300 dark:text-slate-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-1">Chưa có hạng mục nào</h3>
              <p className="text-gray-500 dark:text-slate-400">Danh sách theo dõi tiến độ đang trống</p>
            </div>
          )}
        </div>

        {selectedReport && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 min-h-[400px] min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                  Nội dung báo cáo
                </div>
                <div className="font-semibold text-gray-900 dark:text-slate-100 truncate" title={selectedReportDetail?.title || selectedReport?.title || ''}>
                  {selectedReportDetail?.code ? `${selectedReportDetail.code} - ` : ''}{selectedReportDetail?.title || selectedReport?.title || '---'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedReport(null)
                  setSelectedReportDetail(null)
                }}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-all text-gray-500 dark:text-slate-400"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingSelectedReport ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-slate-500">
                <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-sm font-medium">Đang tải nội dung báo cáo...</p>
              </div>
            ) : (
              <div
                className="p-6 sm:p-8 !bg-white !text-black overflow-x-auto"
                style={{ backgroundColor: '#ffffff', color: '#000000' }}
              >
                <div
                  className="report-typography-content w-full !bg-white !text-black"
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                  dangerouslySetInnerHTML={{
                    __html: stripCriteriaEvalHintsFromContent(selectedReportDetail?.content || ''),
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {showTaskModal && task && (
        <TaskModal
          task={task}
          onClose={() => setShowTaskModal(false)}
          onSuccess={async () => {
            await fetchTaskProgress(task._id);
            setShowTaskModal(false);
          }}
          programId={task?.programId?._id || task?.programId || ''}
        />
      )}
      {showAssignModal && assignContext && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 dark:bg-black/70">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100">
                Giao nhiệm vụ báo cáo {assignContext.reportType === 'standard' ? 'Tiêu chuẩn' : 'Tiêu chí'}
              </h3>
              <button
                onClick={closeAssignModal}
                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-all"
              >
                <X className="w-5 h-5 text-gray-500 dark:text-slate-400" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 rounded-xl p-4 text-sm text-gray-700 dark:text-slate-300">
                <div>
                  Tiêu chuẩn: <span className="font-semibold text-sky-700 dark:text-sky-400">{assignContext.standardLabel}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                  Bạn có thể giao nhiệm vụ Tiêu chuẩn hoặc các báo cáo Tiêu chí cho bất kỳ Thành viên nhóm chuyên trách phù hợp nào.
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Mô tả nhiệm vụ <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-600 text-gray-900 dark:text-slate-100"
                  placeholder="Nhập mô tả chi tiết nhiệm vụ..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Hạn hoàn thành (ngày và giờ) <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  step="1"
                  className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-600 text-gray-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
                  Chọn Thành viên nhóm chuyên trách <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-gray-200 dark:border-slate-700 rounded-xl p-4 space-y-2 max-h-64 overflow-y-auto bg-gray-50 dark:bg-slate-900">
                  <div className="mb-3">
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Tìm theo tên hoặc email..."
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                  </div>

                  {isLoadingUsers ? (
                    <div className="flex items-center justify-center py-4 text-sm text-gray-600 dark:text-slate-400">
                      <div className="w-4 h-4 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mr-2" />
                      Đang tải danh sách...
                    </div>
                  ) : (
                    (availableUsers || [])
                      .filter((user) => {
                        const term = userSearch.trim().toLowerCase()
                        if (!term) return true
                        return (
                          (user.fullName || '').toLowerCase().includes(term) ||
                          (user.email || '').toLowerCase().includes(term)
                        )
                      })
                      .map((user) => {
                        const uid = user._id || user.id

                        const checked = selectedUsers.some(
                          (u) => (u._id || u.id) === uid
                        )

                        return (
                          <label
                            key={uid}
                            className="flex items-center justify-between p-2 rounded-lg transition-colors cursor-pointer hover:bg-white dark:hover:bg-slate-800"
                          >
                            <span className="text-sm font-medium text-gray-800 dark:text-slate-200">
                              {user.fullName} ({user.email})
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectUser(user)}
                              className="h-4 w-4 text-sky-600 border-gray-300 rounded focus:ring-sky-500"
                            />
                          </label>
                        )
                      })
                  )}
                </div>
                <p className="text-xs text-gray-600 dark:text-slate-400 mt-2">
                  Đã chọn: <span className="font-semibold text-sky-600 dark:text-sky-400">{selectedUsers.length}</span> người
                </p>
              </div>

              <div className="flex space-x-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                <button
                  onClick={closeAssignModal}
                  disabled={isSubmittingAssign}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 text-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  onClick={submitAssign}
                  disabled={
                    isSubmittingAssign ||
                    !taskDescription.trim() ||
                    !dueDate ||
                    selectedUsers.length === 0
                  }
                  className="flex-1 px-4 py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold shadow-sm transition-all"
                >
                  {isSubmittingAssign ? 'Đang giao...' : 'Giao nhiệm vụ'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {typeof window !== 'undefined' && showReportActionModal
        ? createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm">
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-slate-100">Báo cáo của bạn</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowReportActionModal(false)
                      setReportActionContext(null)
                    }}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-all"
                  >
                    <X className="w-5 h-5 text-gray-500 dark:text-slate-400" />
                  </button>
                </div>

                {reportActionContext?.report?._id ? (
                  <div className="space-y-4">
                    <div className="text-sm text-gray-700 dark:text-slate-300">
                      Đã có báo cáo:{' '}
                      <span className="font-mono font-semibold">
                        {reportActionContext.report.code || reportActionContext.report._id}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setShowReportActionModal(false)
                          handleContinueEditReport(reportActionContext.report)
                        }}
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold transition-all shadow-xs"
                      >
                        Tiếp tục sửa
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await handleSubmitReportForUser(reportActionContext.userNode, reportActionContext.report)
                          setShowReportActionModal(false)
                          setReportActionContext(null)
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-sm font-medium"
                      >
                        Nộp báo cáo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-sm text-gray-700 dark:text-slate-300">
                      Bạn chưa có báo cáo cho nhiệm vụ này.
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowReportActionModal(false)
                          setReportActionContext(null)
                          handleCreateNewFromTask()
                        }}
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold transition-all shadow-xs"
                      >
                        Tạo báo cáo mới
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  )
}

export default TaskProgressModal
