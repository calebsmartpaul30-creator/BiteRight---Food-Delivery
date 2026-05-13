import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/AdminLayout";
import { 
  Store, MapPin, Phone, Clock, Save, 
  Image as ImageIcon, Globe, Info, 
  CheckCircle2, AlertCircle, Trash2, Plus,
  ArrowRight, Sparkles, RefreshCw, LayoutGrid
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const AdminRestaurant = () => {
  const { toast } = useToast();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", description: "", address: "", phone: "", 
    opening_hours: "", image_url: "", is_active: true
  });

  const fetchRestaurants = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      else setRefreshing(true);

      const { data, error } = await supabase
        .from("restaurants")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      const list = data || [];
      setRestaurants(list);
      
      if (list.length > 0 && (!selectedId || !list.find(r => r.id === selectedId))) {
        const initial = list[0];
        setSelectedId(initial.id);
        setForm({
          name: initial.name || "",
          description: initial.description || "",
          address: initial.address || "",
          phone: initial.phone || "",
          opening_hours: initial.opening_hours || "",
          image_url: initial.image_url || "",
          is_active: initial.is_active ?? true
        });
      }
    } catch (error: any) {
      toast({ title: "Fetch Failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRestaurants(true);
    const channel = supabase
      .channel("admin-restaurants")
      .on("postgres_changes", { event: "*", schema: "public", table: "restaurants" }, () => fetchRestaurants(false))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleSelect = (r: any) => {
    setSelectedId(r.id);
    setForm({
      name: r.name || "",
      description: r.description || "",
      address: r.address || "",
      phone: r.phone || "",
      opening_hours: r.opening_hours || "",
      image_url: r.image_url || "",
      is_active: r.is_active ?? true
    });
  };

  const handleUpdate = async () => {
    if (!selectedId) return;
    try {
      const { error } = await supabase.from("restaurants").update(form).eq("id", selectedId);
      if (error) throw error;
      toast({ title: "Configuration Updated", description: "The outlet settings have been synchronized." });
      fetchRestaurants(false);
    } catch (error: any) {
      toast({ title: "Update Failed", description: error.message, variant: "destructive" });
    }
  };

  return (
    <AdminLayout title="Outlet Configuration">
      <div className="max-w-[1600px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Restaurant List */}
          <div className="lg:col-span-4 space-y-6">
            <div className="flex items-center justify-between px-2">
               <div className="flex items-center gap-2">
                 <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <LayoutGrid className="h-4 w-4" />
                 </div>
                 <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Registered Outlets</h2>
               </div>
               <div className="flex items-center gap-2">
                 <Button 
                   variant="ghost" 
                   size="icon" 
                   onClick={() => fetchRestaurants(false)}
                   className="h-9 w-9 rounded-xl hover:bg-muted"
                 >
                   <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
                 </Button>
                 <Button variant="outline" size="icon" className="h-9 w-9 rounded-xl border-border/60 hover:bg-primary hover:text-primary-foreground transition-all">
                   <Plus className="h-4 w-4" />
                 </Button>
               </div>
            </div>
            
            <div className="space-y-3">
              {loading ? (
                [1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-[2rem]" />)
              ) : restaurants.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-6 text-center bg-card rounded-[2rem] border border-dashed border-border/60 shadow-soft">
                  <Store className="h-10 w-10 text-muted-foreground/20 mb-4" />
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">No active outlets found</p>
                </div>
              ) : (
                restaurants.map((r, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={r.id || Math.random()}
                    onClick={() => handleSelect(r)}
                    className={cn(
                      "p-5 rounded-[2rem] border cursor-pointer transition-all relative overflow-hidden group",
                      selectedId === r.id 
                        ? "bg-primary/5 border-primary/40 shadow-premium" 
                        : "bg-card border-border/60 hover:border-primary/20 hover:shadow-soft"
                    )}
                  >
                    {selectedId === r.id && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary" />}
                    <div className="flex items-center gap-4 relative z-10">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-sm",
                        selectedId === r.id 
                          ? "bg-primary text-primary-foreground rotate-6" 
                          : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary group-hover:-rotate-3"
                      )}>
                        <Store className="h-6 w-6" />
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className={cn("font-black text-base tracking-tight truncate mb-0.5", selectedId === r.id ? "text-primary" : "text-foreground")}>
                          {r.name || "Untitled Outlet"}
                        </span>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span className="text-[10px] font-bold uppercase tracking-wider truncate">{r.address || "Location pending"}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                         <div className={cn(
                           "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest border",
                           r.is_active ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"
                         )}>
                            {r.is_active ? "Online" : "Offline"}
                         </div>
                         <ArrowRight className={cn("h-4 w-4 transition-all", selectedId === r.id ? "text-primary translate-x-0" : "text-muted-foreground/20 -translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0")} />
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Right: Settings Form */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {selectedId ? (
                <motion.div
                  key={selectedId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  {/* Branding Card */}
                  <div className="rounded-[3rem] border border-border/60 shadow-premium overflow-hidden bg-card">
                    <div className="h-48 bg-gradient-to-br from-primary/30 via-primary/10 to-transparent relative">
                      {/* Decorative elements */}
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,hsl(var(--primary)/0.2),transparent_70%)]" />
                      <div className="absolute top-6 right-8">
                         <Badge className="bg-background/80 backdrop-blur-xl text-foreground border-border/40 font-black px-4 py-1.5 rounded-full shadow-sm">
                           <Sparkles className="w-3 h-3 mr-2 text-primary fill-primary" />
                           Premium Partner
                         </Badge>
                      </div>
                      
                      <div className="absolute -bottom-12 left-10">
                         <div className="w-32 h-32 rounded-[2.5rem] bg-card border-8 border-background shadow-premium flex items-center justify-center overflow-hidden group/img">
                            {form.image_url ? (
                              <img src={form.image_url} alt="Logo" className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-700" />
                            ) : (
                              <div className="w-full h-full bg-muted flex items-center justify-center">
                                <Store className="h-12 w-12 text-primary/20" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                               <ImageIcon className="h-6 w-6 text-white" />
                            </div>
                         </div>
                      </div>
                    </div>

                    <div className="pt-16 pb-10 px-10">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                         <div>
                           <h1 className="text-3xl font-black tracking-tighter text-foreground mb-2">{form.name || "Outlet Profile"}</h1>
                           <div className="flex items-center gap-2">
                             <div className="flex -space-x-1">
                               {[1,2,3].map(i => <div key={i} className="w-5 h-5 rounded-full border-2 border-background bg-primary/10 flex items-center justify-center text-[8px] font-black text-primary">★</div>)}
                             </div>
                             <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Top Rated Kitchen</span>
                           </div>
                         </div>
                         <div className="flex items-center gap-4 bg-muted/30 p-2 rounded-2xl border border-border/40">
                            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] pl-4">Operating Status</span>
                            <button 
                              onClick={() => setForm({...form, is_active: !form.is_active})}
                              className={cn(
                                "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] shadow-lg transition-all active:scale-95",
                                form.is_active 
                                  ? "bg-success text-success-foreground shadow-success/20" 
                                  : "bg-destructive text-destructive-foreground shadow-destructive/20"
                              )}
                            >
                              {form.is_active ? "Open for Business" : "Closed for Now"}
                            </button>
                         </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="space-y-6">
                            <div className="space-y-2">
                               <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                                  <Store className="h-3 w-3 text-primary" /> Brand Name
                               </label>
                               <Input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="h-14 rounded-2xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/40 focus:ring-primary/10 transition-all text-base font-bold shadow-soft" />
                            </div>
                            <div className="space-y-2">
                               <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                                  <Phone className="h-3 w-3 text-primary" /> Business Phone
                               </label>
                               <Input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className="h-14 rounded-2xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/40 focus:ring-primary/10 transition-all text-base font-bold shadow-soft" />
                            </div>
                         </div>

                         <div className="space-y-6">
                            <div className="space-y-2 h-full flex flex-col">
                               <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                                  <Info className="h-3 w-3 text-primary" /> Brand Bio
                               </label>
                               <Textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} className="flex-1 rounded-2xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/40 focus:ring-primary/10 transition-all text-sm font-medium shadow-soft min-h-[138px]" />
                            </div>
                         </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
                         <div className="space-y-2">
                            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                               <MapPin className="h-3 w-3 text-primary" /> Fulfillment Address
                            </label>
                            <Input value={form.address} onChange={(e) => setForm({...form, address: e.target.value})} className="h-14 rounded-2xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/40 focus:ring-primary/10 transition-all text-base font-bold shadow-soft" />
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                               <Clock className="h-3 w-3 text-primary" /> Dispatch Window
                            </label>
                            <Input value={form.opening_hours} onChange={(e) => setForm({...form, opening_hours: e.target.value})} className="h-14 rounded-2xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/40 focus:ring-primary/10 transition-all text-base font-bold shadow-soft" placeholder="e.g. 08:00 - 22:00" />
                         </div>
                      </div>

                      <div className="space-y-2 mt-8">
                         <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                            <Globe className="h-3 w-3 text-primary" /> Public Identity URL (Logo/Banner)
                         </label>
                         <Input value={form.image_url} onChange={(e) => setForm({...form, image_url: e.target.value})} className="h-14 rounded-2xl bg-muted/30 border-transparent focus:bg-background focus:border-primary/40 focus:ring-primary/10 transition-all text-sm font-mono shadow-soft" />
                      </div>

                      <div className="pt-10 flex justify-end">
                         <Button onClick={handleUpdate} className="h-16 rounded-[1.25rem] px-10 gap-3 shadow-xl shadow-primary/20 bg-primary text-primary-foreground font-black uppercase tracking-widest text-xs hover:scale-[1.02] active:scale-95 transition-all">
                            <Save className="h-5 w-5" /> Sync Global Settings
                         </Button>
                      </div>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="p-8 rounded-[2.5rem] border border-destructive/20 bg-destructive/5 relative overflow-hidden group">
                     <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-destructive/10 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
                     <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-1">
                           <div className="flex items-center gap-2 text-destructive">
                              <AlertCircle className="h-5 w-5" />
                              <h3 className="font-black uppercase tracking-widest text-xs">Critical Zone</h3>
                           </div>
                           <p className="text-sm font-medium text-muted-foreground max-w-lg">Removing this outlet will permanently purge all menu items, orders, and historical data. This action cannot be undone.</p>
                        </div>
                        <Button variant="destructive" className="rounded-2xl gap-2 h-12 px-6 font-black uppercase tracking-widest text-[10px] shadow-lg shadow-destructive/10 transition-all active:scale-95">
                           <Trash2 className="h-4 w-4" /> Decommission Outlet
                        </Button>
                     </div>
                  </div>
                </motion.div>
              ) : (
                <div className="h-[600px] flex flex-col items-center justify-center text-muted-foreground bg-card rounded-[3rem] border border-dashed border-border/60 shadow-soft">
                   <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
                      <Store className="h-10 w-10 opacity-10" />
                   </div>
                   <p className="text-xs font-black uppercase tracking-[0.2em]">Select an outlet to manage configuration</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminRestaurant;
