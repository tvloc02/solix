import React from 'react';

const Input = ({
  label,
  error,
  icon: Icon,
  className = '',
  id,
  type = 'text',
  style = {},
  ...props
}) => {
  const inputId = id || props.name || Math.random().toString();

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px', textAlign: 'left' }}>
      {label && (
        <label
          htmlFor={inputId}
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.4px',
            color: 'var(--mgmt-text-muted, #475569)'
          }}
        >
          {label}
        </label>
      )}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {Icon && (
          <div style={{ position: 'absolute', left: '12px', color: 'var(--mgmt-text-muted, #94A3B8)', pointerEvents: 'none', display: 'flex' }}>
            <Icon size={16} />
          </div>
        )}
        <input
          id={inputId}
          type={type}
          style={{
            width: '100%',
            padding: Icon ? '10px 14px 10px 38px' : '10px 14px',
            borderRadius: '12px',
            border: error ? '1.5px solid #EF4444' : '1px solid var(--mgmt-border, #CBD5E1)',
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            color: 'var(--mgmt-text-main, #0F172A)',
            fontSize: '13px',
            outline: 'none',
            boxSizing: 'border-box',
            transition: 'border 0.15s, box-shadow 0.15s',
            ...style
          }}
          onFocus={(e) => {
            if (!error) {
              e.currentTarget.style.borderColor = 'var(--mgmt-accent, #2563EB)';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.12)';
            }
          }}
          onBlur={(e) => {
            if (!error) {
              e.currentTarget.style.borderColor = 'var(--mgmt-border, #CBD5E1)';
              e.currentTarget.style.boxShadow = 'none';
            }
          }}
          {...props}
        />
      </div>
      {error && <span style={{ fontSize: '11.5px', color: '#EF4444', fontWeight: 600 }}>{error}</span>}
    </div>
  );
};

export default Input;
