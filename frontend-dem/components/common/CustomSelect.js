import { useState, useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

export default function CustomSelect({
    value,
    onChange,
    placeholder,
    options,
    disabled = false,
    className = '',
    error = false
}) {
    const [isOpen, setIsOpen] = useState(false)
    const selected = options.find(o => o.value === value)
    const selectRef = useRef(null);

    const handleSelectClick = () => {
        if (!disabled) {
            setIsOpen(prev => !prev);
        }
    };
    
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (selectRef.current && !selectRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    return (
        <div className={`relative ${className}`} ref={selectRef}>
            <button
                type="button"
                disabled={disabled}
                onClick={handleSelectClick}
                className={`w-full px-4 py-3 border rounded-xl text-sm flex items-center justify-between transition-all bg-white dark:bg-slate-950 text-gray-900 dark:text-slate-100 ${
                    error ? 'border-red-500 bg-red-50 dark:bg-red-500/10' : 'border-gray-200 dark:border-white/40'
                } ${disabled ? 'bg-gray-100 dark:bg-slate-800 cursor-not-allowed' : 'hover:bg-gray-50 dark:hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'}`}
            >
                <span className={`truncate ${!selected ? 'text-gray-400 dark:text-slate-500' : 'text-gray-800 dark:text-slate-100 font-medium'}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <ChevronDown className={`w-4 h-4 ml-2 text-gray-400 dark:text-slate-400 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-blue-500' : ''}`} />
            </button>

            {isOpen && !disabled && (
                <div className="absolute left-0 right-0 mt-2 w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200/80 dark:border-white/20 max-h-64 overflow-auto custom-scrollbar z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
                    {placeholder && (
                        <button
                            type="button"
                            onClick={() => {
                                onChange('')
                                setIsOpen(false)
                            }}
                            className={`w-full text-left px-3 py-2 text-sm rounded-xl transition-all ${
                                !value ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-900/30' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                            }`}
                        >
                            {placeholder}
                        </button>
                    )}
                    {options.map(opt => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                                onChange(opt.value)
                                setIsOpen(false)
                            }}
                            className={`w-full text-left px-3 py-2.5 text-sm rounded-xl transition-all flex items-center justify-between ${
                                value === opt.value 
                                    ? 'text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-900/30' 
                                    : 'text-gray-700 dark:text-slate-200 hover:bg-blue-50/50 dark:hover:bg-slate-800/80'
                            }`}
                        >
                            <span className="truncate">{opt.label}</span>
                            {value === opt.value && (
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 ml-2 shrink-0"></span>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
