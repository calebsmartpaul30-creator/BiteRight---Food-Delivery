import { useState, useEffect } from "react";
import { 
  Bike, Truck, MapPin, Clock, 
  ChevronRight, Power, DollarSign, Package,
  TrendingUp, Star, Bell, Navigation
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import RiderLayout from "@/components/RiderLayout";
import { useNavigate } from "react-router-dom";

const RiderDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [driverInfo, setDriverInfo] = useState<any>(null);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchDriverData();
    fetchActiveOrders();

    const ordersChannel = supabase
      .channel("rider-orders-updates")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchActiveOrders())
      .subscribe();

    return () => { supabase.removeChannel(ordersChannel); };
  }, [user]);

  const fetchDriverData = async () => {
    const { data, error } = await supabase
      .from("drivers")
      .select("*")
      .eq("user_id", user?.id)
      .maybeSingle();
    
    if (!error && data) {
      setDriverInfo(data);
      setIsOnline(data.is_online || false);
    }
  };

  const fetchActiveOrders = async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("driver_id", user?.id)
      .in("status", ["confirmed", "preparing", "ready_for_pickup", "out_for_delivery"])
      .order("created_at", { ascending: false });

    if (!error) setActiveOrders(data || []);
    setLoading(false);
  };

  const toggleStatus = async () => {
    const newStatus = !isOnline;
    const { error } = await supabase
      .from("drivers")
      .update({ is_online: newStatus })
      .eq("user_id", user?.id);

    if (!error) {
      setIsOnline(newStatus);
      toast({
        title: newStatus ? "You are Online! 🟢" : "You are Offline 🔴",
        description: newStatus ? "You can now receive new delivery requests." : "You won't receive new requests for now.",
      });
    }
  };

  return (
    <RiderLayout>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="bg-white px-6 pt-12 pb-6 shadow-sm sticky top-0 z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
                <Bike className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight">Rider Dashboard</h1>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Courier Hub</p>
              </div>
            </div>
            <button className="relative w-10 h-10 flex items-center justify-center rounded-xl bg-muted/50">
              <Bell className="h-5 w-5 text-foreground" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-white" />
            </button>
          </div>

          <div className="flex items-center justify-between bg-muted/30 p-4 rounded-2xl border border-border/40">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-3 h-3 rounded-full animate-pulse",
                isOnline ? "bg-success" : "bg-muted-foreground/30"
              )} />
              <span className="text-sm font-bold">{isOnline ? "Available for orders" : "Offline"}</span>
            </div>
            <Button 
              onClick={toggleStatus}
              variant={isOnline ? "destructive" : "default"}
              size="sm"
              className="h-9 rounded-xl font-black uppercase tracking-widest text-[10px] gap-2"
            >
              <Power className="h-3.5 w-3.5" />
              {isOnline ? "Go Offline" : "Go Online"}
            </Button>
          </div>
        </div>

        <div className="px-6 py-6 space-y-6 overflow-y-auto">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <motion.div 
              whileTap={{ scale: 0.98 }}
              className="bg-white p-5 rounded-[2rem] border border-border/40 shadow-soft"
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Today's Earnings</p>
              <p className="text-2xl font-black tracking-tighter">{formatPrice(driverInfo?.total_earnings || 0)}</p>
            </motion.div>
            <motion.div 
              whileTap={{ scale: 0.98 }}
              className="bg-white p-5 rounded-[2rem] border border-border/40 shadow-soft"
            >
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center mb-3">
                <Package className="h-5 w-5 text-success" />
              </div>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Completed</p>
              <p className="text-2xl font-black tracking-tighter">{driverInfo?.total_deliveries || 0}</p>
            </motion.div>
          </div>

          {/* Active Deliveries */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black tracking-tight">Active Deliveries</h2>
              <span className="text-xs font-bold text-primary px-3 py-1 bg-primary/10 rounded-full">{activeOrders.length} Tasks</span>
            </div>

            <div className="space-y-4">
              {activeOrders.length === 0 ? (
                <div className="bg-white rounded-[2rem] p-10 border border-border/40 border-dashed text-center">
                  <div className="w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Navigation className="h-8 w-8 text-muted-foreground/30" />
                  </div>
                  <p className="text-muted-foreground font-bold text-sm">No active orders assigned to you yet.</p>
                </div>
              ) : (
                activeOrders.map((order, idx) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => navigate(`/rider/order/${order.id}`)}
                    className="bg-white rounded-[2rem] p-6 border border-border/40 shadow-soft group active:scale-[0.98] transition-all"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="px-3 py-1 bg-primary/10 text-primary text-[9px] font-black uppercase tracking-widest rounded-lg">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </div>
                      <div className="flex items-center gap-1 text-success text-[10px] font-black uppercase tracking-widest">
                         <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                         {order.status.replace(/_/g, ' ')}
                      </div>
                    </div>

                    <div className="space-y-4 mb-6">
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center gap-1">
                           <div className="w-3 h-3 rounded-full border-2 border-primary bg-white shrink-0" />
                           <div className="w-0.5 h-6 bg-border shrink-0" />
                           <div className="w-3 h-3 rounded-full bg-primary shrink-0" />
                        </div>
                        <div className="space-y-3 flex-1 min-w-0">
                          <div>
                             <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Restaurant</p>
                             <p className="text-xs font-bold truncate">Premium Kitchen #402</p>
                          </div>
                          <div>
                             <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Customer</p>
                             <p className="text-xs font-bold truncate">{order.delivery_address || "Client Destination"}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-border/40">
                       <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs font-bold">{order.estimated_delivery_duration || 30} mins</span>
                       </div>
                       <Button size="sm" className="rounded-xl h-9 px-4 font-black uppercase tracking-widest text-[9px] gap-2">
                          View Details <ChevronRight className="h-3 w-3" />
                       </Button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bottom Tab Bar for Mobile */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-border/40 px-8 py-4 flex items-center justify-between z-20">
          <button className="flex flex-col items-center gap-1 text-primary">
            <LayoutDashboard className="h-6 w-6" />
            <span className="text-[10px] font-black uppercase tracking-widest">Home</span>
          </button>
          <button onClick={() => navigate("/rider/orders")} className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
            <Package className="h-6 w-6" />
            <span className="text-[10px] font-black uppercase tracking-widest">Orders</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
            <TrendingUp className="h-6 w-6" />
            <span className="text-[10px] font-black uppercase tracking-widest">Earnings</span>
          </button>
          <button className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
            <Star className="h-6 w-6" />
            <span className="text-[10px] font-black uppercase tracking-widest">Rating</span>
          </button>
        </div>
      </div>
    </RiderLayout>
  );
};

import { LayoutDashboard } from "lucide-react";

export default RiderDashboard;
