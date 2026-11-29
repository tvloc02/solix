import React from 'react';

/**
 * ActionButton - Component nút bấm hành động chuẩn theo mẫu DEM
 * Tích hợp chuẩn giao diện thích ứng theo CSS Variables của bộ bảng màu đang chọn
 */
const ActionButton = ({
  icon: Icon,
  label,
  onClick,
  variant = 'primary',
  size = 'sm',
  disabled = false,
  title,
  inline = true,
  className = ''
}) => {
  const buttonTitle = title || label || '';

  // Bảng kiểu dáng thích ứng động theo CSS Variables của bảng màu
  // Tất cả các nút hành động (view, edit, add, lock) dùng cùng 1 màu chủ đạo active, trừ nút delete/danger màu đỏ
  const variantStyles = {
    view: {
      bg: 'var(--mgmt-card-bg, #FFFFFF)',
      border: '1.5px solid var(--mgmt-accent, #2563EB)',
      color: 'var(--mgmt-accent, #2563EB)',
      hoverBg: 'var(--mgmt-accent-subtle, #EFF6FF)'
    },
    edit: {
      bg: 'var(--mgmt-card-bg, #FFFFFF)',
      border: '1.5px solid var(--mgmt-accent, #2563EB)',
      color: 'var(--mgmt-accent, #2563EB)',
      hoverBg: 'var(--mgmt-accent-subtle, #EFF6FF)'
    },
    add: {
      bg: 'var(--mgmt-card-bg, #FFFFFF)',
      border: '1.5px solid var(--mgmt-accent, #2563EB)',
      color: 'var(--mgmt-accent, #2563EB)',
      hoverBg: 'var(--mgmt-accent-subtle, #EFF6FF)'
    },
    lock: {
      bg: 'var(--mgmt-card-bg, #FFFFFF)',
      border: '1.5px solid var(--mgmt-accent, #2563EB)',
      color: 'var(--mgmt-accent, #2563EB)',
      hoverBg: 'var(--mgmt-accent-subtle, #EFF6FF)'
    },
    primary: {
      bg: 'var(--mgmt-card-bg, #FFFFFF)',
      border: '1.5px solid var(--mgmt-accent, #2563EB)',
      color: 'var(--mgmt-accent, #2563EB)',
      hoverBg: 'var(--mgmt-accent-subtle, #EFF6FF)'
    },
    default: {
      bg: 'var(--mgmt-card-bg, #FFFFFF)',
      border: '1.5px solid var(--mgmt-accent, #2563EB)',
      color: 'var(--mgmt-accent, #2563EB)',
      hoverBg: 'var(--mgmt-accent-subtle, #EFF6FF)'
    },
    delete: {
      bg: '#FFF1F2',
      border: '1.5px solid #F43F5E',
      color: '#E11D48',
      hoverBg: '#FFE4E6'
    },
    danger: {
      bg: '#FFF1F2',
      border: '1.5px solid #EF4444',
      color: '#DC2626',
      hoverBg: '#FEE2E2'
    },
    success: {
      bg: '#F0FDF4',
      border: '1.5px solid #22C55E',
      color: '#16A34A',
      hoverBg: '#DCFCE7'
    }
  };

  const sizeStyles = {
    sm: {
      width: '34px',
      height: '34px',
      iconSize: 15,
      borderRadius: '10px',
      fontSize: '11px'
    },
    md: {
      width: '40px',
      height: '40px',
      iconSize: 18,
      borderRadius: '12px',
      fontSize: '12.5px'
    },
    lg: {
      width: '46px',
      height: '46px',
      iconSize: 22,
      borderRadius: '14px',
      fontSize: '14px'
    }
  };

  const v = variantStyles[variant] || variantStyles.primary;
  const s = sizeStyles[size] || sizeStyles.sm;

  const buttonEl = (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={buttonTitle}
      className={`dem-action-btn ${className}`}
      style={{
        width: s.width,
        height: s.height,
        minWidth: s.width,
        minHeight: s.height,
        borderRadius: s.borderRadius,
        background: v.bg,
        border: v.border,
        color: v.color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.35 : 1,
        filter: disabled ? 'grayscale(30%)' : 'none',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        position: 'relative',
        outline: 'none',
        flexShrink: 0
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = v.hoverBg;
          e.currentTarget.style.transform = 'scale(1.08)';
          e.currentTarget.style.boxShadow = '0 4px 10px rgba(0, 0, 0, 0.1)';
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          e.currentTarget.style.background = v.bg;
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)';
        }
      }}
    >
      {Icon ? (
        <Icon size={s.iconSize} strokeWidth={2.3} />
      ) : (
        <span style={{ fontSize: s.fontSize, fontWeight: 700 }}>
          {label || ''}
        </span>
      )}
    </button>
  );

  if (inline) return buttonEl;

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      {buttonEl}
      {label && Icon && (
        <span style={{ fontSize: s.fontSize, fontWeight: 600, color: 'var(--mgmt-text-muted, #64748B)', textAlign: 'center', maxWidth: '64px', lineHeight: 1.1 }}>
          {label}
        </span>
      )}
    </div>
  );
};

export default ActionButton;
