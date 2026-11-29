import React from 'react';
import { Outlet } from 'react-router-dom';
import StoreHeader from '../components/store/StoreHeader';
import StoreFooter from '../components/store/StoreFooter';
import ChatWidget from '../components/store/ChatWidget';
import AuthModal from '../components/store/AuthModal';

const StoreLayout = () => {
  return (
    <div className="store-container">
      <StoreHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <StoreFooter />
      <ChatWidget />
      <AuthModal />
    </div>
  );
};

export default StoreLayout;
