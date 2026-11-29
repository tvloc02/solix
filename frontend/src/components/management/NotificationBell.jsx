import React, { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Đơn hàng mới #SLX-2611-1042', time: new Date(), read: false },
    { id: 2, title: 'Tồn kho Rượu vang & Giỏ quà còn dưới 15 hộp', time: new Date(Date.now() - 3600000), read: false },
    { id: 3, title: 'Khách hàng yêu cầu hỗ trợ đơn quà Tết', time: new Date(Date.now() - 7200000), read: true }
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="mgmt-bell-btn"
        title="Thông báo"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="mgmt-bell-badge">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="mgmt-bell-popup">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '8px', marginBottom: '8px', borderBottom: '1px solid #E2E8F0' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A' }}>Thông báo ({unreadCount})</span>
            <button
              type="button"
              onClick={markAllRead}
              style={{ fontSize: '11px', color: '#2563EB', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer' }}
            >
              Đánh dấu đã đọc
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '240px', overflowY: 'auto' }}>
            {notifications.map(n => (
              <div
                key={n.id}
                style={{
                  padding: '9px 11px',
                  borderRadius: '10px',
                  fontSize: '11.5px',
                  backgroundColor: n.read ? '#F8FAFC' : '#EFF6FF',
                  border: n.read ? '1px solid transparent' : '1px solid #BFDBFE',
                  color: '#1E293B'
                }}
              >
                <div style={{ fontWeight: 600 }}>{n.title}</div>
                <div style={{ fontSize: '10px', color: '#64748B', marginTop: '3px' }}>{formatDate(n.time)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
