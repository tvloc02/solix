import { useState, useRef, useEffect } from 'react'
import { BookOpen, Award, Target, FileText, Folder, ChevronDown, Calendar, Layers } from 'lucide-react'

const FilterDropdown = ({
    label,
    icon: Icon,
    value,
    options,
    onChange,
    placeholder,
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false)
    const ref = useRef(null)

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const selected = options.find(o => o.value === value)

    return (
        <div
            className={`relative bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 p-3 sm:px-4 flex items-center justify-between gap-3 transition-colors ${
                isOpen ? 'z-30 ring-1 ring-sky-500/20' : 'z-10'
            }`}
            ref={ref}
        >
            <label className="text-sm font-semibold text-gray-700 dark:text-slate-200 whitespace-nowrap flex items-center gap-1.5 shrink-0 select-none">
                <Icon className="h-4 w-4 text-sky-500 dark:text-sky-400 shrink-0" />
                <span>{label}</span>
                <span className="text-red-500">*</span>
            </label>

            <div className="relative flex-1 min-w-0">
                <button
                    type="button"
                    onClick={() => {
                        if (disabled) return
                        setIsOpen(prev => !prev)
                    }}
                    disabled={disabled}
                    className={`w-full px-3.5 py-2 border border-gray-200 dark:border-white/40 rounded-xl bg-gray-50 dark:bg-slate-800 text-sm flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all ${
                        disabled
                            ? 'opacity-70 cursor-not-allowed'
                            : 'hover:bg-gray-100 dark:hover:bg-slate-700'
                    }`}
                >
                    <span className={`truncate text-left ${!selected ? 'text-gray-400 dark:text-slate-500' : 'text-gray-800 dark:text-slate-100 font-medium'}`}>
                        {selected ? selected.label : placeholder}
                    </span>
                    <ChevronDown className="h-4 w-4 text-gray-400 dark:text-slate-400 ml-2 shrink-0" />
                </button>

                {isOpen && !disabled && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 w-full bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-white/40 max-h-64 overflow-auto z-40">
                        <button
                            type="button"
                            onClick={() => {
                                onChange('')
                                setIsOpen(false)
                            }}
                            className={`w-full text-left px-4 py-2.5 text-sm hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors ${
                                !selected ? 'text-sky-600 dark:text-sky-400 font-semibold bg-sky-50/60 dark:bg-sky-500/10' : 'text-gray-700 dark:text-slate-200'
                            }`}
                        >
                            {placeholder}
                        </button>
                        {options.map(opt => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                    onChange(opt.value)
                                    setIsOpen(false)
                                }}
                                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors ${
                                    value === opt.value ? 'text-sky-600 dark:text-sky-400 font-semibold bg-sky-50/60 dark:bg-sky-500/10' : 'text-gray-700 dark:text-slate-200'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default function EvidenceTreeStatistics({
    statistics,
    selectedProgram,
    programs,
    onProgramChange,
    selectedAcademicYearId,
    academicYears,
    onAcademicYearChange,
    selectedProgramSubCycleId,
    programSubCycles,
    onProgramSubCycleChange,
    programLocked = false,
}) {
    const StatBox = ({ icon: Icon, label, value }) => (
        <div className="flex items-center p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-white/40 hover:border-sky-300 dark:hover:border-sky-500/30 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-sky-400 to-sky-600 text-white border-2 border-sky-400 shadow-sm shadow-sky-500/20">
                <Icon className="w-6 h-6" />
            </div>
            <div className="ml-4 min-w-0">
                <div className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide truncate">{label}</div>
                <div className="mt-1 text-2xl md:text-3xl font-bold text-gray-900 dark:text-slate-100">{value}</div>
            </div>
        </div>
    )

    return (
        <div className="space-y-4">
            {/* 4 Statistics Cards - Tiêu chuẩn, Tiêu chí, Minh chứng, Files (Placed on top, Sky Blue) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBox
                    icon={Award}
                    label="Tổng Tiêu chuẩn"
                    value={statistics?.totalStandards ?? 0}
                />
                <StatBox
                    icon={Target}
                    label="Tổng Tiêu chí"
                    value={statistics?.totalCriteria ?? 0}
                />
                <StatBox
                    icon={FileText}
                    label="Tổng Minh chứng"
                    value={statistics?.totalEvidences ?? 0}
                />
                <StatBox
                    icon={Folder}
                    label="Tổng Files"
                    value={statistics?.totalFiles ?? 0}
                />
            </div>

            {/* Selectors: Chu kỳ & Giai đoạn (Single row per item: label on left, select on right) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FilterDropdown
                    label="Chu kỳ"
                    icon={Calendar}
                    value={selectedAcademicYearId}
                    onChange={onAcademicYearChange}
                    placeholder="Chọn Chu kỳ"
                    options={(Array.isArray(academicYears) ? academicYears : []).map((y) => ({
                        value: y?._id || y?.id,
                        label: `${y?.name || ''}${y?.code ? ` (${y.code})` : ''}`.trim() || (y?._id || y?.id)
                    }))}
                />

                <FilterDropdown
                    label="Giai đoạn"
                    icon={Layers}
                    value={selectedProgramSubCycleId}
                    onChange={onProgramSubCycleChange}
                    placeholder="Chọn Giai đoạn"
                    options={(Array.isArray(programSubCycles) ? programSubCycles : []).map((s) => ({
                        value: s?._id || s?.id,
                        label: `${s?.name || ''}${s?.code ? ` (${s.code})` : ''}`.trim() || (s?._id || s?.id)
                    }))}
                />
            </div>
        </div>
    )
}