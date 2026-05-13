import { useState, useEffect, useMemo } from "react";
import {
  ShoppingBag, DollarSign, Users, TrendingUp, TrendingDown,
  Truck, UtensilsCrossed, Clock, CheckCircle2, Circle, ArrowUpRight, Activity,
  RefreshCw, Package, ArrowRight, Zap, Target
} from "lucide-react";
import { getAdminStats } from "@/services/orderService";
import { formatPrice } from "@/lib/currency";
import { Skeleton } from "@/components/ui/skeleton";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from "recharts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDeliveryAutomation } from "@/hooks/useDeliveryAutomation";

/* ─── KPI Card ─── */
interface KpiCard {
  label: string;
  value: string;
  trend: string;
  trendUp: boolean;
  spark: { v: number }[];
  icon: React.ElementType;
  accent: string;
}

const KpiGrid = ({ cards }: { cards: KpiCard[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {cards.map((card, idx) => (
      <motion.div
        key={card.label}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: idx * 0.07, ease: [0.2, 0.8, 0.2, 1] }}
        whileHover={{ y: -4 }}
        className="group relative overflow-hidden rounded-[2rem] bg-card border border-border/60 p-6 shadow-soft hover:shadow-premium transition-all"
      >
        <div className={`absolute -top-12 -right-12 w-36 h-36 rounded-full ${card.accent} opacity-10 blur-3xl group-hover:opacity-20 transition-opacity`} />
        <div className="relative flex items-start justify-between">
          <div className={`w-12 h-12 rounded-2xl ${card.accent} flex items-center justify-center shadow-lg shadow-primary/10 transition-transform group-hover:rotate-6`}>
            {card.icon && <card.icon className="h-6 w-6 text-white" />}
          </div>
          <div className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg ${card.trendUp ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>
            {card.trendUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {card.trend}
          </div>
        </div>
        <div className="relative mt-5">
          <p className="text-[10px] uppercase tracking-[0.2em] font-black text-muted-foreground">{card.label}</p>
          <p className="text-3xl font-black text-foreground mt-1 tracking-tighter">{card.value}</p>
        </div>
        <div className="relative mt-4 h-12 opacity-40 group-hover:opacity-100 transition-opacity">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={card.spark}>
              <Line
                type="monotone"
                dataKey="v"
                stroke="hsl(var(--primary))"
                strokeWidth={3}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    ))}
  </div>
);

/* ─── Performance Chart ─── */
const PerformanceChart = ({ recentOrders }: { recentOrders: any[] }) => {
  const chartData = useMemo(() => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const map: Record<string, { orders: number; revenue: number }> = {};
    days.forEach((d) => { map[d] = { orders: 0, revenue: 0 }; });
    
    if (Array.isArray(recentOrders)) {
      recentOrders.forEach((o) => {
        if (!o?.created_at) return;
        const day = new Date(o.created_at).toLocaleDateString("en", { weekday: "short" });
        if (map[day]) {
          map[day].orders += 1;
          map[day].revenue += Number(o.total) || 0;
        }
      });
    }
    return days.map((d) => ({ name: d, orders: map[d].orders, revenue: Math.round(map[d].revenue / 1000) }));
  }, [recentOrders]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="bg-card rounded-[2.5rem] border border-border/60 shadow-soft p-8 relative overflow-hidden h-full"
    >
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="relative flex items-start justify-between mb-10 flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
               <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-foreground">Revenue Analytics</h2>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-0.5">Weekly Performance Stream</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
           <div className="px-3 py-1.5 rounded-xl bg-success/10 text-success text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              Live Pulse
           </div>
        </div>
      </div>
      <div className="relative h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 8" stroke="hsl(var(--border))" vertical={false} opacity={0.5} />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: "hsl(var(--muted-foreground))" }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 800, fill: "hsl(var(--muted-foreground))" }} dx={-10} />
            <Tooltip
              cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 800,
                boxShadow: "0 10px 30px -10px rgba(0,0,0,0.1)"
              }}
            />
            <Area type="monotone" dataKey="orders" stroke="hsl(var(--primary))" fill="url(#ordersFill)" strokeWidth={4} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};

