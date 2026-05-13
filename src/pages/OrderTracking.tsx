import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Phone, MessageSquare, Clock, CheckCircle, ChefHat, Bike, Star, BellRing, Utensils, Package } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { useGeolocation } from "@/hooks/useGeolocation";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Default restaurant position (Lagos)
const restaurantPos: [number, number] = [6.5244, 3.3792];

const stages = [
  { status: "pending", label: "Pending", icon: Clock },
  { status: "confirmed", label: "Preparing", icon: ChefHat },
  { status: "preparing", label: "Cooking", icon: Utensils },
  { status: "ready_for_pickup", label: "Ready", icon: Package },
  { status: "out_for_delivery", label: "On the Way", icon: Bike },
  { status: "delivered", label: "Delivered", icon: CheckCircle },
];

const makeDivIcon = (bg: string, svg: string) =>
  L.divIcon({
    html: `<div style="background:${bg};width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3)">${svg}</div>`,
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

const driverIcon = makeDivIcon(
  "hsl(25,95%,53%)",
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><circle cx="18.5" cy="18.5" r="3.5"/><circle cx="5.5" cy="18.5" r="3.5"/><path d="M15 18.5h-5M5.5 15V8h7l3 4h3.5v6.5"/></svg>'
);
const homeIcon = makeDivIcon(
  "hsl(142,71%,45%)",
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
);
const restaurantIcon = makeDivIcon(
  "hsl(0,84%,60%)",
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>'
);

// Generate intermediate points between two coordinates
const interpolateRoute = (start: [number, number], end: [number, number], steps: number): [number, number][] => {
  const points: [number, number][] = [start];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    points.push([
      start[0] + (end[0] - start[0]) * t,
      start[1] + (end[1] - start[1]) * t,
    ]);
  }
  points.push(end);
  return points;
};

const OrderTracking = () => {
  const { orderId } = useParams();
  const { toast } = useToast();
  const navigate = useNavigate();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const driverMarker = useRef<L.Marker | null>(null);
  const routeLine = useRef<L.Polyline | null>(null);
  
  const [order, setOrder] = useState<any>(null);
  const [driverPos, setDriverPos] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [showArrivalPopup, setShowArrivalPopup] = useState(false);
  const [driverIndex, setDriverIndex] = useState(0);
  
  const { latitude, longitude, loading: geoLoading } = useGeolocation();

  // Fetch order data
  const fetchOrder = async () => {
    if (!orderId) return;
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", orderId)
      .maybeSingle();
    
    if (!error && data) {
      setOrder(data);
      if (data.status === "delivered") {
        setShowArrivalPopup(true);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrder();

    const channel = supabase
      .channel(`order-tracking-${orderId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
        (payload) => {
          setOrder(payload.new);
          if (payload.new.status === "delivered") {
            triggerArrivalNotification();
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [orderId]);

  // Fetch driver position in real-time
  useEffect(() => {
    if (!order?.driver_id) return;

    const fetchDriver = async () => {
      const { data } = await supabase
        .from("drivers")
        .select("current_lat, current_lng")
        .eq("user_id", order.driver_id)
        .maybeSingle();
      
      if (data?.current_lat && data?.current_lng) {
        setDriverPos([data.current_lat, data.current_lng]);
      }
    };

    fetchDriver();

    const channel = supabase
      .channel(`driver-location-${order.driver_id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "drivers", filter: `user_id=eq.${order.driver_id}` },
        (payload) => {
          if (payload.new.current_lat && payload.new.current_lng) {
            setDriverPos([payload.new.current_lat, payload.new.current_lng]);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [order?.driver_id]);

  // Real-time Countdown Timer Logic
  useEffect(() => {
    if (!order || order.status === "delivered" || order.status === "cancelled") {
      setTimeLeft("");
      return;
    }

    const calculateTimeLeft = async () => {
      const now = new Date().getTime();
      
      // Fallback: If delivery_end_time is missing, use updated_at + 30 mins
      let endTime;
      if (order.delivery_end_time) {
        endTime = new Date(order.delivery_end_time).getTime();
      } else if (order.updated_at) {
        endTime = new Date(order.updated_at).getTime() + (30 * 60000);
      } else {
        endTime = new Date(order.created_at).getTime() + (30 * 60000);
      }

      const distance = endTime - now;

      if (distance <= 0) {
        setTimeLeft("00:00");
        
        // Auto-complete order if not already delivered
        if (order.status !== "delivered") {
          const { error } = await supabase
            .from("orders")
            .update({ status: "delivered" })
            .eq("id", orderId)
            .eq("status", "out_for_delivery"); // Optimistic check to avoid race conditions
          
          if (!error) {
            triggerArrivalNotification();
          }
        }
        return true; // Timer finished
      } else {
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        return false; // Timer still running
      }
    };

    // Initial check
    calculateTimeLeft();

    const timer = setInterval(async () => {
      const isFinished = await calculateTimeLeft();
      if (isFinished) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [order?.status, order?.delivery_end_time, orderId]);

  const triggerArrivalNotification = () => {
    setShowArrivalPopup(true);
    if ("vibrate" in navigator) window.navigator.vibrate([200, 100, 200]);
    toast({
      title: "Order Arrived! 🎉",
      description: "Your delicious meal is at your doorstep.",
      duration: 10000,
    });
  };

  const getStageIndex = () => {
    if (!order) return 0;
    const index = stages.findIndex(s => s.status === order.status);
    return index === -1 ? 0 : index;
  };

  const currentStage = getStageIndex();
  const userPos: [number, number] = [latitude ?? 6.5144, longitude ?? 3.3892];
  
  // Use useMemo to prevent route recalculation on every render
  const routePoints = useMemo(() => interpolateRoute(restaurantPos, userPos, 50), [latitude, longitude]);

  // Init map
  useEffect(() => {
    if (loading || geoLoading || !mapRef.current || mapInstance.current) return;

    const centerLat = (restaurantPos[0] + userPos[0]) / 2;
    const centerLng = (restaurantPos[1] + userPos[1]) / 2;

    const map = L.map(mapRef.current, { 
      zoomControl: false, 
      attributionControl: false,
      scrollWheelZoom: false 
    }).setView([centerLat, centerLng], 14);

    // Modern dark-styled map tiles
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png").addTo(map);

    L.marker(restaurantPos, { icon: restaurantIcon }).addTo(map);
    L.marker(userPos, { icon: homeIcon }).addTo(map);

    routeLine.current = L.polyline([], { 
      color: "hsl(var(--primary))", 
      weight: 5, 
      opacity: 0.8,
      lineCap: "round",
      lineJoin: "round"
    }).addTo(map);

    const bounds = L.latLngBounds([restaurantPos, userPos]);
    map.fitBounds(bounds, { padding: [50, 50] });

    mapInstance.current = map;
    return () => { if (mapInstance.current) { mapInstance.current.remove(); mapInstance.current = null; } };
  }, [loading, geoLoading, latitude, longitude]);

  // Driver movement simulation logic
  useEffect(() => {
    if (currentStage < 4) { // Before "Out for Delivery"
      setDriverIndex(0);
      if (routeLine.current) routeLine.current.setLatLngs([]);
      return;
    }

    if (order?.status === "delivered") {
      setDriverIndex(routePoints.length - 1);
      if (routeLine.current) routeLine.current.setLatLngs(routePoints);
      return;
    }

    // Start movement if "Out for Delivery"
    const startTime = new Date(order.updated_at).getTime() + (20 * 60000); // 20 min delay
    const totalTime = 10 * 60000; // 10 mins to travel
    
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / totalTime));
      const index = Math.floor(progress * (routePoints.length - 1));
      
      setDriverIndex(index);
      
      if (routeLine.current) {
        routeLine.current.setLatLngs(routePoints.slice(0, index + 1));
      }

      if (progress >= 1) clearInterval(interval);
    }, 2000);

    return () => clearInterval(interval);
  }, [currentStage, order?.updated_at, routePoints]);

  useEffect(() => {
    if (!mapInstance.current || currentStage < 4) {
      if (driverMarker.current) {
        driverMarker.current.remove();
        driverMarker.current = null;
      }
      return;
    }

    const pos = driverPos || routePoints[driverIndex];
    if (!driverMarker.current) {
      driverMarker.current = L.marker(pos, { icon: driverIcon }).addTo(mapInstance.current);
    } else {
      driverMarker.current.setLatLng(pos);
    }
    
    // Smoothly pan map to follow driver
    mapInstance.current.panTo(pos, { animate: true, duration: 1 });
  }, [driverIndex, currentStage, routePoints, driverPos]);

  if (loading || geoLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="text-muted-foreground font-medium text-sm">Syncing with satellite...</p>
      </div>
    );
  }

  const progressValue = ((currentStage + 1) / stages.length) * 100;

  return (
    <div className="min-h-screen pb-28 bg-background relative overflow-x-hidden">
      {/* Arrival Popup */}
      <AnimatePresence>
        {showArrivalPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-card w-full max-w-sm rounded-[2.5rem] p-8 text-center shadow-premium border border-border/60"
            >
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <BellRing className="w-10 h-10 text-success animate-bounce" />
              </div>
              <h2 className="text-2xl font-black tracking-tight mb-2 text-foreground">Order Arrived! 🎉</h2>
              <p className="text-muted-foreground font-medium mb-8">Your courier has arrived with your delicious meal. Enjoy your food!</p>
              <Button 
                onClick={() => setShowArrivalPopup(false)} 
                className="w-full h-14 rounded-2xl bg-gradient-primary font-black shadow-glow text-white"
              >
                Awesome!
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 px-5 pt-4">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/")} 
            className="w-10 h-10 md:w-12 md:h-12 glass rounded-full flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
          </motion.button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">Track Order</h1>
            <p className="text-[10px] md:text-xs text-success font-black uppercase tracking-widest flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-ping" /> Live Status: {order?.status?.replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          ref={mapRef as any}
          className="mx-5 mt-6 rounded-[2.5rem] overflow-hidden border border-border/60 shadow-premium relative h-[300px] md:h-[400px]"
        >
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-background/20 to-transparent z-10" />
          
          {/* Rider Quick Info Overlay */}
          {currentStage >= 4 && (
            <motion.div 
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="absolute top-4 left-4 z-20 glass p-3 rounded-2xl flex items-center gap-3 border border-white/20 shadow-lg"
            >
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Bike className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-primary">On the Way</p>
                <p className="text-xs font-bold">Rider: Rapid Express</p>
              </div>
            </motion.div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.2 }}
          className="mx-5 mt-6 bg-gradient-primary rounded-[2rem] p-6 md:p-8 text-white shadow-glow relative overflow-hidden"
        >
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-3xl" />
          <div className="relative flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <Clock className="h-5 w-5" />
              </div>
              <span className="text-sm font-black uppercase tracking-[0.2em] opacity-80">
                {order?.status === 'delivered' ? 'Status' : 'Arriving in'}
              </span>
            </div>
            <motion.span 
              key={timeLeft || order?.status} 
              initial={{ y: 10, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              className="text-3xl font-black tracking-tighter"
            >
              {order?.status === 'delivered' ? 'Delivered ✔' : timeLeft || 'Calculating...'}
            </motion.span>
          </div>
          <div className="relative h-3 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressValue}%` }}
              className="h-full bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.5)]"
            />
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mx-5 mt-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: 0.3 }}
            className="bg-card rounded-[2rem] p-6 md:p-8 border border-border/60 shadow-soft h-full"
          >
            <h3 className="text-xs font-black text-foreground mb-6 uppercase tracking-[0.2em]">Journey Milestones</h3>
            <div className="space-y-6">
              {stages.map((stage, i) => {
                const isActive = i <= currentStage;
                const isCurrent = i === currentStage;
                const Icon = stage.icon;
                return (
                  <div key={i} className="flex items-center gap-4 relative">
                    {i < stages.length - 1 && (
                      <span className={`absolute left-5 top-10 bottom-[-1.5rem] w-0.5 rounded-full ${i < currentStage ? "bg-gradient-primary" : "bg-border/60"}`} />
                    )}
                    <div className={`relative w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
                      isActive ? "bg-gradient-primary text-white shadow-glow" : "bg-muted text-muted-foreground border border-border/40"
                    }`}>
                      <Icon className={cn("h-5 w-5", isCurrent && "animate-pulse")} />
                      {isCurrent && stage.status === "preparing" && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1.5 }}
                          transition={{ duration: 1.5, repeat: Infinity, repeatType: "reverse" }}
                          className="absolute inset-0 bg-white/20 rounded-2xl -z-10"
                        />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-black tracking-tight ${isActive ? "text-foreground" : "text-muted-foreground"}`}>{stage.label}</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                        {isActive ? 'Completed' : 'Upcoming'}
                      </p>
                    </div>
                    {isActive && <CheckCircle className="w-4 h-4 text-success" />}
                  </div>
                );
              })}
            </div>
          </motion.div>

          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-[2rem] p-6 border border-border/60 shadow-soft flex flex-col gap-5"
            >
              <div className="flex items-center gap-5">
                <div className="relative">
                  <div className="w-16 h-16 bg-gradient-primary rounded-2xl flex items-center justify-center shadow-glow">
                    <Bike className="h-8 w-8 text-white" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-success border-4 border-card rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Elite Courier</p>
                  <p className="font-black text-foreground text-lg truncate">Rapid Express</p>
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star className="h-3 w-3 fill-current" />
                    <span className="text-[10px] font-black">4.9 RATING</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="rounded-xl h-11 font-black text-[10px] uppercase tracking-widest gap-2">
                  <Phone className="w-3.5 h-3.5" /> Call
                </Button>
                <Button variant="outline" className="rounded-xl h-11 font-black text-[10px] uppercase tracking-widest gap-2">
                  <MessageSquare className="w-3.5 h-3.5" /> Chat
                </Button>
              </div>
            </motion.div>
            
            {order?.status === 'delivered' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-[2rem] p-6 border border-border/60 shadow-soft"
              >
                <h3 className="text-xs font-black text-foreground mb-4 uppercase tracking-[0.2em]">Rate Experience</h3>
                <div className="flex gap-2 mb-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-6 h-6 text-muted-foreground hover:text-amber-400 cursor-pointer transition-colors" />
                  ))}
                </div>
                <Button variant="outline" className="w-full rounded-xl font-black text-[10px] uppercase tracking-widest h-10">
                  Submit Review
                </Button>
              </motion.div>
            )}
          </div>
        </div>

        {order?.status === 'delivered' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-5 mt-8 mb-10"
          >
            <Button 
              onClick={() => navigate("/", { replace: true })} 
              className="w-full h-16 rounded-[2rem] text-lg font-black bg-gradient-primary shadow-glow flex items-center justify-center gap-3 text-white"
            >
              Order Received Successfully
              <ArrowRight className="w-6 h-6" />
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default OrderTracking;