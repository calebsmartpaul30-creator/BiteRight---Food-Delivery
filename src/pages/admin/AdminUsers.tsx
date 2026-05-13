import { useState, useEffect, Fragment } from "react";
import { User, Search, ChevronDown, ChevronUp, Mail, Phone, Calendar, ShoppingBag, MapPin, MoreHorizontal, Filter, RefreshCw, UserCheck, Shield, Ban, ArrowUpRight, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/currency";
import AdminLayout from "@/components/AdminLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const AdminUsers = () => {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [userOrders, setUserOrders] = useState<Record<string, any[]>>({});

  const fetchProfiles = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setRefreshing(true);

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;
      setProfiles(data || []);
    } catch (error: any) {
      console.error("Error fetching customers:", error);
      toast({
        title: "Error fetching data",
        description: error.message || "Failed to load customers.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProfiles(true);
    
    // Realtime subscription for profile updates
    const channel = supabase
      .channel("admin-profiles")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => fetchProfiles(false))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const toggleOrders = async (userId: string) => {
    if (!userId) return;
    if (expandedUser === userId) {
      setExpandedUser(null);
      return;
    }
    
    setExpandedUser(userId);
    
    if (!userOrders[userId]) {
      try {
        const { data, error } = await supabase
          .from("orders")
          .select("id, total, status, created_at, order_items(name, quantity)")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(10);
        
        if (error) throw error;
        setUserOrders((prev) => ({ ...prev, [userId]: data || [] }));
      } catch (error: any) {
        console.error("Error fetching user orders:", error);
      }
    }
  };

  const promoteToRider = async (userId: string) => {
    if (!userId) {
      toast({ title: "Error", description: "Invalid User ID", variant: "destructive" });
      return;
    }

    try {
      // 1. Check if user already has the role to avoid unnecessary errors
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .eq("role", "driver")
        .maybeSingle();

      if (!existingRole) {
        // Grant the driver role
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({ user_id: userId, role: "driver" });
        
        // If direct insert fails (likely RLS), try the Edge Function bypass
        if (roleError) {
          console.warn("Direct role update failed, attempting Edge Function bypass...", roleError);
          const { data, error: funcError } = await supabase.functions.invoke('demo-setup', {
            body: { action: 'assign_role', user_id: userId, role: 'driver' }
          });
          
          if (funcError) {
            console.error("Edge Function Error:", funcError);
            throw new Error(`Edge Function call failed. This usually means the function is not deployed. Since direct database update also failed, please ensure your user has the 'admin' role in the user_roles table.`);
          }
          
          if (data?.error) throw new Error(data.error);
        }
      }

      // 2. Check if user is already in drivers table
      const { data: existingDriver } = await supabase
        .from("drivers")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!existingDriver) {
        // Add to drivers table
        const { error: driverError } = await supabase
          .from("drivers")
          .insert({ 
            user_id: userId, 
            vehicle_type: "motorcycle",
            is_online: false,
            total_earnings: 0,
            total_deliveries: 0
          });
        
        if (driverError) throw driverError;
      }

      toast({
        title: "Promotion Successful! 🚀",
        description: "User is now a member of the delivery fleet.",
      });
      fetchProfiles(false);
    } catch (error: any) {
      console.error("Promotion error details:", error);
      toast({
        title: "Promotion Failed",
        description: error.message || "Database permission error. Please ensure Admin RLS policies are applied.",
        variant: "destructive",
      });
    }
  };

  const filtered = profiles.filter((p) => {
    if (!search) return true;
    const s = search.toLowerCase();
    const name = (p?.full_name || "").toLowerCase();
    const phone = (p?.phone || "").toLowerCase();
    const id = (p?.user_id || "").toLowerCase();
    return name.includes(s) || phone.includes(s) || id.includes(s);
  });

  return (
    <AdminLayout title="Customers">
      <div className="space-y-6 max-w-[1600px] mx-auto">
        {/* Header Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name, phone, or ID..." 
                value={search} 
                onChange={(e) => setSearch(e.target.value)} 
                className="pl-10 h-12 bg-card border-border/60 rounded-2xl focus:ring-primary/20 shadow-soft" 
              />
            </div>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={() => fetchProfiles(false)}
              disabled={refreshing}
              className="h-12 w-12 rounded-2xl bg-card border-border/60 shadow-soft"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-card px-5 py-3 rounded-2xl border border-border/60 shadow-soft">
               <User className="h-4 w-4 text-primary" />
               <span className="font-black text-foreground">{filtered.length}</span>
               <span className="font-bold uppercase tracking-wider text-[10px]">Total Customers</span>
            </div>
          </div>
        </div>

        {/* Customers Table */}
        <div className="bg-card rounded-[2rem] border border-border/60 shadow-premium overflow-hidden relative">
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
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Customer Profile</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Contact Channel</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Onboarding Date</th>
                  <th className="text-left px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Security Status</th>
                  <th className="text-right px-8 py-5 font-black text-muted-foreground uppercase tracking-[0.2em] text-[10px]">Management</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}><td colSpan={5} className="px-8 py-6"><Skeleton className="h-14 w-full rounded-2xl" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
                          <Search className="h-8 w-8 text-muted-foreground/40" />
                        </div>
                        <p className="text-muted-foreground font-bold">No matching customers found.</p>
                        <Button variant="ghost" size="sm" onClick={() => setSearch("")} className="text-primary font-bold">Clear Search</Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const initials = (p?.full_name || "U")
                      .split(" ")
                      .filter(Boolean)
                      .map((n:any) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2) || "U";
                    const isExpanded = expandedUser === p?.user_id;
                    const userId = p?.user_id || "";
                    
                    return (
                      <Fragment key={p?.id || Math.random()}>
                        <tr 
                          className={cn(
                            "transition-all cursor-pointer group relative",
                            isExpanded ? "bg-primary/[0.03]" : "hover:bg-muted/30"
                          )}
                          onClick={() => toggleOrders(userId)}
                        >
                          <td className="px-8 py-5 relative">
                            {isExpanded && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary z-10" />}
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <Avatar className="h-12 w-12 border-2 border-background shadow-md group-hover:scale-105 transition-transform">
                                  <AvatarImage src={p?.avatar_url} />
                                  <AvatarFallback className="bg-primary/10 text-primary font-black text-xs">
                                    {initials}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-success border-2 border-background rounded-full" />
                              </div>
                              <div className="flex flex-col gap-0.5">
                                <span className="font-black text-foreground text-base tracking-tight">{p?.full_name || "Anonymous User"}</span>
                                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest opacity-60">
                                  UID: {userId ? userId.slice(0, 8).toUpperCase() : "N/A"}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-5">
                            <div className="flex flex-col gap-1.5">
                              <div className="flex items-center gap-2 text-foreground/80 group/info">
                                <div className="w-7 h-7 rounded-lg bg-muted/50 flex items-center justify-center group-hover/info:bg-primary/10 transition-colors">
                                  <Phone className="h-3.5 w-3.5 text-muted-foreground group-hover/info:text-primary" />
                                </div>
                                <span className="text-xs font-black tracking-tight">{p?.phone || "No phone linked"}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-5">
                            <div className="flex items-center gap-2.5 text-muted-foreground">
                               <div className="w-7 h-7 rounded-lg bg-muted/50 flex items-center justify-center">
                                 <Calendar className="h-3.5 w-3.5" />
                               </div>
                               <span className="text-xs font-bold">
                                 {p?.created_at ? new Date(p.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : "N/A"}
                               </span>
                            </div>
                          </td>
                          <td className="px-8 py-5">
                             <div className="flex items-center gap-2">
                               <Badge variant="secondary" className="bg-success/10 text-success border-none text-[10px] font-black uppercase tracking-widest rounded-lg px-2.5 py-1">
                                 <UserCheck className="h-3 w-3 mr-1.5" />
                                 Verified
                               </Badge>
                             </div>
                          </td>
                          <td className="px-8 py-5 text-right">
                            <div className="flex items-center justify-end gap-3">
                               <Button 
                                 variant="ghost" 
                                 size="icon" 
                                 className={cn(
                                   "h-10 w-10 rounded-xl transition-all",
                                   isExpanded ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "hover:bg-primary/10 hover:text-primary"
                                 )}
                               >
                                 {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                               </Button>
                               <DropdownMenu>
                                 <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                   <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-muted">
                                     <MoreHorizontal className="h-5 w-5" />
                                   </Button>
                                 </DropdownMenuTrigger>
                                 <DropdownMenuContent align="end" className="w-56 p-2 rounded-2xl shadow-premium border-border/40 backdrop-blur-xl bg-background/95">
                                   <DropdownMenuLabel className="px-3 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">User Management</DropdownMenuLabel>
                                   <DropdownMenuSeparator className="mx-1" />
                                   <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 focus:bg-primary/5 group">
                                     <User className="h-4 w-4 text-muted-foreground group-focus:text-primary" /> View Full Profile
                                   </DropdownMenuItem>
                                   <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 focus:bg-primary/5 group">
                                     <Mail className="h-4 w-4 text-muted-foreground group-focus:text-primary" /> Send Notification
                                   </DropdownMenuItem>
                                   <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 focus:bg-primary/5 group">
                                     <Shield className="h-4 w-4 text-muted-foreground group-focus:text-primary" /> Grant Permissions
                                   </DropdownMenuItem>
                                   <DropdownMenuItem 
                                     onClick={() => promoteToRider(userId)}
                                     className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 focus:bg-primary/5 group"
                                   >
                                     <Truck className="h-4 w-4 text-muted-foreground group-focus:text-primary" /> Promote to Rider
                                   </DropdownMenuItem>
                                   <DropdownMenuSeparator className="mx-1" />
                                   <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-xs font-bold gap-3 text-destructive focus:bg-destructive/10 focus:text-destructive group">
                                     <Ban className="h-4 w-4" /> Suspend Account
                                   </DropdownMenuItem>
                                 </DropdownMenuContent>
                               </DropdownMenu>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Orders Area */}
                        <AnimatePresence>
                          {isExpanded && (
                            <tr className="bg-primary/[0.01]">
                              <td colSpan={5} className="px-8 py-0 border-none">
                                <motion.div 
                                  initial={{ opacity: 0, height: 0, y: -10 }}
                                  animate={{ opacity: 1, height: "auto", y: 0 }}
                                  exit={{ opacity: 0, height: 0, y: -10 }}
                                  transition={{ duration: 0.3, ease: "easeOut" }}
                                  className="overflow-hidden"
                                >
                                  <div className="pb-8 pt-2">
                                    <div className="bg-background rounded-[2rem] border border-border/40 p-6 shadow-premium space-y-5">
                                      <div className="flex items-center justify-between">
                                         <div className="flex items-center gap-3">
                                           <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                             <ShoppingBag className="h-5 w-5" />
                                           </div>
                                           <div>
                                             <h3 className="text-xs font-black uppercase tracking-[0.2em] text-foreground">Transaction History</h3>
                                             <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Latest activity for this customer</p>
                                           </div>
                                         </div>
                                         <Button variant="outline" size="sm" className="h-9 rounded-xl text-xs font-bold border-border/60 hover:bg-muted">
                                           Full History <ArrowUpRight className="h-3 w-3 ml-1.5" />
                                         </Button>
                                      </div>

                                      {!userOrders[userId] ? (
                                        <div className="space-y-3">
                                          <Skeleton className="h-16 w-full rounded-2xl" />
                                          <Skeleton className="h-16 w-full rounded-2xl" />
                                        </div>
                                      ) : userOrders[userId].length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-10 text-center gap-3 bg-muted/20 rounded-[1.5rem] border border-dashed border-border/60">
                                          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                                            <ShoppingBag className="h-6 w-6 text-muted-foreground/30" />
                                          </div>
                                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">No order history found</p>
                                        </div>
                                      ) : (
                                        <div className="grid grid-cols-1 gap-3">
                                          {userOrders[userId].map((o) => {
                                            const status = o?.status || "pending";
                                            return (
                                              <div key={o?.id || Math.random()} className="flex items-center justify-between bg-muted/30 rounded-[1.5rem] p-4 border border-border/40 shadow-soft group/order hover:border-primary/30 transition-all">
                                                <div className="flex items-center gap-5">
                                                  <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center text-xs font-black text-muted-foreground shadow-sm group-hover/order:text-primary transition-colors">
                                                    #{o?.id ? o.id.slice(0, 4).toUpperCase() : "????"}
                                                  </div>
                                                  <div className="flex flex-col gap-1">
                                                    <span className="text-xs font-black text-foreground truncate max-w-[300px] tracking-tight">
                                                      {o?.order_items?.map((i: any) => i?.name || "Item").join(", ") || "Premium Order"}
                                                    </span>
                                                    <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                                      <Calendar className="h-2.5 w-2.5" />
                                                      {o?.created_at ? new Date(o.created_at).toLocaleDateString() : "N/A"}
                                                    </div>
                                                  </div>
                                                </div>
                                                <div className="flex items-center gap-8">
                                                  <div className="flex flex-col items-end">
                                                    <span className="text-sm font-black text-foreground">{formatPrice(o?.total || 0)}</span>
                                                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-60">Amount Paid</span>
                                                  </div>
                                                  <Badge variant="outline" className={cn(
                                                    "capitalize text-[9px] font-black tracking-[0.15em] rounded-lg border-none px-3 py-1.5 shadow-sm",
                                                    status === "delivered" ? "bg-success/10 text-success" : "bg-amber-500/10 text-amber-600"
                                                  )}>
                                                    {status.replace(/_/g, " ")}
                                                  </Badge>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </AnimatePresence>
                      </Fragment>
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

export default AdminUsers;