/* ─── Status Donut ─── */
const StatusDonut = ({ stats }: { stats: any }) => {
  const delivered = Number(stats?.completedOrders) || 0;
  const active = Math.max(0, (Number(stats?.totalOrders) || 0) - delivered);
  const total = delivered + active || 1;
  const data = [
    { name: "Delivered", value: delivered, color: "#fff" },
    { name: "Active", value: active, color: "rgba(255,255,255,0.2)" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="rounded-[2.5rem] p-8 text-white relative overflow-hidden h-full flex flex-col bg-gradient-primary shadow-glow"
    >
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] opacity-80 font-black">Daily Fulfillment</p>
          <p className="text-4xl font-black mt-1 tracking-tighter">{stats?.totalOrders || 0}</p>
        </div>
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-2.5 shadow-sm group hover:scale-110 transition-transform">
          <Zap className="h-5 w-5 fill-current" />
        </div>
      </div>
      <div className="relative flex-1 flex items-center justify-center my-8">
        <div className="w-48 h-48 relative">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={data} innerRadius={60} outerRadius={85} paddingAngle={4} dataKey="value" stroke="none" isAnimationActive={false}>
                {data.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xl font-black tracking-tighter">{Math.round((delivered / total) * 100)}%</span>
            <span className="text-[10px] uppercase tracking-[0.2em] font-black opacity-60">Success</span>
          </div>
        </div>
      </div>
      <div className="relative space-y-3">
         <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
            <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-white" /> Delivered</div>
            <span className="opacity-80">{delivered}</span>
         </div>
         <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
            <div className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-white/20" /> In Progress</div>
            <span className="opacity-80">{active}</span>
         </div>
      </div>
    </motion.div>
  );
};

/* ─── Recent Orders ─── */
const RecentOrders = ({ recentOrders, navigate, startOrderAutomation }: { recentOrders: any[]; navigate: any; startOrderAutomation: any }) => {
  const statusStyles: Record<string, { style: string; label: string }> = {
    pending: { style: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", label: "Pending" },
    confirmed: { style: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20", label: "Preparing" },
    preparing: { style: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20", label: "Cooking" },
    ready_for_pickup: { style: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", label: "Ready" },
    out_for_delivery: { style: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20", label: "On the Way" },
    delivered: { style: "bg-success/10 text-success border-success/20", label: "Delivered" },
    cancelled: { style: "bg-destructive/10 text-destructive border-destructive/20", label: "Cancelled" },
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="bg-card rounded-[2.5rem] border border-border/60 shadow-soft overflow-hidden h-full"
    >
      <div className="px-8 py-6 flex items-center justify-between border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
             <Package className="h-4 w-4" />
          </div>
          <h2 className="text-base font-black tracking-tight text-foreground">Recent Order Stream</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate("/admin/orders")} className="rounded-xl text-xs font-black uppercase tracking-widest text-primary hover:bg-primary/5">
          Full Log <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/40 bg-muted/10">
              <th className="text-left px-8 py-4 font-black text-muted-foreground text-[10px] uppercase tracking-[0.2em]">Hash ID</th>
              <th className="text-left px-8 py-4 font-black text-muted-foreground text-[10px] uppercase tracking-[0.2em]">Customer</th>
              <th className="text-left px-8 py-4 font-black text-muted-foreground text-[10px] uppercase tracking-[0.2em]">Lifecycle</th>
              <th className="text-right px-8 py-4 font-black text-muted-foreground text-[10px] uppercase tracking-[0.2em]">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {!Array.isArray(recentOrders) || recentOrders.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-20 text-center">
                   <div className="flex flex-col items-center gap-2">
                      <ShoppingBag className="h-10 w-10 text-muted-foreground/20" />
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">No active orders in stream</p>
                   </div>
                </td>
              </tr>
            ) : recentOrders.slice(0, 6).map((o, i) => {
              if (!o?.id) return null;
              const st = statusStyles[o.status] || statusStyles.pending;
              return (
                <tr key={o.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="px-8 py-4.5 font-mono text-[10px] font-black text-foreground opacity-60 group-hover:opacity-100 transition-opacity">#{String(o.id).slice(0, 8).toUpperCase()}</td>
                  <td className="px-8 py-4.5">
                     <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-black text-primary uppercase">{(o.customerName || "U")[0]}</div>
                        <span className="font-bold text-foreground tracking-tight text-xs">{o.customerName || "Premium Guest"}</span>
                     </div>
                  </td>
                  <td className="px-8 py-4.5">
                    {o.status === "pending" ? (
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="h-7 text-[9px] font-black uppercase tracking-widest rounded-full border-primary/30 text-primary hover:bg-primary hover:text-white transition-all shadow-glow-sm"
                        onClick={() => startOrderAutomation(o.id, 30)}
                      >
                        Accept
                      </Button>
                    ) : (
                      <span className={cn("inline-flex px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.15em] border transition-all", st.style)}>
                        {st.label}
                      </span>
                    )}
                  </td>
                  <td className="px-8 py-4.5 text-right font-black text-foreground text-xs">{formatPrice(o.total || 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

/* ─── Main ─── */
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const { startOrderAutomation } = useDeliveryAutomation(recentOrders);
  const [trendingItems, setTrendingItems] = useState<any[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setRefreshing(true);

      const [statsData, ordersRes, menuRes, profilesRes] = await Promise.all([
        getAdminStats().catch(() => ({ totalOrders: 0, totalRevenue: 0 })),
        supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(20),
        supabase.from("menu_items").select("id"),
        supabase.from("profiles").select("id"),
      ]);
      
      setStats(statsData);
      const orders = ordersRes?.data || [];
      const userIds = [...new Set(orders.map((o: any) => o?.user_id))].filter(Boolean);
      
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
        const map: Record<string, string> = {};
        (profiles || []).forEach((p: any) => { if(p?.user_id) map[p.user_id] = p.full_name || "Customer"; });
        orders.forEach((o: any) => { o.customerName = map[o.user_id] || "Customer"; });
      }
      
      setRecentOrders(orders);
      setCustomerCount(profilesRes?.data?.length || 0);

      const { data: orderItems } = await supabase.from("order_items").select("name, quantity");
      if (Array.isArray(orderItems)) {
        const itemMap: Record<string, { name: string; sold: number }> = {};
        orderItems.forEach((i: any) => {
          if (!i?.name) return;
          if (!itemMap[i.name]) itemMap[i.name] = { name: i.name, sold: 0 };
          itemMap[i.name].sold += Number(i.quantity) || 0;
        });
        setTrendingItems(Object.values(itemMap).sort((a, b) => b.sold - a.sold).slice(0, 5));
      }
    } catch (error) {
      console.error("Dashboard error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData(true);
    const channel = supabase.channel("dashboard-updates").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData(false)).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const totalOrders = stats?.totalOrders || 0;
  const totalRevenue = stats?.totalRevenue || 0;
  const activeDeliveries = Array.isArray(recentOrders) 
    ? recentOrders.filter((o) => ["confirmed", "preparing", "out_for_delivery", "ready_for_pickup"].includes(o.status)).length 
    : 0;

  const sparkUp = [{ v: 2 }, { v: 5 }, { v: 3 }, { v: 7 }, { v: 5 }, { v: 9 }, { v: 7 }];
  const sparkDown = [{ v: 7 }, { v: 5 }, { v: 6 }, { v: 3 }, { v: 5 }, { v: 2 }, { v: 4 }];

  const cards: KpiCard[] = [
    { label: "Net Revenue", value: formatPrice(totalRevenue), trend: "+12.4%", trendUp: true, spark: sparkUp, icon: DollarSign, accent: "bg-gradient-primary" },
    { label: "Gross Orders", value: totalOrders.toLocaleString(), trend: "+8.2%", trendUp: true, spark: sparkUp, icon: ShoppingBag, accent: "bg-gradient-to-br from-blue-500 to-cyan-500" },
    { label: "Fleet Activity", value: activeDeliveries.toString(), trend: "+5.9%", trendUp: true, spark: sparkUp, icon: Truck, accent: "bg-gradient-to-br from-violet-500 to-purple-500" },
    { label: "Active Clients", value: customerCount.toLocaleString(), trend: "-2.4%", trendUp: false, spark: sparkDown, icon: Users, accent: "bg-gradient-to-br from-emerald-500 to-teal-500" },
  ];

  return (
    <AdminLayout 
      title="System Intelligence"
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchData(false)} disabled={refreshing} className="h-9 rounded-xl border-border/60 bg-card gap-2 font-black uppercase tracking-widest text-[10px]">
           <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} /> {refreshing ? "Syncing..." : "Sync Data"}
        </Button>
      }
    >
      <div className="relative">
        <AnimatePresence>
          {refreshing && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute -top-2 left-0 right-0 h-0.5 bg-primary/20 overflow-hidden z-20"
            >
              <motion.div 
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-1/4 h-full bg-primary"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-40 rounded-[2rem]" />)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Skeleton className="lg:col-span-2 h-[450px] rounded-[2.5rem]" />
              <Skeleton className="h-[450px] rounded-[2.5rem]" />
            </div>
          </div>
        ) : (
          <div className="space-y-8 max-w-[1600px] mx-auto">
            <KpiGrid cards={cards} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2"><PerformanceChart recentOrders={recentOrders} /></div>
              <StatusDonut stats={stats} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <RecentOrders 
                  recentOrders={recentOrders} 
                  navigate={navigate} 
                  startOrderAutomation={startOrderAutomation}
                />
              </div>
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.6 }}
                className="bg-card rounded-[2.5rem] border border-border/60 p-8 flex flex-col h-full shadow-soft relative overflow-hidden group"
              >
                <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:scale-150 transition-transform" />
                <div className="relative z-10 space-y-6">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                         <Target className="h-5 w-5" />
                      </div>
                      <h3 className="font-black tracking-tight text-foreground">Advanced Insights</h3>
                   </div>
                   <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-4">
                      <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center border-2 border-dashed border-border/60">
                         <Activity className="h-6 w-6 text-muted-foreground/30" />
                      </div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest max-w-[200px]">AI-powered analytics and predictive modeling coming in v2.0</p>
                   </div>
                   <Button variant="outline" className="w-full h-12 rounded-2xl border-border/60 font-black uppercase tracking-widest text-[10px] hover:bg-primary hover:text-primary-foreground transition-all">Preview Roadmap</Button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
