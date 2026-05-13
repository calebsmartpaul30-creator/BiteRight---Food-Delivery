import { useState, useEffect } from "react";
import { Plus, Trash2, Search, Filter, Tag, Calendar, Users, ShoppingBag, Percent, ArrowRight, MoreVertical, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";
import AdminLayout from "@/components/AdminLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const AdminPromos = () => {
  const { toast } = useToast();
  const [promos, setPromos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ 
    code: "", discount_percent: "", discount_amount: "", min_order: "", max_uses: "100" 
  });

  const fetchPromos = async () => {
    const { data } = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false });
    setPromos(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchPromos(); }, []);

  const handleAdd = async () => {
    if (!form.code.trim()) {
      toast({ title: "Code required", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("promo_codes").insert({
      code: form.code.toUpperCase().trim(),
      discount_percent: parseInt(form.discount_percent) || 0,
      discount_amount: parseInt(form.discount_amount) || 0,
      min_order: parseInt(form.min_order) || 0,
      max_uses: parseInt(form.max_uses) || 100,
    });
    if (error) { 
      toast({ title: "Failed to create", description: error.message, variant: "destructive" }); 
      return; 
    }
    toast({ title: "Promo code created", description: `${form.code.toUpperCase()} is now live.` });
    setShowAdd(false);
    setForm({ code: "", discount_percent: "", discount_amount: "", min_order: "", max_uses: "100" });
    fetchPromos();
  };

  const togglePromo = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase.from("promo_codes").update({ is_active: !currentStatus }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `Promo ${!currentStatus ? 'activated' : 'deactivated'}` });
      fetchPromos();
    }
  };

  const filtered = promos.filter(p => p.code.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout title="Promo Codes">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
           <div className="relative w-full md:w-80">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
             <Input 
               placeholder="Search promo codes..." 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="pl-10 h-11 bg-card border-border/60 rounded-xl focus:ring-primary/20"
             />
           </div>
           <Button onClick={() => setShowAdd(true)} className="h-11 rounded-xl px-5 gap-2 shadow-lg shadow-primary/20 w-full md:w-auto">
             <Plus className="h-4 w-4" /> Create New Promo
           </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
           {[
             { label: "Active Promos", value: promos.filter(p => p.is_active).length, icon: Tag, color: "text-primary", bg: "bg-primary/10" },
             { label: "Total Redeemed", value: promos.reduce((s, p) => s + (p.used_count || 0), 0), icon: ShoppingBag, color: "text-blue-500", bg: "bg-blue-500/10" },
             { label: "Total Savings", value: "₦125k", icon: Percent, color: "text-emerald-500", bg: "bg-emerald-500/10" },
             { label: "Expired", value: "3", icon: X, color: "text-destructive", bg: "bg-destructive/10" },
           ].map((c) => (
             <div key={c.label} className="bg-card p-4 rounded-2xl border border-border/60 shadow-soft">
               <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-3", c.bg)}>
                  <c.icon className={cn("h-4 w-4", c.color)} />
               </div>
               <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{c.label}</p>
               <p className="text-xl font-bold text-foreground mt-0.5">{c.value}</p>
             </div>
           ))}
        </div>

        {/* Create Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent className="sm:max-w-md rounded-3xl border-border/60">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">New Campaign</DialogTitle>
              <DialogDescription>Create a discount code for your customers.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
               <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Promo Code</label>
                  <Input placeholder="e.g. WELCOME100" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent font-mono font-bold uppercase" />
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Discount %</label>
                    <Input placeholder="0" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" type="number" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Flat Discount (₦)</label>
                    <Input placeholder="0" value={form.discount_amount} onChange={(e) => setForm({ ...form, discount_amount: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" type="number" />
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Min. Order (₦)</label>
                    <Input placeholder="1000" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" type="number" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Max Usage</label>
                    <Input placeholder="100" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" type="number" />
                  </div>
               </div>
               <Button onClick={handleAdd} className="w-full h-12 rounded-xl shadow-lg shadow-primary/20 mt-2">
                 Launch Campaign
                 <ArrowRight className="h-4 w-4 ml-2" />
               </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Promo Table */}
        <div className="bg-card rounded-2xl border border-border/60 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/30 border-b border-border/60">
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Promo Code</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Discount</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Requirement</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Usage</th>
                  <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Status</th>
                  <th className="text-right px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-6 py-4"><Skeleton className="h-12 w-full rounded-xl" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No promo codes found.</td></tr>
                ) : (
                  filtered.map((p) => (
                    <motion.tr layout key={p.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                           <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                              <Tag className="h-4 w-4" />
                           </div>
                           <span className="font-mono font-bold text-foreground text-sm tracking-wider">{p.code}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-foreground">
                          {p.discount_percent ? `${p.discount_percent}% OFF` : formatPrice(p.discount_amount || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                           <ShoppingBag className="h-3 w-3" />
                           <span>Min {formatPrice(p.min_order || 0)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1 w-24">
                           <div className="flex justify-between text-[10px] font-bold">
                              <span className="text-muted-foreground">{p.used_count || 0} used</span>
                              <span className="text-foreground">{p.max_uses} max</span>
                           </div>
                           <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full transition-all" 
                                style={{ width: `${Math.min(((p.used_count || 0) / p.max_uses) * 100, 100)}%` }}
                              />
                           </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button 
                          onClick={() => togglePromo(p.id, p.is_active)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all active:scale-95",
                            p.is_active ? "bg-success/10 text-success border-success/20" : "bg-muted text-muted-foreground border-transparent"
                          )}
                        >
                          <span className={cn("w-1.5 h-1.5 rounded-full", p.is_active ? "bg-success" : "bg-muted-foreground/40")} />
                          {p.is_active ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                               <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
                                  <MoreVertical className="h-4 w-4" />
                               </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl border-border/60">
                               <DropdownMenuItem className="text-xs font-medium py-2">Edit Campaign</DropdownMenuItem>
                               <DropdownMenuItem className="text-xs font-medium py-2">View Analytics</DropdownMenuItem>
                               <DropdownMenuItem className="text-xs font-medium py-2 text-destructive focus:bg-destructive/10 focus:text-destructive">Archive Promo</DropdownMenuItem>
                            </DropdownMenuContent>
                         </DropdownMenu>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminPromos;
