import { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, Phone, MessageSquare, MapPin, 
  Clock, CheckCircle, Navigation, Package,
  Bike, ChefHat, Utensils, Star, Info
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import RiderLayout from "@/components/RiderLayout";
import { useRiderLocation } from "@/hooks/useRiderLocation";

// Lagos Default Pos
const restaurantPos: [number, number] = [6.5244, 3.3792];

const OrderStatusButtons = [
  { status: "confirmed", label: "Accept Order", next: "preparing", icon: CheckCircle },
  { status: "preparing", label: "Arrived at Restaurant", next: "ready_for_pickup", icon: MapPin },
  { status: "ready_for_pickup", label: "Picked Up Order", next: "out_for_delivery", icon: Package },
  { status: "out_for_delivery", label: "Delivered Order", next: "delivered", icon: Bike },
];

const RiderOrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Simulation: Move rider if status is "out_for_delivery"
  useRiderLocation(
    order?.driver_id, 
    order?.status === "out_for_delivery",
    order ? [order.delivery_lat || 6.5144, order.delivery_lng || 3.3892] : undefined
  );

  useEffect(() => {
    fetchOrder();

    const channel = supabase
      .channel(`rider-order-${orderId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` }, (payload) => {
        setOrder(payload.new);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [orderId]);

  const fetchOrder = async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", orderId)
      .maybeSingle();

    if (!error && data) {
      setOrder(data);
    }
    setLoading(false);
  };

  const updateStatus = async (nextStatus: string) => {
    setUpdating(true);
    try {
      const updates: any = { status: nextStatus };
      
      // If picking up, record time
      if (nextStatus === "out_for_delivery") {
        updates.updated_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from("orders")
        .update(updates)
        .eq("id", orderId);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: `Order is now ${nextStatus.replace(/_/g, ' ')}`,
      });

      if (nextStatus === "delivered") {
        // Update driver earnings/stats (mock)
        const { data: driver } = await supabase.from("drivers").select("total_deliveries, total_earnings").eq("user_id", order.driver_id).single();
        if (driver) {
           await supabase.from("drivers").update({
             total_deliveries: (driver.total_deliveries || 0) + 1,
             total_earnings: (driver.total_earnings || 0) + 500, // Mock fee
           }).eq("user_id", order.driver_id);
        }
        navigate("/rider");
      }
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  // Map Init
  useEffect(() => {
    if (loading || !mapRef.current || mapInstance.current || !order) return;

    const userPos: [number, number] = [order.delivery_lat || 6.5144, order.delivery_lng || 3.3892];
    const centerLat = (restaurantPos[0] + userPos[0]) / 2;
    const centerLng = (restaurantPos[1] + userPos[1]) / 2;

    const map = L.map(mapRef.current, { 
      zoomControl: false, 
      attributionControl: false 
    }).setView([centerLat, centerLng], 14);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png").addTo(map);

    // Icons
    const restIcon = L.divIcon({
      html: `<div class="w-10 h-10 bg-destructive rounded-full border-4 border-white shadow-lg flex items-center justify-center text-white"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg></div>`,
      className: "", iconSize: [40, 40], iconAnchor: [20, 20]
    });
    
    const homeIcon = L.divIcon({
      html: `<div class="w-10 h-10 bg-success rounded-full border-4 border-white shadow-lg flex items-center justify-center text-white"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></div>`,
      className: "", iconSize: [40, 40], iconAnchor: [20, 20]
    });

    L.marker(restaurantPos, { icon: restIcon }).addTo(map).bindPopup("Restaurant");
    L.marker(userPos, { icon: homeIcon }).addTo(map).bindPopup("Customer");

    const route = L.polyline([restaurantPos, userPos], { 
      color: "hsl(var(--primary))", 
      weight: 5, 
      opacity: 0.6,
      dashArray: "10 10"
    }).addTo(map);

    map.fitBounds(route.getBounds(), { padding: [50, 50] });
    mapInstance.current = map;

    return () => { if (mapInstance.current) { mapInstance.current.remove(); mapInstance.current = null; } };
  }, [loading, order]);

  if (loading) return null;

  const currentAction = OrderStatusButtons.find(b => b.status === order?.status);

  return (
    <RiderLayout>
      <div className="flex flex-col h-full bg-background">
        {/* Navbar */}
        <div className="px-6 pt-12 pb-4 flex items-center justify-between sticky top-0 z-20 bg-background/80 backdrop-blur-md">
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)} 
            className="w-10 h-10 rounded-xl bg-card border border-border/60 flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="h-5 w-5" />
          </motion.button>
          <div className="text-center">
            <h1 className="text-sm font-black uppercase tracking-widest">Order Details</h1>
            <p className="text-[10px] font-bold text-muted-foreground tracking-tighter">#{order?.id.slice(0, 8).toUpperCase()}</p>
          </div>
          <div className="w-10 h-10" /> {/* Spacer */}
        </div>

        <div className="flex-1 overflow-y-auto pb-32">
          {/* Map Section */}
          <div ref={mapRef as any} className="h-64 w-full relative">
            <div className="absolute top-4 right-4 z-10 glass p-2 rounded-xl border border-white/20 shadow-lg">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-primary animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest">Live GPS Active</span>
              </div>
            </div>
          </div>

          {/* Delivery Info */}
          <div className="px-6 -mt-10 relative z-10 space-y-4">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bg-card rounded-[2.5rem] p-6 shadow-premium border border-border/60"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                   <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <Package className="h-6 w-6 text-primary" />
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Items to Deliver</p>
                      <p className="text-sm font-black">{order?.order_items?.length || 0} Package(s)</p>
                   </div>
                </div>
                <div className="text-right">
                   <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Est. Earnings</p>
                   <p className="text-lg font-black text-success tracking-tighter">+₦500.00</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex gap-4">
                   <div className="flex flex-col items-center gap-1">
                      <div className="w-4 h-4 rounded-full border-2 border-primary bg-white flex items-center justify-center">
                         <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      </div>
                      <div className="w-0.5 h-12 bg-border border-dashed border-l" />
                      <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                         <MapPin className="h-2 w-2 text-white" />
                      </div>
                   </div>
                   <div className="flex-1 space-y-6 min-w-0">
                      <div>
                         <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Pickup from</p>
                         <p className="text-xs font-bold leading-relaxed">Premium Kitchen #402, Victoria Island, Lagos</p>
                      </div>
                      <div>
                         <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Deliver to</p>
                         <p className="text-xs font-bold leading-relaxed truncate">{order?.delivery_address || "Customer Location Details"}</p>
                      </div>
                   </div>
                </div>
              </div>
            </motion.div>

            {/* Customer Contact */}
            <div className="grid grid-cols-2 gap-4">
               <Button variant="outline" className="rounded-2xl h-14 bg-card border-border/60 shadow-soft font-black uppercase tracking-widest text-[10px] gap-2">
                  <Phone className="h-4 w-4" /> Call Customer
               </Button>
               <Button variant="outline" className="rounded-2xl h-14 bg-card border-border/60 shadow-soft font-black uppercase tracking-widest text-[10px] gap-2">
                  <MessageSquare className="h-4 w-4" /> Message
               </Button>
            </div>

            {/* Order Items List */}
            <div className="bg-card rounded-[2rem] p-6 border border-border/60 shadow-soft">
              <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4">Order Breakdown</h3>
              <div className="space-y-3">
                {order?.order_items?.map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between text-xs font-bold">
                    <div className="flex items-center gap-3">
                      <span className="text-primary">x{item.quantity}</span>
                      <span className="text-foreground">{item.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background via-background to-transparent z-30">
          <AnimatePresence mode="wait">
            {currentAction ? (
              <motion.div
                key={currentAction.status}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
              >
                <Button 
                  onClick={() => updateStatus(currentAction.next)}
                  disabled={updating}
                  className="w-full h-16 rounded-2xl bg-gradient-primary shadow-glow font-black uppercase tracking-widest text-sm gap-3 text-white"
                >
                  <currentAction.icon className={cn("h-5 w-5", updating && "animate-spin")} />
                  {updating ? "Updating..." : currentAction.label}
                </Button>
              </motion.div>
            ) : order?.status === "delivered" ? (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
              >
                <Button 
                  onClick={() => navigate("/rider")}
                  className="w-full h-16 rounded-2xl bg-success shadow-lg shadow-success/20 font-black uppercase tracking-widest text-sm gap-3 text-white"
                >
                  <CheckCircle className="h-5 w-5" />
                  Order Delivered Successfully
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </RiderLayout>
  );
};

export default RiderOrderDetails;
