import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = '580px'
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Convert legacy Tailwind maxWidth classes if passed
  let widthVal = maxWidth;
  if (maxWidth === 'max-w-md') widthVal = '460px';
  else if (maxWidth === 'max-w-lg') widthVal = '580px';
  else if (maxWidth === 'max-w-xl') widthVal = '680px';
  else if (maxWidth === 'max-w-2xl') widthVal = '780px';

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        boxSizing: 'border-box'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: widthVal,
          maxHeight: '90vh',
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          borderRadius: '20px',
          border: '1px solid var(--mgmt-border, #CBD5E1)',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'modalFadeIn 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid var(--mgmt-border, #E2E8F0)',
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            flexShrink: 0
          }}
        >
          <h3
            style={{
              fontSize: '16px',
              fontWeight: 800,
              color: 'var(--mgmt-text-main, #0F172A)',
              margin: 0,
              letterSpacing: '0.2px'
            }}
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            title="Đóng popup"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--mgmt-bg, #F8FAFC)',
              border: '1px solid var(--mgmt-border, #CBD5E1)',
              color: 'var(--mgmt-text-muted, #64748B)',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#E11D48';
              e.currentTarget.style.background = '#FFF1F2';
              e.currentTarget.style.borderColor = '#FDA4AF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--mgmt-text-muted, #64748B)';
              e.currentTarget.style.background = 'var(--mgmt-bg, #F8FAFC)';
              e.currentTarget.style.borderColor = 'var(--mgmt-border, #CBD5E1)';
            }}
          >
            <X size={18} strokeWidth={2.3} />
          </button>
        </div>

        {/* Content Body */}
        <div
          style={{
            padding: '24px',
            overflowY: 'auto',
            flex: 1,
            color: 'var(--mgmt-text-main, #0F172A)',
            fontSize: '13px'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
