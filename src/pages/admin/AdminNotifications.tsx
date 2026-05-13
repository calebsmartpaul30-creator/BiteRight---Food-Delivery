import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/currency";
import AdminLayout from "@/components/AdminLayout";
import { 
  Bell, ShoppingBag, Clock, CheckCircle2, 
  AlertCircle, MessageSquare, Info, Filter, Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: "new_order" | "status_change" | "system" | "message";
  message: string;
  time: string;
  read: boolean;
  priority?: "low" | "medium" | "high";
}

const AdminNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const addNotification = (order: any, type: "new_order" | "status_change") => {
    const n: Notification = {
      id: `${order.id}-${Date.now()}`,
      type,
      message: type === "new_order"
        ? `New order #${order.id.slice(0, 8)} received — ${formatPrice(order.total)}`
        : `Order #${order.id.slice(0, 8)} status updated to ${(order.status || "").replace(/_/g, " ")}`,
      time: new Date().toLocaleTimeString(),
      read: false,
      priority: type === "new_order" ? "high" : "medium"
    };
    setNotifications((prev) => [n, ...prev].slice(0, 50));
  };

  useEffect(() => {
    // Load recent orders as initial notifications
    supabase.from("orders").select("id, total, status, created_at").order("created_at", { ascending: false }).limit(15)
      .then(({ data }) => {
        if (data) {
          setNotifications(data.map((o) => ({
            id: o.id,
            type: "new_order" as const,
            message: `Order #${o.id.slice(0, 8)} — ${formatPrice(o.total)} was ${(o.status || "").replace(/_/g, " ")}`,
            time: new Date(o.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
            read: true,
            priority: o.status === "cancelled" ? "high" : "medium"
          })));
        }
      });

    // Real-time listener
    const channel = supabase.channel("admin-notifications-page")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (payload) => {
        addNotification(payload.new, "new_order");
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (payload) => {
        addNotification(payload.new, "status_change");
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter(n => n.id !== id));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filteredNotifications = filter === "all" ? notifications : notifications.filter(n => !n.read);

  return (
    <AdminLayout title="Notifications">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card p-4 rounded-3xl border border-border/60 shadow-soft">
          <div className="flex items-center gap-4">
             <div className="flex items-center bg-muted/40 p-1 rounded-2xl border border-border/40">
                <button 
                  onClick={() => setFilter("all")}
                  className={cn(
                    "px-5 py-2 rounded-xl text-xs font-bold transition-all",
                    filter === "all" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  All Alerts
                </button>
                <button 
                  onClick={() => setFilter("unread")}
                  className={cn(
                    "px-5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
                    filter === "unread" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Unread
                  {unreadCount > 0 && <span className="w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">{unreadCount}</span>}
                </button>
             </div>
          </div>
          
          <div className="flex items-center gap-3">
             {unreadCount > 0 && (
               <Button variant="ghost" size="sm" onClick={markAllRead} className="text-xs font-bold text-primary hover:bg-primary/5 rounded-xl">
                 Mark all as read
               </Button>
             )}
             <Button variant="outline" size="sm" className="rounded-xl h-10 border-border/60">
                <Filter className="h-4 w-4 mr-2" />
                Settings
             </Button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredNotifications.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-card rounded-3xl border border-dashed border-border/60 p-16 text-center"
              >
                <div className="w-16 h-16 rounded-3xl bg-muted/30 flex items-center justify-center mx-auto mb-4">
                  <Bell className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <h3 className="text-lg font-bold text-foreground">No notifications yet</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
                  When important events happen on your platform, they'll appear here in real-time.
                </p>
              </motion.div>
            ) : (
              filteredNotifications.map((n, idx) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.05 }}
                  key={n.id}
                  className={cn(
                    "group relative flex items-start gap-4 p-5 rounded-3xl border transition-all hover:shadow-premium",
                    n.read 
                      ? "bg-card border-border/40" 
                      : "bg-primary/5 border-primary/20 shadow-soft"
                  )}
                >
                  {/* Icon Area */}
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                    n.type === "new_order" ? "bg-accent/10 text-accent" : 
                    n.type === "status_change" ? "bg-primary/10 text-primary" : 
                    "bg-muted/50 text-muted-foreground"
                  )}>
                    {n.type === "new_order" ? <ShoppingBag className="h-5 w-5" /> : 
                     n.type === "status_change" ? <Clock className="h-5 w-5" /> : 
                     <Info className="h-5 w-5" />}
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 min-w-0 pr-8">
                    <div className="flex items-center gap-2 mb-1">
                       <span className={cn(
                         "text-xs font-bold uppercase tracking-wider",
                         !n.read ? "text-primary" : "text-muted-foreground"
                       )}>
                         {n.type.replace(/_/g, " ")}
                       </span>
                       <span className="text-[10px] text-muted-foreground">•</span>
                       <span className="text-[10px] text-muted-foreground font-medium">{n.time}</span>
                    </div>
                    <p className={cn(
                      "text-sm leading-relaxed",
                      n.read ? "text-foreground/80" : "text-foreground font-bold"
                    )}>
                      {n.message}
                    </p>
                  </div>

                  {/* Indicators & Actions */}
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                     <Button 
                       variant="ghost" 
                       size="icon" 
                       onClick={() => deleteNotification(n.id)}
                       className="h-9 w-9 rounded-xl hover:bg-destructive/10 hover:text-destructive"
                     >
                       <Trash2 className="h-4 w-4" />
                     </Button>
                  </div>

                  {!n.read && (
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary" />
                  )}
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Load More or Footer */}
        {notifications.length > 0 && (
          <div className="text-center pt-4">
            <p className="text-xs text-muted-foreground font-medium flex items-center justify-center gap-2">
               <Info className="h-3 w-3" />
               Showing recent activity from the last 24 hours
            </p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminNotifications;
