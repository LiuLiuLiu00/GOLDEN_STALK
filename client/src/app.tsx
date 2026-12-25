import React, { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import Layout from './components/Layout';
import { CartProvider } from '@client/src/context/CartContext';
import PageFallback from './components/PageFallback';
import HomePage from '@client/src/pages/HomePage';
import NotFound from './pages/NotFound/NotFound';

const ShopPage = lazy(() => import('@client/src/pages/ShopPage'));
const ProductPage = lazy(() => import('@client/src/pages/ProductPage'));
const HeritagePage = lazy(() => import('@client/src/pages/HeritagePage'));
const StudioPage = lazy(() => import('@client/src/pages/StudioPage'));
const CartPage = lazy(() => import('@client/src/pages/CartPage'));
const CheckoutPage = lazy(() => import('@client/src/pages/CheckoutPage'));
const OrderPage = lazy(() => import('@client/src/pages/OrderPage'));
const ContactPage = lazy(() => import('@client/src/pages/ContactPage'));
const AdminLoginPage = lazy(() => import('@client/src/pages/admin/AdminLoginPage'));
const AdminLayout = lazy(() => import('@client/src/pages/admin/AdminLayout'));
const AdminOverviewPage = lazy(() => import('@client/src/pages/admin/AdminOverviewPage'));
const AdminAnalyticsPage = lazy(() => import('@client/src/pages/admin/AdminAnalyticsPage'));
const AdminMessagesPage = lazy(() => import('@client/src/pages/admin/AdminMessagesPage'));
const AdminOrdersPage = lazy(() => import('@client/src/pages/admin/AdminOrdersPage'));
const AdminOrderDetailPage = lazy(() => import('@client/src/pages/admin/AdminOrderDetailPage'));
const AdminProductsPage = lazy(() => import('@client/src/pages/admin/AdminProductsPage'));
const AdminExportPage = lazy(() => import('@client/src/pages/admin/AdminExportPage'));
const AdminAgentTasksPage = lazy(() => import('@client/src/pages/admin/AdminAgentTasksPage'));
const AdminOutboundLeadsPage = lazy(() => import('@client/src/pages/admin/AdminOutboundLeadsPage'));
const AdminReviewPage = lazy(() => import('@client/src/pages/admin/AdminReviewPage'));

const page = (element: React.ReactNode) => (
  <Suspense fallback={<PageFallback />}>{element}</Suspense>
);

const ScrollManager: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const hashId = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
    if (!hashId) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let timer = 0;

    const tryScroll = (attempt: number) => {
      if (cancelled) return;
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      if (attempt < 12) {
        timer = window.setTimeout(() => tryScroll(attempt + 1), 120);
      }
    };

    tryScroll(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [location.pathname, location.hash]);

  return null;
};

const RoutesComponent = () => {
  return (
    <CartProvider>
      <ScrollManager />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="shop" element={page(<ShopPage />)} />
          <Route path="shop/:slug" element={page(<ProductPage />)} />
          <Route path="heritage" element={page(<HeritagePage />)} />
          <Route path="studio" element={page(<StudioPage />)} />
          <Route path="cart" element={page(<CartPage />)} />
          <Route path="checkout" element={page(<CheckoutPage />)} />
          <Route path="order/:orderNumber" element={page(<OrderPage />)} />
          <Route path="contact" element={page(<ContactPage />)} />
        </Route>
        <Route path="admin/login" element={page(<AdminLoginPage />)} />
        <Route path="admin" element={page(<AdminLayout />)}>
          <Route index element={page(<AdminOverviewPage />)} />
          <Route path="analytics" element={page(<AdminAnalyticsPage />)} />
          <Route path="agent-tasks" element={page(<AdminAgentTasksPage />)} />
          <Route path="agent-tasks/outbound" element={page(<AdminOutboundLeadsPage />)} />
          <Route path="review" element={page(<AdminReviewPage />)} />
          <Route path="orders" element={page(<AdminOrdersPage />)} />
          <Route path="orders/:orderNumber" element={page(<AdminOrderDetailPage />)} />
          <Route path="products" element={page(<AdminProductsPage />)} />
          <Route path="messages" element={page(<AdminMessagesPage />)} />
          <Route path="export" element={page(<AdminExportPage />)} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </CartProvider>
  );
};

export default RoutesComponent;
