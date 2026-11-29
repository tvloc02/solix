import React from 'react';
import { Route } from 'react-router-dom';
import StoreLayout from '../layouts/StoreLayout';
import HomePage from '../pages/store/HomePage';
import ProductListPage from '../pages/store/ProductListPage';
import ProductDetailPage from '../pages/store/ProductDetailPage';
import CartPage from '../pages/store/CartPage';
import CheckoutPage from '../pages/store/CheckoutPage';
import OrderHistoryPage from '../pages/store/OrderHistoryPage';
import OrderDetailPage from '../pages/store/OrderDetailPage';
import ProfilePage from '../pages/store/ProfilePage';
import LoginPage from '../pages/store/LoginPage';

const StoreRoutes = (
  <Route element={<StoreLayout />}>
    <Route index element={<HomePage />} />
    <Route path="products" element={<ProductListPage />} />
    <Route path="products/:slug" element={<ProductDetailPage />} />
    <Route path="cart" element={<CartPage />} />
    <Route path="checkout" element={<CheckoutPage />} />
    <Route path="orders/history" element={<OrderHistoryPage />} />
    <Route path="orders/:id" element={<OrderDetailPage />} />
    <Route path="profile" element={<ProfilePage />} />
    <Route path="login" element={<LoginPage />} />
  </Route>
);

export default StoreRoutes;
