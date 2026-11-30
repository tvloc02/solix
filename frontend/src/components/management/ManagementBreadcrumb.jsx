import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Home, ChevronRight, LayoutDashboard, FileText, FolderTree,
  Package, ShoppingCart, Users, Shield, Sliders, Activity,
  Tag, Boxes, Truck, Receipt, ChefHat, HeadphonesIcon, UserCheck, UserCog
} from 'lucide-react';

const routeDetails = {
  // Admin Routes
  '/admin': { label: 'Bảng điều khiển', icon: LayoutDashboard },
  '/admin/reports': { label: 'Báo cáo toàn diện', icon: FileText },
  '/admin/categories': { label: 'Danh mục', icon: FolderTree },
  '/admin/categories/icons': { label: 'Cấu hình Icon & Button', icon: Sliders, parentPath: '/admin/categories', parentLabel: 'Danh mục', parentIcon: FolderTree },
  '/admin/products': { label: 'Quà tặng & Sản phẩm', icon: Package },
  '/admin/orders': { label: 'Quản lý Đơn hàng', icon: ShoppingCart },
  '/admin/information': { label: 'Quản lý Thông tin', icon: FileText },
  '/admin/accounts': { label: 'Quản lý tài khoản', icon: Users },
  '/admin/customers': { label: 'Khách hàng', icon: UserCheck },
  '/admin/staff': { label: 'Nhân sự', icon: UserCog },
  '/admin/managers': { label: 'Quản lý cửa hàng', icon: Shield },
  '/admin/roles': { label: 'Vai trò & Chức vụ', icon: Shield },
  '/admin/permissions': { label: 'Phân quyền hệ thống', icon: Sliders },
  '/admin/settings': { label: 'Tùy biến Bố cục & Màu sắc', icon: Sliders },
  '/admin/audit-logs': { label: 'Nhật ký Audit Log', icon: Activity },

  // Manager Routes
  '/manager': { label: 'Dashboard Quản lý', icon: LayoutDashboard },
  '/manager/orders': { label: 'Quản lý Đơn hàng', icon: ShoppingCart },
  '/manager/products': { label: 'Quà tặng & Sản phẩm', icon: Package },
  '/manager/categories': { label: 'Danh mục', icon: FolderTree },
  '/manager/categories/icons': { label: 'Cấu hình Icon & Button', icon: Sliders, parentPath: '/manager/categories', parentLabel: 'Danh mục', parentIcon: FolderTree },
  '/manager/information': { label: 'Quản lý Thông tin', icon: FileText },
  '/manager/coupons': { label: 'Mã giảm giá', icon: Tag },
  '/manager/inventory': { label: 'Kho hàng & Nhập xuất', icon: Boxes },
  '/manager/suppliers': { label: 'Nhà cung cấp', icon: Truck },
  '/manager/purchase-orders': { label: 'Đơn nhập hàng', icon: Receipt },
  '/manager/staff': { label: 'Đội ngũ nhân viên', icon: Users },
  '/manager/customers': { label: 'Quản lý khách hàng', icon: Users },
  '/manager/reports': { label: 'Báo cáo doanh thu', icon: FileText },

  // Staff Routes
  '/staff': { label: 'Dashboard Nhân viên', icon: LayoutDashboard },
  '/staff/assigned-orders': { label: 'Đơn được phân công', icon: ShoppingCart },
  '/staff/processing': { label: 'Chế biến & Bàn giao', icon: ChefHat },
  '/staff/stock': { label: 'Cập nhật tồn món', icon: Boxes },
  '/staff/support': { label: 'Hỗ trợ khách hàng', icon: HeadphonesIcon }
};

const ManagementBreadcrumb = () => {
  const location = useLocation();
  const currentPath = location.pathname.replace(/\/+$/, '') || '/';

  // Determine base path for the Home icon
  let basePath = '/admin';
  if (currentPath.startsWith('/manager')) basePath = '/manager';
  else if (currentPath.startsWith('/staff')) basePath = '/staff';

  const routeInfo = routeDetails[currentPath];

  // If path is root dashboard
  const isHomeDashboard = currentPath === basePath;

  const crumbs = [];

  if (routeInfo?.parentPath) {
    crumbs.push({
      label: routeInfo.parentLabel,
      to: routeInfo.parentPath,
      icon: routeInfo.parentIcon
    });
  }

  if (routeInfo && !isHomeDashboard) {
    crumbs.push({
      label: routeInfo.label,
      icon: routeInfo.icon,
      isLast: true
    });
  } else if (isHomeDashboard) {
    crumbs.push({
      label: routeInfo ? routeInfo.label : 'Bảng điều khiển',
      icon: routeInfo ? routeInfo.icon : LayoutDashboard,
      isLast: true
    });
  } else {
    // Fallback for custom or unmapped sub-routes
    const segments = currentPath.split('/').filter(Boolean);
    const lastSeg = segments[segments.length - 1] || '';
    const formatted = lastSeg.charAt(0).toUpperCase() + lastSeg.slice(1).replace(/-/g, ' ');
    crumbs.push({
      label: formatted,
      isLast: true
    });
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="mgmt-breadcrumb-nav"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '8px',
        fontSize: '12px',
        color: 'var(--mgmt-text-muted, #64748B)',
        marginTop: 0,
        marginBottom: '12px'
      }}
    >
      {/* Home link */}
      <Link
        to={basePath}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          color: 'var(--mgmt-text-muted, #64748B)',
          textDecoration: 'none',
          fontWeight: 600,
          transition: 'color 0.15s ease'
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--mgmt-accent, #2563EB)')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--mgmt-text-muted, #64748B)')}
      >
        <Home size={14} />
        <span>Trang chủ</span>
      </Link>

      {crumbs.map((crumb, idx) => {
        const Icon = crumb.icon;
        return (
          <React.Fragment key={idx}>
            <ChevronRight size={13} style={{ color: 'var(--mgmt-border-hover, #94A3B8)', flexShrink: 0 }} />
            {crumb.to ? (
              <Link
                to={crumb.to}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  color: 'var(--mgmt-text-muted, #64748B)',
                  textDecoration: 'none',
                  fontWeight: 600,
                  transition: 'color 0.15s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--mgmt-accent, #2563EB)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--mgmt-text-muted, #64748B)')}
              >
                {Icon && <Icon size={14} />}
                <span>{crumb.label}</span>
              </Link>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  color: 'var(--mgmt-accent, #2563EB)',
                  fontWeight: 700
                }}
              >
                {Icon && <Icon size={14} />}
                <span>{crumb.label}</span>
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default ManagementBreadcrumb;
