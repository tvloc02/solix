import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ChevronRight } from 'lucide-react';

export const PageHeaderButton = ({
  icon: Icon,
  label,
  onClick,
  variant = 'secondary',
  disabled = false,
  title
}) => {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';

  let bg = 'var(--mgmt-card-bg, #FFFFFF)';
  let border = '1px solid var(--mgmt-border, #CBD5E1)';
  let color = 'var(--mgmt-text-main, #334155)';

  if (isPrimary) {
    bg = 'linear-gradient(135deg, var(--mgmt-accent, #2563EB) 0%, var(--mgmt-navy, #1E3A8A) 100%)';
    border = '1px solid transparent';
    color = '#FFFFFF';
  } else if (isDanger) {
    bg = '#FFF1F2';
    border = '1px solid #FECDD3';
    color = '#E11D48';
  }

  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={title || label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '7px',
        padding: '8px 14px',
        borderRadius: '12px',
        background: bg,
        border: border,
        color: color,
        fontSize: '12.5px',
        fontWeight: 700,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        boxShadow: isPrimary ? '0 4px 12px rgba(0, 0, 0, 0.12)' : '0 1px 2px rgba(0, 0, 0, 0.04)',
        transition: 'all 0.15s ease'
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          if (isPrimary) {
            e.currentTarget.style.filter = 'brightness(1.1)';
          } else {
            e.currentTarget.style.background = 'var(--mgmt-accent-subtle, #F8FAFC)';
            e.currentTarget.style.borderColor = 'var(--mgmt-accent, #2563EB)';
            e.currentTarget.style.color = 'var(--mgmt-accent, #2563EB)';
          }
          e.currentTarget.style.transform = 'translateY(-1px)';
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          e.currentTarget.style.filter = 'none';
          e.currentTarget.style.background = bg;
          e.currentTarget.style.borderColor = border.split(' ')[2];
          e.currentTarget.style.color = color;
          e.currentTarget.style.transform = 'translateY(0)';
        }
      }}
    >
      {Icon && <Icon size={16} strokeWidth={2.2} />}
      {label && <span>{label}</span>}
    </button>
  );
};

export default function PageHeader({
  title,
  icon: Icon,
  breadcrumbs = [],
  actions,
  className = ''
}) {
  return (
    <div style={{ marginBottom: '20px' }} className={className}>
      {/* 1. Breadcrumb bar (chỉ hiển thị nếu được truyền vào explicitly và không rỗng) */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: 'var(--mgmt-text-muted, #64748B)', marginBottom: '14px' }}>
          <Link to="/admin" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--mgmt-text-muted, #64748B)', textDecoration: 'none', fontWeight: 600 }}>
            <Home size={13} />
            <span>Trang chủ</span>
          </Link>
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              <ChevronRight size={12} style={{ color: 'var(--mgmt-border-hover, #94A3B8)' }} />
              {b.to ? (
                <Link to={b.to} style={{ color: 'var(--mgmt-text-muted, #64748B)', textDecoration: 'none', fontWeight: 600 }}>
                  {b.label}
                </Link>
              ) : (
                <span style={{ color: 'var(--mgmt-accent, #2563EB)', fontWeight: 700 }}>
                  {b.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* 2. Top Title Bar (Pill badge left + Actions right) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        {/* Left: Active theme gradient title badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '9px',
          padding: '9px 18px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, var(--mgmt-accent, #2563EB) 0%, var(--mgmt-navy, #1E3A8A) 100%)',
          color: '#FFFFFF',
          fontSize: '14.5px',
          fontWeight: 800,
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.15)',
          letterSpacing: '0.2px'
        }}>
          {Icon && <Icon size={18} strokeWidth={2.5} />}
          <span>{title}</span>
        </div>

        {/* Right: Actions button group */}
        {actions && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
