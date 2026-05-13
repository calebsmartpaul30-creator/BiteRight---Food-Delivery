import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/currency";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useDeliveryAutomation } from "@/hooks/useDeliveryAutomation";
import AdminLayout from "@/components/AdminLayout";
import { Search, Filter, Calendar, MoreVertical, Trash2, ExternalLink, Package, User, MapPin, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"] as const;

const statusStyles: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  pending: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", dot: "bg-amber-500", label: "Pending" },
  confirmed: { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400", dot: "bg-blue-500", label: "Preparing" },
  preparing: { bg: "bg-orange-500/10", text: "text-orange-600 dark:text-orange-400", dot: "bg-orange-500", label: "Cooking" },
  ready_for_pickup: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500", label: "Ready" },
  out_for_delivery: { bg: "bg-purple-500/10", text: "text-purple-600 dark:text-purple-400", dot: "bg-purple-500", label: "On the Way" },
  delivered: { bg: "bg-success/10", text: "text-success", dot: "bg-success", label: "Delivered" },
  cancelled: { bg: "bg-destructive/10", text: "text-destructive", dot: "bg-destructive", label: "Cancelled" },
};

const AdminOrders = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const { startOrderAutomation } = useDeliveryAutomation(orders);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
  const [tempDuration, setTempDuration] = useState<number>(30);

  const fetchData = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      // Fetch orders and drivers
      const [ordersRes, driversRes] = await Promise.all([
        supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }),
        supabase.from("drivers").select("*"),
      ]);

      if (ordersRes.error) throw ordersRes.error;
      if (driversRes.error) throw driversRes.error;

      const fetchedOrders = ordersRes.data || [];
      const fetchedDrivers = driversRes.data || [];

      // Fetch profiles for customers, drivers, and assigned drivers
      const customerUserIds = [...new Set(fetchedOrders.map(o => o?.user_id))].filter(Boolean);
      const registeredDriverUserIds = [...new Set(fetchedDrivers.map(d => d?.user_id))].filter(Boolean);
      const assignedDriverUserIds = [...new Set(fetchedOrders.map(o => o?.driver_id))].filter(Boolean);
      const allUserIds = [...new Set([...customerUserIds, ...registeredDriverUserIds, ...assignedDriverUserIds])];

      let profileMap: Record<string, string> = {};
      if (allUserIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", allUserIds);
        
        if (!profileError && profiles) {
          profiles.forEach(p => {
            if (p?.user_id) profileMap[p.user_id] = p.full_name || "Unknown";
          });
        }
      }

      // Map customer and assigned driver names to orders
      const ordersWithNames = fetchedOrders.map(o => ({
        ...o,
        customer_name: (o?.user_id && profileMap[o.user_id]) || "Guest",
        assigned_driver_name: (o?.driver_id && profileMap[o.driver_id]) || null
      }));

      // Map driver names to registered drivers list
      const driversWithNames = fetchedDrivers.map(d => ({
        ...d,
        profiles: { full_name: (d?.user_id && profileMap[d.user_id]) || "Driver" }
      }));

      setOrders(ordersWithNames);
      setDrivers(driversWithNames);

      // Update selectedOrder if one is currently open to reflect fresh data
      if (selectedOrder) {
        const updated = ordersWithNames.find(o => o.id === selectedOrder.id);
        if (updated) setSelectedOrder(updated);
      }
    } catch (error: any) {
      console.error("Error fetching admin orders:", error);
      toast({ 
        title: "Error fetching data", 
        description: error.message || "Something went wrong", 
        variant: "destructive" 
      });
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedOrder) {
      setTempDuration(selectedOrder.estimated_delivery_duration || 30);
    }
  }, [selectedOrder]);

  useEffect(() => {
    fetchData(true);
    
    // Subscribe to both orders and drivers changes
    const ordersChannel = supabase
      .channel("admin-orders-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData(false))
      .subscribe();
      
    const driversChannel = supabase
      .channel("admin-drivers-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "drivers" }, () => fetchData(false))
      .subscribe();

    return () => { 
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(driversChannel);
    };
  }, []);

  const updateStatus = async (orderId: string, status: string) => {
    const updates: any = { status: status as any };
    
    // If moving to out_for_delivery, record the time
    if (status === "out_for_delivery") {
      updates.updated_at = new Date().toISOString();
    }

    const { error } = await supabase.from("orders").update(updates).eq("id", orderId);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Status Updated", description: `Order status set to ${status.replace(/_/g, " ")}` });
      fetchData();
    }
  };

  const updateDuration = async (orderId: string, duration: number) => {
    if (duration < 0) {
      toast({ title: "Invalid Duration", description: "Duration cannot be negative", variant: "destructive" });
      return;
    }

    // Since estimated_delivery_duration is not in the DB schema, 
    // we'll just update it locally for this session in a real-world scenario.
    // For now, we'll just notify the user.
    toast({ 
      title: "Duration Updated (Demo)", 
      description: `Estimated delivery time set to ${duration} minutes. Note: This is a demo-only update.` 
    });
    
    // We still call fetchData to refresh the UI
    fetchData();
  };

  const assignDriver = async (orderId: string, driverUserId: string) => {
    const value = driverUserId === "unassigned" ? null : driverUserId;
    const { error } = await supabase.from("orders").update({ driver_id: value }).eq("id", orderId);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Driver Assigned", description: driverUserId === "unassigned" ? "Order unassigned" : "The order has been assigned to the driver." });
      fetchData();
    }
  };

  const deleteOrder = async (orderId: string) => {
    try {
      await supabase.from("order_items").delete().eq("order_id", orderId);
      const { error } = await supabase.from("orders").delete().eq("id", orderId);
      if (error) throw error;
      
      toast({ title: "Order Deleted" });
      fetchData();
    } catch (error: any) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
    } finally {
      setOrderToDelete(null);
    }
  };

  const contactCustomer = (order: any) => {
    toast({
      title: "Contacting Customer",
      description: `Opening communication with ${order.customer_name || 'Guest'}...`,
    });
    // In a real app, this could open a chat, email, or phone
    if (order.user_id) {
      console.log("Contact customer with user_id:", order.user_id);
    }
  };

  const viewInvoice = (order: any) => {
    toast({
      title: "Generating Invoice",
      description: `Preparing full invoice for order #${order.id.slice(0, 8)}...`,
    });
    // In a real app, this could navigate to an invoice page or generate a PDF
  };

  const filtered = orders.filter((o) => {
    if (!o) return false;
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (dateFilter) {
      if (!o.created_at) return false;
      try {
        const orderDate = new Date(o.created_at).toISOString().slice(0, 10);
        if (orderDate !== dateFilter) return false;
      } catch (e) {
        return false;
      }
    }
    if (search) {
      const s = search.toLowerCase();
      const itemNames = o.order_items?.map((i: any) => (i?.name || "").toLowerCase()).join(" ") || "";
      const customerName = (o.customer_name || "").toLowerCase();
      const deliveryAddress = (o.delivery_address || "").toLowerCase();
      const orderId = (o.id || "").toLowerCase();
      
      return (
        orderId.includes(s) || 
        itemNames.includes(s) || 
        deliveryAddress.includes(s) ||
        customerName.includes(s)
      );
    }
    return true;
  });

  return (
    <AdminLayout title="Orders">
      <div className="space-y-6">
        {/* Header Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card p-4 rounded-2xl border border-border/60 shadow-soft">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors" />
            <Input 
              placeholder="Search by ID, customer, or items..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="pl-10 h-11 bg-muted/40 border-transparent focus:bg-background focus:border-primary/30 rounded-xl transition-all" 
            />
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-auto">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-11 w-full md:w-44 bg-muted/40 border-transparent rounded-xl focus:ring-0">
                  <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border/60">
                  <SelectItem value="all">All Status</SelectItem>
                  {ORDER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="relative w-full md:w-auto">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input 
                type="date" 
                value={dateFilter} 
                onChange={(e) => setDateFilter(e.target.value)} 
                className="pl-10 h-11 w-full md:w-44 bg-muted/40 border-transparent rounded-xl focus:ring-0" 
              />
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card p-4 rounded-2xl border border-border/60 shadow-soft">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Orders</p>
            <p className="text-2xl font-bold mt-1">{orders.length}</p>
          </div>
          <div className="bg-card p-4 rounded-2xl border border-border/60 shadow-soft">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pending</p>
            <p className="text-2xl font-bold mt-1 text-amber-500">{orders.filter(o => o.status === "pending").length}</p>
          </div>
          <div className="bg-card p-4 rounded-2xl border border-border/60 shadow-soft">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Delivered</p>
            <p className="text-2xl font-bold mt-1 text-success">{orders.filter(o => o.status === "delivered").length}</p>
          </div>
          <div className="bg-card p-4 rounded-2xl border border-border/60 shadow-soft">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Revenue</p>
            <p className="text-2xl font-bold mt-1 text-primary">
              {formatPrice(orders.filter(o => o.status === "delivered").reduce((sum, o) => sum + (o.total || 0), 0))}
            </p>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-card rounded-2xl border border-border/60 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 border-b border-border/60">
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Order Detail</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Customer</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Status</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Driver</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Amount</th>
                  <th className="text-right px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-6 py-4"><Skeleton className="h-12 w-full rounded-xl" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No matching orders found.</td></tr>
                ) : (
                  filtered.map((o) => {
                    const style = statusStyles[o.status] || statusStyles.pending;
                    return (
                      <tr 
                        key={o.id} 
                        className="hover:bg-muted/30 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-xs font-bold text-foreground">#{o?.id ? o.id.slice(0, 8).toUpperCase() : "N/A"}</span>
                            <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                              <Package className="h-3 w-3" />
                              <span className="truncate max-w-[150px]">{o?.order_items?.map((i: any) => i?.name || "Item").join(", ") || "No items"}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                              <User className="h-3 w-3 text-muted-foreground" />
                              <span className="font-semibold text-foreground">{o?.customer_name || "Guest"}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-muted-foreground text-[10px]">
                              <MapPin className="h-2.5 w-2.5" />
                              <span className="truncate max-w-[120px]">{o?.delivery_address || "No address"}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {o.status === "pending" ? (
                            <Button 
                              size="sm" 
                              className="bg-primary hover:bg-primary/90 text-white font-bold rounded-full px-4 h-8 animate-pulse shadow-glow"
                              onClick={() => startOrderAutomation(o.id, o.estimated_delivery_duration || 30)}
                            >
                              Accept Order
                            </Button>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild disabled={!o?.id}>
                                <button className={cn(
                                  "flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all active:scale-95",
                                  style.bg, style.text, "border-transparent hover:border-current"
                                )}>
                                  <span className={cn("w-1.5 h-1.5 rounded-full", style.dot)} />
                                  {style.label}
                                  <ChevronDown className="h-3 w-3 opacity-50" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent className="rounded-xl border-border/60 w-44">
                                {ORDER_STATUSES.map((s) => (
                                  <DropdownMenuItem 
                                    key={s} 
                                    className="capitalize text-xs font-medium py-2"
                                    onClick={() => o?.id && updateStatus(o.id, s)}
                                  >
                                    {statusStyles[s]?.label || s.replace(/_/g, " ")}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <Select value={o?.driver_id || "unassigned"} onValueChange={(v) => o?.id && assignDriver(o.id, v)}>
                            <SelectTrigger className="h-9 w-36 rounded-xl text-xs bg-muted/40 border-transparent focus:ring-0">
                              <SelectValue placeholder="Select Driver" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-border/60">
                              <SelectItem value="unassigned" className="text-muted-foreground">Unassigned</SelectItem>
                              {Array.isArray(drivers) && drivers.map((d) => (
                                d?.user_id && (
                                  <SelectItem key={d.user_id} value={d.user_id}>
                                    {d.profiles?.full_name || "Driver"}
                                  </SelectItem>
                                )
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="font-bold text-foreground">{formatPrice(o?.total || 0)}</span>
                            <span className="text-[10px] text-muted-foreground uppercase">{(o?.payment_method || "N/A").replace(/_/g, " ")}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors"
                              onClick={() => setSelectedOrder(o)}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild disabled={!o?.id}>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-muted">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-xl border-border/60">
                                <DropdownMenuItem 
                                  className="text-xs font-medium py-2"
                                  onClick={() => viewInvoice(o)}
                                >
                                  View Full Invoice
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-xs font-medium py-2"
                                  onClick={() => contactCustomer(o)}
                                >
                                  Contact Customer
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-xs font-medium py-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                                  onClick={() => o?.id && setOrderToDelete(o.id)}
                                >
                                  Delete Order
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl rounded-[2.5rem] border-border/60 p-0 overflow-hidden">
          {selectedOrder && (
            <>
              <div className="p-8 border-b border-border/40 bg-muted/20">
                <DialogHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-3">
                        Order Details
                        <Badge variant="outline" className="font-mono text-xs uppercase">
                          #{selectedOrder.id.slice(0, 8)}
                        </Badge>
                      </DialogTitle>
                      <DialogDescription className="font-medium mt-1">
                        Placed on {new Date(selectedOrder.created_at).toLocaleString()}
                      </DialogDescription>
                    </div>
                    {(() => {
                      const style = statusStyles[selectedOrder.status] || statusStyles.pending;
                      return (
                        <div className={cn("px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest", style.bg, style.text)}>
                          {selectedOrder.status.replace(/_/g, " ")}
                        </div>
                      );
                    })()}
                  </div>
                </DialogHeader>
              </div>

              <div className="p-8 space-y-8 overflow-y-auto max-h-[70vh]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Customer Information</h4>
                    <div className="bg-muted/30 p-4 rounded-2xl space-y-3">
                      <div className="flex items-center gap-3">
                        <User className="w-4 h-4 text-primary" />
                        <span className="font-bold">{selectedOrder.customer_name}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-primary mt-1" />
                        <span className="text-sm font-medium leading-relaxed">{selectedOrder.delivery_address}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Logistics</h4>
                    <div className="bg-muted/30 p-4 rounded-2xl space-y-4">
                      <div className="flex items-center gap-3">
                        <Package className="w-4 h-4 text-primary" />
                        <span className="font-bold">
                          {selectedOrder.assigned_driver_name ? `Assigned: ${selectedOrder.assigned_driver_name}` : "Unassigned"}
                        </span>
                      </div>
                      
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Assign Courier</label>
                        <Select 
                          value={selectedOrder.driver_id || "unassigned"} 
                          onValueChange={(val) => assignDriver(selectedOrder.id, val)}
                        >
                          <SelectTrigger className="h-10 rounded-xl bg-background border-border/60 font-bold text-xs">
                            <SelectValue placeholder="Select Courier" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-border/60">
                            <SelectItem value="unassigned" className="text-xs font-bold">Unassigned</SelectItem>
                            {drivers.map((d) => (
                              <SelectItem key={d.id} value={d.user_id} className="text-xs font-bold">
                                {d.profiles?.full_name || "Premium Rider"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Automated Progress</label>
                        <div className="relative h-2 bg-muted rounded-full overflow-hidden border border-border/40">
                          {(() => {
                            const currentIdx = ORDER_STATUSES.indexOf(selectedOrder.status as any);
                            const progress = Math.min(100, Math.max(0, (currentIdx / (ORDER_STATUSES.length - 2)) * 100));
                            return (
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                className={cn(
                                  "h-full rounded-full transition-all duration-1000",
                                  selectedOrder.status === 'delivered' ? "bg-success" : "bg-gradient-primary"
                                )}
                              />
                            );
                          })()}
                        </div>
                        <div className="flex justify-between text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">
                           <span>Start</span>
                           <span>{statusStyles[selectedOrder.status]?.label || selectedOrder.status}</span>
                           <span>End</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Est. Delivery Time (Mins)</label>
                        <div className="flex items-center gap-2">
                          <Input 
                            type="number" 
                            value={tempDuration}
                            onChange={(e) => setTempDuration(parseInt(e.target.value) || 0)}
                            className="h-8 w-20 text-xs rounded-lg bg-background"
                          />
                          <Button 
                            size="sm" 
                            className="h-8 text-[10px] font-bold px-3 rounded-lg"
                            onClick={() => updateDuration(selectedOrder.id, tempDuration)}
                            disabled={tempDuration === selectedOrder.estimated_delivery_duration}
                          >
                            Save
                          </Button>
                        </div>
                      </div>

                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest pt-2 border-t border-border/40">
                        Courier ID: {selectedOrder.driver_id || "None"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Order Summary</h4>
                  <div className="border border-border/60 rounded-2xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/20 border-b border-border/40">
                        <tr>
                          <th className="text-left px-4 py-3 font-bold">Item</th>
                          <th className="text-center px-4 py-3 font-bold">Qty</th>
                          <th className="text-right px-4 py-3 font-bold">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {selectedOrder.order_items?.map((item: any, i: number) => (
                          <tr key={i}>
                            <td className="px-4 py-3 font-medium">{item.name}</td>
                            <td className="text-center px-4 py-3 font-bold">{item.quantity}</td>
                            <td className="text-right px-4 py-3 font-bold">{formatPrice(item.price * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/10">
                        <tr>
                          <td colSpan={2} className="px-4 py-4 text-right font-black uppercase tracking-widest text-xs">Total Amount</td>
                          <td className="px-4 py-4 text-right font-black text-lg text-primary">{formatPrice(selectedOrder.total)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!orderToDelete} onOpenChange={(open) => !open && setOrderToDelete(null)}>
        <AlertDialogContent className="rounded-2xl border-border/60">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bold">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the order
              and all its associated items from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl font-medium">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              className="rounded-xl font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => orderToDelete && deleteOrder(orderToDelete)}
            >
              Delete Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminOrders;
