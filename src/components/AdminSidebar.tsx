import { 
  BarChart3, ShoppingBag, UtensilsCrossed, Users, Settings, LogOut, 
  Home, Bell, TrendingUp, Store, Truck, Tag, CreditCard, MessageSquare, 
  UserCog, Star, LayoutDashboard, ChevronLeft, ChevronRight
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const mainItems = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
  { title: "Orders", url: "/admin/orders", icon: ShoppingBag },
  { title: "Customers", url: "/admin/users", icon: Users },
  { title: "Menu Items", url: "/admin/menu-items", icon: UtensilsCrossed },
];

const operationsItems = [
  { title: "Fleet Management", url: "/admin/drivers", icon: Truck },
  { title: "Restaurant", url: "/admin/restaurant", icon: Store },
  { title: "Transactions", url: "/admin/transactions", icon: CreditCard },
];

const insightItems = [
  { title: "Analytics", url: "/admin/reports", icon: TrendingUp },
  { title: "Reviews", url: "/admin/reviews", icon: Star },
  { title: "Messages", url: "/admin/messages", icon: MessageSquare },
  { title: "Notifications", url: "/admin/notifications", icon: Bell },
];

const systemItems = [
  { title: "Staff Management", url: "/admin/staff", icon: UserCog },
  { title: "Promotions", url: "/admin/promos", icon: Tag },
  { title: "Settings", url: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const renderNavItems = (items: typeof mainItems) =>
    items.map((item) => {
      const isActive = location.pathname === item.url;
      return (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton 
            asChild 
            isActive={isActive} 
            tooltip={item.title}
            className={cn(
              "h-11 transition-all duration-300 group/btn",
              isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/60"
            )}
          >
            <NavLink
              to={item.url}
              className={cn(
                "flex items-center w-full transition-all duration-300",
                collapsed ? "justify-center px-0" : "px-3"
              )}
            >
              <item.icon className={cn(
                "h-[20px] w-[20px] shrink-0 transition-all duration-300",
                isActive ? "scale-110" : "group-hover/btn:scale-110"
              )} />
              
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="ml-3 font-medium whitespace-nowrap"
                >
                  {item.title}
                </motion.span>
              )}

              {isActive && (
                <motion.div
                  layoutId="sidebar-indicator"
                  className="absolute left-0 w-1 h-6 bg-primary rounded-r-full"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              
              {item.title === "Notifications" && !collapsed && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary"
                >
                  12
                </motion.span>
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  return (
    <Sidebar 
      collapsible="icon" 
      className="border-r border-border/40 bg-card/50 backdrop-blur-xl transition-all duration-300 ease-in-out"
    >
      <SidebarContent className="scrollbar-hide overflow-x-hidden">
        {/* Logo Section */}
        <div className={cn(
          "px-6 py-10 flex items-center gap-4 transition-all duration-300",
          collapsed ? "justify-center px-0" : ""
        )}>
          <motion.div 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative w-11 h-11 rounded-2xl bg-primary flex items-center justify-center shrink-0 shadow-xl shadow-primary/25"
          >
            <UtensilsCrossed className="h-6 w-6 text-primary-foreground" />
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-card" />
          </motion.div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="leading-tight overflow-hidden"
            >
              <span className="font-black text-foreground text-xl tracking-tight block">BiteRight</span>
              <span className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-bold opacity-70">Admin Panel</span>
            </motion.div>
          )}
        </div>

        <div className={cn(
          "space-y-6 pb-8 transition-all duration-300",
          collapsed ? "px-0" : "px-4"
        )}>
          <SidebarGroup className={cn("transition-all duration-300", collapsed ? "p-0" : "p-2")}>
            {!collapsed && (
              <SidebarGroupLabel className="px-4 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground/60 mb-2">
                Main Menu
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className={cn("space-y-1 transition-all duration-300", collapsed ? "items-center" : "")}>
                {renderNavItems(mainItems)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className={cn("transition-all duration-300", collapsed ? "p-0" : "p-2")}>
            {!collapsed && (
              <SidebarGroupLabel className="px-4 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground/60 mb-2">
                Operations
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className={cn("space-y-1 transition-all duration-300", collapsed ? "items-center" : "")}>
                {renderNavItems(operationsItems)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className={cn("transition-all duration-300", collapsed ? "p-0" : "p-2")}>
            {!collapsed && (
              <SidebarGroupLabel className="px-4 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground/60 mb-2">
                Insights
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className={cn("space-y-1 transition-all duration-300", collapsed ? "items-center" : "")}>
                {renderNavItems(insightItems)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className={cn("transition-all duration-300", collapsed ? "p-0" : "p-2")}>
            {!collapsed && (
              <SidebarGroupLabel className="px-4 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground/60 mb-2">
                System
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className={cn("space-y-1 transition-all duration-300", collapsed ? "items-center" : "")}>
                {renderNavItems(systemItems)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40 p-3 bg-card/30">
        <SidebarMenu className={cn("space-y-1 transition-all duration-300", collapsed ? "items-center" : "")}>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => navigate("/")}
              tooltip="Go to App"
              className="h-11 w-full rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-200 group/footer-btn"
            >
              <div className={cn(
                "flex items-center w-full",
                collapsed ? "justify-center px-0" : "px-3"
              )}>
                <Home className="h-[20px] w-[20px] shrink-0 transition-transform group-hover/footer-btn:scale-110" />
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="ml-3"
                  >
                    Go to App
                  </motion.span>
                )}
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => { signOut(); navigate("/admin-login"); }}
              tooltip="Sign Out"
              className="h-11 w-full rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 group/footer-btn"
            >
              <div className={cn(
                "flex items-center w-full",
                collapsed ? "justify-center px-0" : "px-3"
              )}>
                <LogOut className="h-[20px] w-[20px] shrink-0 transition-transform group-hover/footer-btn:scale-110" />
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="ml-3"
                  >
                    Sign Out
                  </motion.span>
                )}
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        
        {/* Toggle Button for Desktop */}
        <motion.button 
          layout
          onClick={() => toggleSidebar()}
          className="hidden md:flex absolute -right-3 top-24 w-6 h-6 rounded-full bg-background border border-border items-center justify-center hover:bg-muted transition-all shadow-sm z-50 group active:scale-90"
        >
          <motion.div
            animate={{ rotate: collapsed ? 0 : 180 }}
            transition={{ duration: 0.3 }}
          >
            <ChevronRight className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors" />
          </motion.div>
        </motion.button>
      </SidebarFooter>
    </Sidebar>
  );
}
