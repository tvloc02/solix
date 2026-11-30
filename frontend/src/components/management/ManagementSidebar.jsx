import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Shield, Sliders, FileText, Activity,
  Package, FolderTree, ShoppingCart, Boxes, Truck, Receipt, Tag,
  HeadphonesIcon, Sparkles, ChefHat, Bike, UserCheck, UserCog, Layout
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const ManagementSidebar = () => {
  const { user } = useAuth();
  const location = useLocation();
  const role = user?.role || 'staff';

  const adminMenu = [
    {
      group: 'Tổng quan hệ thống',
      items: [
        { to: '/admin', label: 'Bảng điều khiển', icon: LayoutDashboard, end: true },
        { to: '/admin/reports', label: 'Báo cáo toàn diện', icon: FileText }
      ]
    },
    {
      group: 'Kinh doanh & Bán hàng',
      items: [
        { to: '/admin/categories', label: 'Danh mục', icon: FolderTree },
        { to: '/admin/products', label: 'Quà tặng & Sản phẩm', icon: Package },
        { to: '/admin/orders', label: 'Quản lý Đơn hàng', icon: ShoppingCart },
        { to: '/admin/information?tab=menu', label: 'Thông tin trên Menu', icon: FileText },
        { to: '/admin/information?tab=footer', label: 'Thông tin trong Footer', icon: Layout }
      ]
    },
    {
      group: 'Quản trị người dùng',
      items: [
        { to: '/admin/accounts', label: 'Quản lý tài khoản', icon: Users },
        { to: '/admin/customers', label: 'Khách hàng', icon: UserCheck },
        { to: '/admin/staff', label: 'Nhân sự', icon: UserCog },
        { to: '/admin/managers', label: 'Quản lý cửa hàng', icon: Shield }
      ]
    },
    {
      group: 'Hệ thống & Nhật ký',
      items: [
        { to: '/admin/settings', label: 'Tùy biến Bố cục & Màu', icon: Sliders },
        { to: '/admin/audit-logs', label: 'Nhật ký Audit Log', icon: Activity }
      ]
    }
  ];

  const managerMenu = [
    {
      group: 'Kinh doanh & Vận hành',
      items: [
        { to: '/manager', label: 'Dashboard Quản lý', icon: LayoutDashboard, end: true },
        { to: '/manager/categories', label: 'Danh mục', icon: FolderTree },
        { to: '/manager/products', label: 'Quà tặng & Sản phẩm', icon: Package },
        { to: '/manager/orders', label: 'Quản lý Đơn hàng', icon: ShoppingCart },
        { to: '/manager/information?tab=menu', label: 'Thông tin trên Menu', icon: FileText },
        { to: '/manager/information?tab=footer', label: 'Thông tin trong Footer', icon: Layout },
        { to: '/manager/coupons', label: 'Mã giảm giá', icon: Tag }
      ]
    },
    {
      group: 'Kho hàng & Nhập xuất',
      items: [
        { to: '/manager/inventory', label: 'Tồn kho quà tặng', icon: Boxes },
        { to: '/manager/suppliers', label: 'Nhà cung cấp', icon: Truck },
        { to: '/manager/purchase-orders', label: 'Phiếu nhập kho', icon: Receipt }
      ]
    },
    {
      group: 'Nhân sự & Báo cáo',
      items: [
        { to: '/manager/staff', label: 'Nhân viên cửa hàng', icon: Users },
        { to: '/manager/customers', label: 'Khách hàng', icon: Users },
        { to: '/manager/reports', label: 'Báo cáo Doanh thu', icon: FileText }
      ]
    }
  ];

  const staffMenu = [
    {
      group: 'Vận hành đơn món',
      items: [
        { to: '/staff', label: 'Dashboard Nhân viên', icon: LayoutDashboard, end: true },
        { to: '/staff/assigned-orders', label: 'Đơn được phân công', icon: ShoppingCart },
        { to: '/staff/processing', label: 'Chế biến & Bàn giao', icon: ChefHat },
        { to: '/staff/stock', label: 'Cập nhật nhanh tồn món', icon: Boxes },
        { to: '/staff/support', label: 'Hỗ trợ khách hàng', icon: HeadphonesIcon }
      ]
    }
  ];

  let currentNav = staffMenu;
  if (role === 'admin') currentNav = adminMenu;
  else if (role === 'manager') currentNav = managerMenu;

  return (
    <aside className="mgmt-sidebar">
      {/* Brand */}
      <div className="mgmt-brand">
        <div className="mgmt-brand-badge">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="mgmt-brand-title block">SOLIX</span>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="mgmt-sidebar-nav flex-1 space-y-6">
        {currentNav.map((sec, idx) => (
          <div key={idx} className="mgmt-nav-group">
            <h5 className="mgmt-nav-header">{sec.group}</h5>
            <div className="space-y-1 mt-1">
              {sec.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => {
                      if (item.to.includes('?')) {
                        const [path, query] = item.to.split('?');
                        const isMatch = location.pathname === path && location.search.includes(query);
                        return `mgmt-nav-item ${isMatch ? 'active' : ''}`;
                      }
                      return `mgmt-nav-item ${isActive ? 'active' : ''}`;
                    }}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};

export default ManagementSidebar;
