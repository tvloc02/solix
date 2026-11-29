import React from 'react';
import Modal from './Modal';
import Button from './Button';
import { AlertTriangle } from 'lucide-react';

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Xác nhận xóa tài khoản',
  message = 'Bạn có chắc chắn muốn xóa bản ghi này khỏi hệ thống không? Hành động này không thể hoàn tác.',
  confirmText = 'Xác nhận xóa'
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="460px">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '10px 0 16px' }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: '#FFF1F2',
          border: '1.5px solid #FDA4AF',
          color: '#E11D48',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '16px'
        }}>
          <AlertTriangle size={28} strokeWidth={2.2} />
        </div>
        <p style={{ fontSize: '13.5px', color: 'var(--mgmt-text-main, #334155)', lineHeight: 1.5, margin: 0, fontWeight: 500 }}>
          {message}
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
        <Button variant="outline" onClick={onClose}>Hủy bỏ</Button>
        <Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
