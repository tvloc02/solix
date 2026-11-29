import React from 'react';

const Button = ({
  children,
  variant = 'primary', // primary, secondary, outline, danger, ghost
  size = 'md', // sm, md, lg
  className = '',
  disabled = false,
  loading = false,
  icon: Icon,
  onClick,
  type = 'button',
  style = {},
  ...props
}) => {
  let bg = 'linear-gradient(135deg, var(--mgmt-accent, #2563EB) 0%, var(--mgmt-navy, #1E3A8A) 100%)';
  let color = '#FFFFFF';
  let border = '1px solid transparent';

  if (variant === 'secondary') {
    bg = 'var(--mgmt-bg, #F8FAFC)';
    color = 'var(--mgmt-text-main, #334155)';
    border = '1px solid var(--mgmt-border, #CBD5E1)';
  } else if (variant === 'outline') {
    bg = 'var(--mgmt-card-bg, #FFFFFF)';
    color = 'var(--mgmt-text-main, #475569)';
    border = '1px solid var(--mgmt-border, #CBD5E1)';
  } else if (variant === 'danger') {
    bg = '#E11D48';
    color = '#FFFFFF';
    border = '1px solid #BE123C';
  } else if (variant === 'ghost') {
    bg = 'transparent';
    color = 'var(--mgmt-text-muted, #64748B)';
    border = '1px solid transparent';
  }

  const paddingMap = {
    sm: '6px 14px',
    md: '9px 18px',
    lg: '12px 24px'
  };

  const fontMap = {
    sm: '12px',
    md: '13px',
    lg: '14.5px'
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '7px',
        padding: paddingMap[size] || paddingMap.md,
        borderRadius: '12px',
        background: bg,
        color: color,
        border: border,
        fontSize: fontMap[size] || fontMap.md,
        fontWeight: 700,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.5 : 1,
        transition: 'all 0.15s ease',
        boxShadow: variant === 'primary' ? '0 4px 12px rgba(37, 99, 235, 0.2)' : variant === 'danger' ? '0 4px 12px rgba(225, 29, 72, 0.2)' : '0 1px 2px rgba(0,0,0,0.04)',
        outline: 'none',
        ...style
      }}
      onMouseEnter={(e) => {
        if (!disabled && !loading) {
          e.currentTarget.style.transform = 'translateY(-1px)';
          if (variant === 'outline' || variant === 'secondary') {
            e.currentTarget.style.background = 'var(--mgmt-accent-subtle, #EFF6FF)';
            e.currentTarget.style.borderColor = 'var(--mgmt-accent, #2563EB)';
            e.currentTarget.style.color = 'var(--mgmt-accent, #2563EB)';
          } else if (variant === 'primary') {
            e.currentTarget.style.filter = 'brightness(1.08)';
          } else if (variant === 'danger') {
            e.currentTarget.style.filter = 'brightness(1.08)';
          }
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled && !loading) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.filter = 'none';
          e.currentTarget.style.background = bg;
          e.currentTarget.style.borderColor = border.split(' ')[2] || 'transparent';
          e.currentTarget.style.color = color;
        }
      }}
      {...props}
    >
      {loading ? (
        <span style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
      ) : Icon ? (
        <Icon size={16} strokeWidth={2.3} />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
