import * as React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";
import { ThemeProvider } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import BottomNav from "@/components/BottomNav";
import SplashScreen from "./pages/SplashScreen";
import Index from "./pages/Index";
import RestaurantDetail from "./pages/RestaurantDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderTracking from "./pages/OrderTracking";
import SearchPage from "./pages/SearchPage";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Register from "./pages/Register";
import EmailVerification from "./pages/EmailVerification";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AdminLogin from "./pages/AdminLogin";
import MyAddresses from "./pages/MyAddresses";
import PaymentMethods from "./pages/PaymentMethods";
import Notifications from "./pages/Notifications";
import HelpSupport from "./pages/HelpSupport";
import OrderHistory from "./pages/OrderHistory";
import ReviewPage from "./pages/ReviewPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminRestaurant from "./pages/admin/AdminRestaurant";
import AdminMenuItems from "./pages/admin/AdminMenuItems";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminDrivers from "./pages/admin/AdminDrivers";
import AdminPromos from "./pages/admin/AdminPromos";
import AdminReports from "./pages/admin/AdminReports";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminTransactions from "./pages/admin/AdminTransactions";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminMessages from "./pages/admin/AdminMessages";
import AdminStaff from "./pages/admin/AdminStaff";
import RiderDashboard from "./pages/rider/RiderDashboard";
import RiderOrderDetails from "./pages/rider/RiderOrderDetails";
import NotFound from "./pages/NotFound";
import CustomerLayout from "@/components/CustomerLayout";

const queryClient = new QueryClient();

const SplashGate = ({ children }: { children: React.ReactNode }) => {
  const [showSplash, setShowSplash] = React.useState(() => {
    if (typeof window === "undefined") return false;
    return !sessionStorage.getItem("splash_shown");
  });
  React.useEffect(() => {
    if (!showSplash) return;
    const t = setTimeout(() => {
      sessionStorage.setItem("splash_shown", "1");
      setShowSplash(false);
    }, 2700);
    return () => clearTimeout(t);
  }, [showSplash]);
  if (showSplash) return <SplashScreen />;
  return <>{children}</>;
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AuthRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <TooltipProvider>
      <CartProvider>
        <Toaster />
        <Sonner />
         <BrowserRouter>
            <SplashGate>
            <Routes>
              {/* Admin routes */}
              <Route path="/admin-login" element={<AdminLogin />} />
              <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/orders" element={<ProtectedRoute><AdminOrders /></ProtectedRoute>} />
              <Route path="/admin/restaurant" element={<ProtectedRoute><AdminRestaurant /></ProtectedRoute>} />
              <Route path="/admin/menu-items" element={<ProtectedRoute><AdminMenuItems /></ProtectedRoute>} />
              <Route path="/admin/users" element={<ProtectedRoute><AdminUsers /></ProtectedRoute>} />
              <Route path="/admin/drivers" element={<ProtectedRoute><AdminDrivers /></ProtectedRoute>} />
              <Route path="/admin/promos" element={<ProtectedRoute><AdminPromos /></ProtectedRoute>} />
              <Route path="/admin/reports" element={<ProtectedRoute><AdminReports /></ProtectedRoute>} />
              <Route path="/admin/transactions" element={<ProtectedRoute><AdminTransactions /></ProtectedRoute>} />
              <Route path="/admin/reviews" element={<ProtectedRoute><AdminReviews /></ProtectedRoute>} />
              <Route path="/admin/messages" element={<ProtectedRoute><AdminMessages /></ProtectedRoute>} />
              <Route path="/admin/staff" element={<ProtectedRoute><AdminStaff /></ProtectedRoute>} />
              <Route path="/admin/notifications" element={<ProtectedRoute><AdminNotifications /></ProtectedRoute>} />
              <Route path="/admin/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />

              {/* Rider routes */}
              <Route path="/rider" element={<ProtectedRoute><RiderDashboard /></ProtectedRoute>} />
              <Route path="/rider/order/:orderId" element={<ProtectedRoute><RiderOrderDetails /></ProtectedRoute>} />

              {/* Customer routes - mobile layout */}
              <Route path="/splash" element={<SplashScreen />} />
              <Route path="*" element={
                <CustomerLayout>
                  <Routes>
                    <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
                    <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />
                    <Route path="/verify-email" element={<EmailVerification />} />
                    <Route path="/signup" element={<Navigate to="/register" replace />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
                    <Route path="/restaurant/:id" element={<ProtectedRoute><RestaurantDetail /></ProtectedRoute>} />
                    <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
                    <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
                    <Route path="/order-tracking" element={<ProtectedRoute><OrderTracking /></ProtectedRoute>} />
                    <Route path="/order-history" element={<ProtectedRoute><OrderHistory /></ProtectedRoute>} />
                    <Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
                    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                    <Route path="/addresses" element={<ProtectedRoute><MyAddresses /></ProtectedRoute>} />
                    <Route path="/payment-methods" element={<ProtectedRoute><PaymentMethods /></ProtectedRoute>} />
                    <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
                    <Route path="/help" element={<ProtectedRoute><HelpSupport /></ProtectedRoute>} />
                    <Route path="/review" element={<ProtectedRoute><ReviewPage /></ProtectedRoute>} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  <AppBottomNav />
                </CustomerLayout>
              } />
            </Routes>
            </SplashGate>
          </BrowserRouter>
      </CartProvider>
    </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

const AppBottomNav = () => {
  const { user } = useAuth();
  if (!user) return null;
  return <BottomNav />;
};

export default App;
