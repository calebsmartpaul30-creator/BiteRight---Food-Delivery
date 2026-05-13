import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AdminLayout from "@/components/AdminLayout";
import { 
  Download, FileText, TrendingUp, TrendingDown, 
  Calendar, ShoppingCart, DollarSign, Package,
  ArrowUpRight, ArrowDownRight, Activity
} from "lucide-react";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const AdminReports = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("7");

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const since = new Date();
      since.setDate(since.getDate() - parseInt(period));
      const { data } = await supabase
        .from("orders").select("*, order_items(*)")
        .gte("created_at", since.toISOString())
        .order("created_at", { ascending: false });
      setOrders(data || []);
      setLoading(false);
    };
    fetch();
  }, [period]);

  const { totalRevenue, totalOrders, deliveredCount, cancelledCount, avgOrderValue } = useMemo(() => {
    const delivered = orders.filter((o) => o.status === "delivered");
    const rev = delivered.reduce((s, o) => s + (o.total || 0), 0);
    const count = orders.length;
    const delCount = delivered.length;
    const canCount = orders.filter((o) => o.status === "cancelled").length;
    const avg = count > 0 ? Math.round(rev / Math.max(delCount, 1)) : 0;
    
    return {
      totalRevenue: rev,
      totalOrders: count,
      deliveredCount: delCount,
      cancelledCount: canCount,
      avgOrderValue: avg
    };
  }, [orders]);

  // Top products calculation
  const topProducts = useMemo(() => {
    const itemMap: Record<string, { qty: number; revenue: number }> = {};
    orders.forEach((o) => o.order_items?.forEach((i: any) => {
      if (!itemMap[i.name]) itemMap[i.name] = { qty: 0, revenue: 0 };
      itemMap[i.name].qty += i.quantity;
      itemMap[i.name].revenue += i.price * i.quantity;
    }));
    return Object.entries(itemMap)
      .sort((a, b) => b[1].qty - a[1].qty)
      .slice(0, 5)
      .map(([name, data]) => ({ name, qty: data.qty, revenue: data.revenue }));
  }, [orders]);

  const maxQty = useMemo(() => {
    if (topProducts.length === 0) return 1;
    return Math.max(...topProducts.map(x => x.qty));
  }, [topProducts]);

  // Chart data calculation
  const chartData = useMemo(() => {
    const data: Record<string, { name: string; revenue: number; orders: number }> = {};
    const lastNDays = Array.from({ length: parseInt(period) }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }).reverse();

    lastNDays.forEach(day => {
      data[day] = { name: day, revenue: 0, orders: 0 };
    });

    orders.forEach(o => {
      const day = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (data[day]) {
        data[day].orders += 1;
        if (o.status === "delivered") data[day].revenue += o.total;
      }
    });

    return Object.values(data);
  }, [orders, period]);

  const exportCSV = () => {
    const rows = [["Order ID", "Date", "Items", "Total", "Status", "Payment Method"]];
    orders.forEach((o) => {
      rows.push([
        o.id,
        new Date(o.created_at).toLocaleString(),
        (o.order_items?.map((i: any) => `${i.name} x${i.quantity}`).join("; ") || ""),
        String(o.total),
        o.status,
        o.payment_method || "",
      ]);
    });
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-report-${period}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const labels: Record<string, string> = { "7": "Last 7 Days", "14": "Last 14 Days", "30": "Last 30 Days", "90": "Last 90 Days" };

  return (
    <AdminLayout title="Reports & Analytics">
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-card border border-border/60 p-1 rounded-xl shadow-soft">
            {Object.entries(labels).map(([v, l]) => (
              <button
                key={v}
                onClick={() => setPeriod(v)}
                className={cn(
                  "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                  period === v ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "text-muted-foreground hover:bg-muted"
                )}
              >
                {l}
              </button>
            ))}
          </div>
          <Button onClick={exportCSV} variant="outline" className="rounded-xl gap-2 h-11 border-border/60">
            <Download className="h-4 w-4" /> Export Report
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Revenue", value: formatPrice(totalRevenue), icon: DollarSign, color: "text-primary", bg: "bg-primary/10", trend: "+12.5%", up: true },
            { label: "Total Orders", value: totalOrders, icon: ShoppingCart, color: "text-blue-500", bg: "bg-blue-500/10", trend: "+8.2%", up: true },
            { label: "Avg. Order Value", value: formatPrice(avgOrderValue), icon: Activity, color: "text-orange-500", bg: "bg-orange-500/10", trend: "-2.4%", up: false },
            { label: "Completion Rate", value: `${Math.round((deliveredCount / Math.max(totalOrders, 1)) * 100)}%`, icon: TrendingUp, color: "text-success", bg: "bg-success/10", trend: "+4.1%", up: true },
          ].map((c, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={c.label} 
              className="bg-card rounded-2xl p-5 border border-border/60 shadow-soft"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", c.bg)}>
                  <c.icon className={cn("h-5 w-5", c.color)} />
                </div>
                <Badge variant="secondary" className={cn("rounded-lg font-bold text-[10px]", c.up ? "text-success bg-success/10" : "text-destructive bg-destructive/10")}>
                  {c.up ? <ArrowUpRight className="h-3 w-3 mr-0.5" /> : <ArrowDownRight className="h-3 w-3 mr-0.5" />}
                  {c.trend}
                </Badge>
              </div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{c.label}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{c.value}</p>
            </motion.div>
          ))}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card rounded-2xl border border-border/60 shadow-soft p-6">
            <div className="flex items-center justify-between mb-8">
               <h2 className="text-base font-bold">Revenue Growth</h2>
               <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary" /> Revenue</div>
               </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: "12px", border: "1px solid hsl(var(--border))" }}
                    itemStyle={{ fontSize: "12px", fontWeight: "bold" }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border/60 shadow-soft p-6">
            <h2 className="text-base font-bold mb-6">Top Selling Items</h2>
            <div className="space-y-5">
              {topProducts.map((p, i) => (
                <div key={p.name} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground truncate max-w-[150px]">{p.name}</span>
                    <span className="text-muted-foreground">{p.qty} sold</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(p.qty / maxQty) * 100}%` }}
                      className="h-full bg-primary rounded-full"
                    />
                  </div>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-center text-muted-foreground text-sm py-10">No data available</p>}
            </div>
          </div>
        </div>

        {/* Detailed Table */}
        <div className="bg-card rounded-2xl border border-border/60 shadow-soft overflow-hidden">
          <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
            <h2 className="text-base font-bold">Transaction History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 border-b border-border/60">
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">ID</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Date</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Items</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Status</th>
                  <th className="text-right px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {orders.slice(0, 10).map((o) => (
                  <tr key={o.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-[10px] font-bold">#{o.id.slice(0, 8).toUpperCase()}</td>
                    <td className="px-6 py-4 text-muted-foreground text-xs">{new Date(o.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs truncate max-w-[200px] block">{o.order_items?.map((i: any) => i.name).join(", ")}</span>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className="capitalize text-[10px] font-bold rounded-lg border-border/60">
                        {o.status.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-foreground">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReports;
