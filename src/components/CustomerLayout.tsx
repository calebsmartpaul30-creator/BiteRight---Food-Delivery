import React from "react";
import Navbar from "./Navbar";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

interface CustomerLayoutProps {
  children: React.ReactNode;
}

const CustomerLayout: React.FC<CustomerLayoutProps> = ({ children }) => {
  const location = useLocation();
  
  // List of routes where we might want to hide the navbar (e.g., login, signup, splash)
  const hideNavbarRoutes = ["/login", "/register", "/signup", "/splash", "/verify-email", "/forgot-password", "/reset-password"];
  const shouldHideNavbar = hideNavbarRoutes.includes(location.pathname);
  const isLandingPage = location.pathname === "/";

  return (
    <div className="w-full mx-auto relative min-h-screen bg-background flex flex-col">
      {!shouldHideNavbar && <Navbar />}
      <main className={cn(
        shouldHideNavbar ? "" : isLandingPage ? "pt-0" : "pt-24 md:pt-28"
      )}>
        {children}
      </main>
    </div>
  );
};

export default CustomerLayout;
