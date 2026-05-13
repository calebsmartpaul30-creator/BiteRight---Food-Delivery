import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw, Clock, CheckCircle, Package, XCircle, Loader2 } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";
import { getUserOrders } from "@/services/orderService";
import { Skeleton } from "@/components/ui/skeleton";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Pending", color: "bg-yellow-100 text-yellow-700", icon: Clock },
  confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-700", icon: CheckCircle },
  preparing: { label: "Preparing", color: "bg-orange-100 text-orange-700", icon: Loader2 },
  ready_for_pickup: { label: "Ready", color: "bg-purple-100 text-purple-700", icon: Package },
  out_for_delivery: { label: "On the Way", color: "bg-primary/15 text-primary", icon: Package },
  delivered: { label: "Delivered", color: "bg-accent/15 text-accent", icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "bg-destructive/15 text-destructive", icon: XCircle },
};

const OrderHistory = () => {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserOrders()
      .then(setOrders)
      .catch(() => toast({ title: "Failed to load orders", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []);

  const handleReorder = (order: any) => {
    (order.order_items || []).forEach((item: any) => {
      for (let i = 0; i < item.quantity; i++) {
        addItem({
          id: item.menu_item_id || item.id,
          name: item.name,
          price: item.price,
          image_url: item.image_url || "",
          description: "",
          category: "",
          restaurant_id: "",
          is_available: true,
        });
      }
    });
    toast({ title: "Added to cart", description: `Items from order added` });
    navigate("/cart");
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="min-h-screen pb-32 bg-background relative">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 px-5 pt-4 mb-10">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(-1)} 
            className="w-10 h-10 md:w-12 md:h-12 bg-card rounded-full flex items-center justify-center border border-border shadow-sm"
          >
            <ArrowLeft className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
          </motion.button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">Order History</h1>
            <p className="text-[10px] md:text-xs text-muted-foreground font-black uppercase tracking-widest mt-0.5">Your culinary journey</p>
          </div>
        </div>

        <div className="px-5 space-y-6">
          <AnimatePresence mode="popLayout">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <motion.div 
                  key={`skeleton-${i}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-48 w-full rounded-[2.5rem] bg-card border border-border/60 animate-pulse" 
                />
              ))
            ) : orders.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-20 bg-muted/20 rounded-[3rem] border border-dashed border-border"
              >
                <div className="w-20 h-20 bg-card rounded-[2rem] flex items-center justify-center mb-6 shadow-soft">
                  <Package className="h-10 w-10 text-muted-foreground/30" />
                </div>
                <h3 className="text-xl font-black text-foreground tracking-tight">No orders yet</h3>
                <p className="text-muted-foreground font-medium mt-2 mb-8">Ready to start your first order?</p>
                <Button onClick={() => navigate("/")} variant="default" className="rounded-2xl h-14 px-8 font-black bg-gradient-primary shadow-glow">
                  Explore Restaurants
                </Button>
              </motion.div>
            ) : (
              orders.map((order, index) => {
                const config = statusConfig[order.status] || statusConfig.pending;
                const StatusIcon = config.icon;
                return (
                  <motion.div 
                    key={order.id} 
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-card rounded-[2.5rem] shadow-premium border border-border/60 overflow-hidden group hover:border-primary/30 transition-all"
                  >
                    <div className="px-8 py-6 bg-muted/30 flex items-center justify-between border-b border-border/40">
                      <div>
                        <p className="font-black text-foreground text-base tracking-tight">Order #{order.id.slice(0, 8).toUpperCase()}</p>
                        <p className="text-[10px] text-muted-foreground font-bold flex items-center gap-1.5 mt-1 uppercase tracking-widest">
                          <Clock className="h-3.5 w-3.5" /> {formatDate(order.created_at)}
                        </p>
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full flex items-center gap-2 shadow-sm ${config.color.replace("100", "200/20")}`}>
                        <StatusIcon className="h-3.5 w-3.5" /> {config.label}
                      </span>
                    </div>
                    
                    <div className="px-8 py-6 space-y-5">
                      {(order.order_items || []).map((item: any, i: number) => (
                        <div key={i} className="flex items-center gap-5">
                          <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 bg-muted">
                            {item.image_url ? (
                              <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                                <Package className="w-6 h-6" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-base font-black text-foreground truncate tracking-tight">{item.name}</p>
                            <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-0.5">Qty: {item.quantity}</p>
                          </div>
                          <p className="text-base font-black text-foreground">{formatPrice(item.price * item.quantity)}</p>
                        </div>
                      ))}
                    </div>

                    <div className="px-8 py-6 border-t border-border/40 bg-muted/10 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-1">Total Amount</p>
                        <p className="text-2xl font-black text-primary tracking-tighter">{formatPrice(order.total)}</p>
                      </div>
                      <div className="flex gap-3">
                        {order.status === "delivered" && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="rounded-2xl h-11 px-6 gap-2 font-black text-xs uppercase tracking-widest border-border/60 hover:bg-primary hover:text-white hover:border-primary transition-all" 
                            onClick={() => handleReorder(order)}
                          >
                            <RotateCcw className="h-4 w-4" /> Reorder
                          </Button>
                        )}
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="rounded-2xl h-11 px-6 font-black text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
                          onClick={() => navigate(`/order-tracking/${order.id}`)}
                        >
                          Details
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default OrderHistory;
