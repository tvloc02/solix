import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { createPortal } from 'react-dom'

export default function RoundedSelect({
  value,
  onChange,
  options,
  error,
  placeholder,
  getLabel,
  disabled,
  onOpen,
  className,
  menuClassName,
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const buttonRef = useRef(null)
  const dropdownRef = useRef(null)
  const [dropdownRect, setDropdownRect] = useState(null)

  const labelFn = useMemo(() => getLabel || ((o) => o?.name ?? o?.label ?? ''), [getLabel])
  const selected = useMemo(() => (Array.isArray(options) ? options.find((o) => String(o?._id) === String(value)) : null), [options, value])

  useEffect(() => {
    const handleClickOutside = (event) => {
      const target = event.target
      if (containerRef.current && containerRef.current.contains(target)) return
      if (dropdownRef.current && dropdownRef.current.contains(target)) return
      setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (!open) return

    const updateRect = () => {
      const el = buttonRef.current
      if (!el || typeof el.getBoundingClientRect !== 'function') return
      const r = el.getBoundingClientRect()
      setDropdownRect({ left: r.left, top: r.bottom, width: r.width })
    }

    updateRect()
    window.addEventListener('scroll', updateRect, true)
    window.addEventListener('resize', updateRect)

    return () => {
      window.removeEventListener('scroll', updateRect, true)
      window.removeEventListener('resize', updateRect)
    }
  }, [open])

  const handleSelect = (id) => {
    if (disabled) return
    onChange?.(id)
    setOpen(false)
  }

  return (
    <div className={`relative ${className || ''}`} ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          if (disabled) return
          setOpen((prev) => {
            const next = !prev
            if (next && typeof onOpen === 'function') onOpen()
            return next
          })
        }}
        disabled={disabled}
        className={`w-full px-4 py-3 border rounded-xl text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white dark:bg-slate-900 ${
          disabled
            ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed dark:border-white/20 dark:bg-slate-800 dark:text-slate-400'
            : error
              ? 'border-red-300 bg-red-50 dark:border-red-400/40 dark:bg-red-500/10'
              : 'border-gray-200 dark:border-white/20'
        }`}
      >
        <span className={`flex-1 min-w-0 pr-2 truncate ${selected ? 'text-gray-900 dark:text-slate-100' : 'text-gray-400 dark:text-slate-400'}`}>
          {selected ? labelFn(selected) : placeholder || 'Chọn...'}
        </span>
        <ChevronDown className="ml-2 w-4 h-4 text-gray-400 dark:text-slate-400 flex-shrink-0" />
      </button>

      {open && !disabled &&
        (typeof document !== 'undefined' && dropdownRect
          ? createPortal(
            <div
              ref={dropdownRef}
              className={`fixed z-[10050] bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-white/20 max-h-60 overflow-auto ${menuClassName || ''}`}
              style={{ left: dropdownRect.left, top: dropdownRect.top + 8, width: dropdownRect.width }}
            >
              {options.map((option) => (
                <div
                  key={option._id}
                  onClick={() => handleSelect(option._id)}
                  className={`px-4 py-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-white/10 transition-all text-sm ${
                    String(option._id) === String(value)
                      ? 'bg-blue-50 text-blue-700 dark:bg-white/10 dark:text-slate-100'
                      : 'text-gray-700 dark:text-slate-200'
                  }`}
                >
                  {labelFn(option)}
                </div>
              ))}
            </div>,
            document.body
          )
          : (
            <div className={`absolute z-[10003] mt-2 w-full bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-gray-200 dark:border-white/20 max-h-60 overflow-auto ${menuClassName || ''}`}>
              {options.map((option) => (
                <div
                  key={option._id}
                  onClick={() => handleSelect(option._id)}
                  className={`px-4 py-3 cursor-pointer hover:bg-blue-50 dark:hover:bg-white/10 transition-all text-sm ${
                    String(option._id) === String(value)
                      ? 'bg-blue-50 text-blue-700 dark:bg-white/10 dark:text-slate-100'
                      : 'text-gray-700 dark:text-slate-200'
                  }`}
                >
                  {labelFn(option)}
                </div>
              ))}
            </div>
          )
        )}
    </div>
  )
}

