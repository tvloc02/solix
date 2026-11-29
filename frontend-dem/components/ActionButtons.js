import React from 'react';
import { CheckSquare, Link2, Square, UserPlus } from 'lucide-react';

const ActionButton = ({
                          icon: Icon,
                          label,
                          onClick,
                          variant = 'primary',
                          size = 'md',
                          disabled = false,
                          title,
                          inline = false,
                          className = ''
                      }) => {
    const buttonTitle = title || label;

    const baseStyle = {
        bg: 'bg-gradient-to-br from-white to-sky-50 dark:from-slate-800 dark:to-slate-850',
        border: 'border border-sky-600 dark:border-sky-500 hover:border-sky-700 dark:hover:border-sky-400',
        icon: 'text-sky-600 dark:text-sky-400',
        shadow: 'shadow-sm',
        hover: 'hover:from-sky-50 hover:to-sky-100 dark:hover:from-slate-750 dark:hover:to-slate-800',
        ring: 'focus:ring-sky-400 dark:focus:ring-sky-600'
    };

    const dangerStyle = {
        bg: 'bg-gradient-to-br from-white to-red-50 dark:from-slate-800 dark:to-slate-850',
        border: 'border border-red-500 dark:border-red-500 hover:border-red-600 dark:hover:border-red-400',
        icon: 'text-red-600 dark:text-red-400',
        shadow: 'shadow-sm',
        hover: 'hover:from-red-50 hover:to-red-100 dark:hover:from-slate-750 dark:hover:to-slate-800',
        ring: 'focus:ring-red-400 dark:focus:ring-red-600'
    };

    const variants = {
        view: { ...baseStyle },
        add: { ...baseStyle },
        edit: { ...baseStyle },
        delete: { ...dangerStyle },
        danger: { ...dangerStyle },
        red: { ...dangerStyle },
        primary: { ...baseStyle },
        secondary: { ...baseStyle },
        default: { ...baseStyle },
        blue: { ...baseStyle },
        sky: { ...baseStyle },
        success: { ...baseStyle },
        green: { ...baseStyle },
        warning: { ...baseStyle },
        pink: { ...baseStyle },
        purple: { ...baseStyle },
        lock: { ...baseStyle },
        menu_trigger: { ...baseStyle },
        CheckSquare: { ...baseStyle },
    };

    const sizes = {
        sm: {
            button: 'w-9 h-9',
            icon: 16,
            text: 'text-[10px]'
        },
        md: {
            button: 'w-12 h-12',
            icon: 20,
            text: 'text-sm'
        },
        lg: {
            button: 'w-14 h-14',
            icon: 24,
            text: 'text-base'
        }
    };

    const currentVariant = variants[variant] || variants.primary;
    const currentSize = sizes[size] || sizes.md;

    const buttonEl = (
        <button
            onClick={disabled ? undefined : onClick}
            disabled={disabled}
            title={buttonTitle}
            className={`
          ${currentSize.button}
          ${currentVariant.bg}
          ${currentVariant.border || baseStyle.border}
          rounded-xl
          flex items-center justify-center
          transition-all duration-300
          focus:outline-none
          relative
          group
          ${disabled 
              ? 'opacity-40 cursor-not-allowed shadow-none pointer-events-auto' 
              : `${currentVariant.hover} ${currentVariant.shadow || baseStyle.shadow} transform hover:scale-105 active:scale-95 focus:ring-2 ${currentVariant.ring}`
          }
          ${className}
        `}
        >
            {!disabled && (
                <div className="absolute inset-0 rounded-xl bg-white/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            )}
            {Icon ? (
                <Icon
                    size={currentSize.icon}
                    className={`${currentVariant.icon} relative z-10`}
                    strokeWidth={2.5}
                />
            ) : (
                <span className={`relative z-10 ${currentVariant.icon} ${currentSize.text} font-semibold`}>
                    {label || ''}
                </span>
            )}
        </button>
    );

    if (inline) return buttonEl;

    return (
        <div className="flex flex-col items-center gap-1">
            {buttonEl}
            {label && Icon && (
                <span className={`${currentSize.text} font-medium text-center leading-tight max-w-[60px] ${disabled ? 'text-gray-400 dark:text-slate-600 opacity-70' : 'text-gray-600 dark:text-slate-300'}`}>
          {label}
        </span>
            )}
        </div>
    );
};

const GiaoNhiemVuIcon = UserPlus;
const GanTaskIcon = Link2;
const HoanThanhIcon = CheckSquare;
const HoanThanhUncheckedIcon = Square;

export { ActionButton, GiaoNhiemVuIcon, GanTaskIcon, HoanThanhIcon, HoanThanhUncheckedIcon };
