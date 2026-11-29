const express = require('express');
const cors = require('cors');
const corsOptions = require('./config/cors');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const roleRoutes = require('./modules/roles/role.routes');
const categoryRoutes = require('./modules/categories/category.routes');
const productRoutes = require('./modules/products/product.routes');
const cartRoutes = require('./modules/cart/cart.routes');
const orderRoutes = require('./modules/orders/order.routes');
const paymentRoutes = require('./modules/payments/payment.routes');
const inventoryRoutes = require('./modules/inventory/inventory.routes');
const supplierRoutes = require('./modules/suppliers/supplier.routes');
const purchaseRoutes = require('./modules/purchase-orders/purchase.routes');
const couponRoutes = require('./modules/coupons/coupon.routes');
const reviewRoutes = require('./modules/reviews/review.routes');
const reportRoutes = require('./modules/reports/report.routes');
const chatbotRoutes = require('./modules/chatbot/chatbot.routes');
const notificationRoutes = require('./modules/notifications/notification.routes');
const settingRoutes = require('./modules/settings/setting.routes');
const auditRoutes = require('./modules/audit-logs/audit.routes');

// Dashboards
const adminDashboard = require('./modules/dashboard/admin.dashboard');
const managerDashboard = require('./modules/dashboard/manager.dashboard');
const staffDashboard = require('./modules/dashboard/staff.dashboard');
const authenticate = require('./middleware/authenticate');
const authorize = require('./middleware/authorize');

const app = express();

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'SOLIX Food API is running stably!', timestamp: new Date() });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchase-orders', purchaseRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/audit-logs', auditRoutes);

// Dashboard routes
app.get('/api/dashboard/admin', authenticate, authorize('admin'), adminDashboard);
app.get('/api/dashboard/manager', authenticate, authorize('admin', 'manager'), managerDashboard);
app.get('/api/dashboard/staff', authenticate, authorize('admin', 'manager', 'staff'), staffDashboard);

// 404 & Error Handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
