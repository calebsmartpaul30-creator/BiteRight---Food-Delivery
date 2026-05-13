import { useState, useEffect } from "react";
import { 
  Plus, Truck, MapPin, Phone, Calendar, 
  MoreVertical, ShieldCheck, ShieldAlert,
  Search, Filter, ExternalLink, Trash2, RefreshCw,
  Navigation, Award, CheckCircle2, Circle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";
import AdminLayout from "@/components/AdminLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const AdminDrivers = () => {
  const { toast } = useToast();
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [vehicleType, setVehicleType] = useState("motorcycle");

  const fetchDrivers = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setRefreshing(true);

      const { data, error } = await supabase
        .from("drivers")
        .select("*, profiles:user_id(full_name, phone, avatar_url)");
      
      if (error) throw error;
      setDrivers(data || []);
    } catch (error: any) {
      console.error("Error fetching drivers:", error);
      toast({
        title: "Connection Error",
        description: error.message || "Failed to load drivers.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDrivers(true);
    const channel = supabase
      .channel("admin-drivers")
      .on("postgres_changes", { event: "*", schema: "public", table: "drivers" }, () => fetchDrivers(false))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleAdd = async () => {
    if (!userId.trim()) {
      toast({ title: "Required Field", description: "Please enter a valid User ID.", variant: "destructive" });
      return;
    }
    try {
      const { error } = await supabase.from("drivers").insert({ user_id: userId, vehicle_type: vehicleType });
      if (error) throw error;
      
      toast({ title: "Driver Registered", description: "The user has been added to your fleet." });
      setShowAdd(false);
      setUserId("");
      fetchDrivers(false);
    } catch (error: any) {
      toast({ title: "Registration Failed", description: error.message, variant: "destructive" });
    }
  };

  const filteredDrivers = drivers.filter(d => {
    const s = search.toLowerCase();
    const name = (d.profiles?.full_name || "").toLowerCase();
    const uid = (d.user_id || "").toLowerCase();
    return name.includes(s) || uid.includes(s);
  });

  return (
    <AdminLayout title="Fleet Management">
      <div className="space-y-6 max-w-[1600px] mx-auto">
        {/* Header Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search drivers by name or ID..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-12 bg-card border-border/60 rounded-2xl focus:ring-primary/20 shadow-soft"
              />
            </div>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={() => fetchDrivers(false)}
              disabled={refreshing}
              className="h-12 w-12 rounded-2xl bg-card border-border/60 shadow-soft shrink-0"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
          </div>
          <Button onClick={() => setShowAdd(true)} className="h-12 rounded-2xl px-6 gap-2 shadow-lg shadow-primary/20 w-full md:w-auto font-black uppercase tracking-wider text-xs">
            <Plus className="h-4 w-4" /> Register New Driver
          </Button>
        </div>

        {/* Driver Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
           {[
             { label: "Total Fleet", val: drivers.length, icon: Truck, color: "text-primary", bg: "bg-primary/10" },
             { label: "Active Now", val: drivers.filter(d => d.is_online).length, icon: Navigation, color: "text-success", bg: "bg-success/10" },
             { label: "On Duty", val: 0, icon: CheckCircle2, color: "text-blue-500", bg: "bg-blue-500/10" },
             { label: "Avg Rating", val: "4.9", icon: Award, color: "text-amber-500", bg: "bg-amber-500/10" }
           ].map((stat, i) => (
             <motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: i * 0.1 }}
               key={stat.label} 
               className="bg-card p-5 rounded-[2rem] border border-border/60 shadow-soft relative overflow-hidden group"
             >
                <div className={cn("absolute -right-4 -top-4 w-24 h-24 rounded-full opacity-5 blur-2xl transition-all group-hover:scale-150", stat.bg)} />
                <div className="flex items-start justify-between relative z-10">
                  <div>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                    <p className="text-3xl font-black tracking-tight">{stat.val}</p>
                  </div>
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shadow-sm", stat.bg, stat.color)}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
             </motion.div>
           ))}
        </div>

        {/* Add Driver Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent className="sm:max-w-md rounded-[2.5rem] border-border/60 p-0 overflow-hidden">
            <div className="p-8 border-b border-border/40 bg-muted/20">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black tracking-tight">Register Fleet Member</DialogTitle>
                <DialogDescription className="font-medium">Link a user account to the delivery fleet.</DialogDescription>
              </DialogHeader>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">User Account UUID</label>
                <Input placeholder="00000000-0000-0000-0000-000000000000" value={userId} onChange={(e) => setUserId(e.target.value)} className="h-12 rounded-2xl bg-muted/30 border-transparent font-mono text-xs" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Primary Vehicle</label>
                <Select value={vehicleType} onValueChange={setVehicleType}>
                  <SelectTrigger className="h-12 rounded-2xl bg-muted/30 border-transparent font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-border/60">
                    <SelectItem value="motorcycle" className="rounded-xl font-bold">Motorcycle / Scooter</SelectItem>
                    <SelectItem value="bicycle" className="rounded-xl font-bold">Bicycle / E-Bike</SelectItem>
                    <SelectItem value="car" className="rounded-xl font-bold">Car / Delivery Van</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAdd} className="w-full h-14 rounded-2xl shadow-xl shadow-primary/20 font-black uppercase tracking-widest text-sm">Onboard Driver</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Drivers Table */}
        <div className="bg-card rounded-[2.5rem] border border-border/60 shadow-premium overflow-hidden relative">
          {refreshing && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary/20 overflow-hidden z-20">
              <motion.div 
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="w-1/3 h-full bg-primary"
              />
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 border-b border-border/60">
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Fleet Member</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Asset Type</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Activity</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Net Earnings</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Live Status</th>
                  <th className="text-right px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-8 py-6"><Skeleton className="h-14 w-full rounded-2xl" /></td></tr>
                  ))
                ) : filteredDrivers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
                          <Truck className="h-8 w-8 text-muted-foreground/30" />
                        </div>
                        <p className="text-muted-foreground font-bold">No registered drivers found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredDrivers.map((d, i) => {
                    const initials = (d.profiles?.full_name || "D")
                      .split(" ")
                      .filter(Boolean)
                      .map((n:any) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2) || "D";
                    return (
                      <motion.tr 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.05 }}
                        key={d.id || Math.random()} 
                        className="hover:bg-muted/30 transition-colors group"
                      >
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <Avatar className="h-12 w-12 border-2 border-background shadow-md group-hover:scale-105 transition-transform">
                              <AvatarImage src={d.profiles?.avatar_url} />
                              <AvatarFallback className="bg-primary/10 text-primary font-black text-xs">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col gap-0.5">
                              <span className="font-black text-foreground text-base tracking-tight">{(d as any).profiles?.full_name || "Premium Driver"}</span>
                              <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest opacity-60">
                                <Phone className="h-2.5 w-2.5" />
                                {d.profiles?.phone || "No direct line"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <Badge variant="secondary" className="capitalize text-[10px] font-black tracking-widest rounded-lg border-none px-3 py-1.5 bg-muted/50 text-foreground/70">
                            {d.vehicle_type || "Standard"}
                          </Badge>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2">
                             <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary font-black text-xs">
                               {d.total_deliveries || 0}
                             </div>
                             <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Deliveries</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex flex-col">
                             <span className="font-black text-foreground text-base tracking-tight">{formatPrice(d.total_earnings || 0)}</span>
                             <span className="text-[9px] font-black uppercase tracking-[0.2em] text-success opacity-80">Paid Out</span>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className={cn(
                            "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.15em] border transition-all",
                            d.is_online ? "bg-success/10 text-success border-success/20 shadow-sm shadow-success/5" : "bg-muted text-muted-foreground border-transparent opacity-60"
                          )}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", d.is_online ? "bg-success animate-pulse" : "bg-muted-foreground/40")} />
                            {d.is_online ? "Online" : "Away"}
                          </div>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all">
                              <ExternalLink className="h-5 w-5" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-muted">
                                  <MoreVertical className="h-5 w-5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56 p-2 rounded-2xl shadow-premium border-border/40 backdrop-blur-xl bg-background/95">
                                <DropdownMenuLabel className="px-3 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Fleet Control</DropdownMenuLabel>
                                <DropdownMenuSeparator className="mx-1" />
                                <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 focus:bg-primary/5 group">
                                  <Navigation className="h-4 w-4 text-muted-foreground group-focus:text-primary" /> Track Live Location
                                </DropdownMenuItem>
                                <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 focus:bg-primary/5 group">
                                  <Award className="h-4 w-4 text-muted-foreground group-focus:text-primary" /> Performance Review
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="mx-1" />
                                <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 text-destructive focus:bg-destructive/10 focus:text-destructive group">
                                  <Trash2 className="h-4 w-4" /> Decommission Driver
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDrivers;
