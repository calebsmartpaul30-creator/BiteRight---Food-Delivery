import { useState, useEffect, useMemo } from "react";
import { 
  Plus, Trash2, Edit2, Search, Filter, MoreVertical, 
  ChevronDown, Image as ImageIcon, Check, X, AlertCircle,
  Eye, LayoutGrid, List
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";
import AdminLayout from "@/components/AdminLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const AdminMenuItems = () => {
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", description: "", price: "", category: "nigerian", restaurant_id: "", image_url: "",
  });

  const fetchData = async () => {
    const [itemsRes, restRes] = await Promise.all([
      supabase.from("menu_items").select("*, restaurants(name)").order("created_at", { ascending: false }),
      supabase.from("restaurants").select("id, name").eq("is_active", true),
    ]);
    setItems(itemsRes.data || []);
    setRestaurants(restRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const channel = supabase.channel("admin-menu").on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                           item.description?.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const handleSave = async () => {
    if (!form.name.trim() || !form.restaurant_id) { 
      toast({ title: "Required Fields Missing", description: "Please provide a name and select a restaurant.", variant: "destructive" }); 
      return; 
    }
    const payload = { ...form, price: parseInt(form.price) || 2500 };
    if (editId) {
      const { error } = await supabase.from("menu_items").update(payload).eq("id", editId);
      if (error) { toast({ title: "Failed to Update", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Item Updated Successfully" });
    } else {
      const { error } = await supabase.from("menu_items").insert(payload);
      if (error) { toast({ title: "Failed to Add", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Item Added Successfully" });
    }
    resetForm();
    fetchData();
  };

  const resetForm = () => {
    setForm({ name: "", description: "", price: "", category: "nigerian", restaurant_id: "", image_url: "" });
    setEditId(null);
    setShowAdd(false);
  };

  const handleEdit = (item: any) => {
    setForm({
      name: item.name, description: item.description || "", price: String(item.price),
      category: item.category || "nigerian", restaurant_id: item.restaurant_id, image_url: item.image_url || "",
    });
    setEditId(item.id);
    setShowAdd(true);
  };

  const toggleAvailability = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase.from("menu_items").update({ is_available: !currentStatus }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `Item ${!currentStatus ? 'Available' : 'Unavailable'}` });
      fetchData();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;
    const { error } = await supabase.from("menu_items").delete().eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Item Deleted" });
      fetchData();
    }
  };

  return (
    <AdminLayout title="Menu Items">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search menu..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 bg-card border-border/60 rounded-xl focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-11 w-full md:w-40 bg-card border-border/60 rounded-xl">
                <Filter className="h-4 w-4 mr-2 opacity-50" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all">All Categories</SelectItem>
                {["nigerian", "rice", "grills", "soups", "chinese", "drinks", "desserts"].map((c) => (
                  <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center bg-card border border-border/60 rounded-xl p-1">
              <Button 
                variant={viewMode === "table" ? "secondary" : "ghost"} 
                size="icon" 
                className="h-9 w-9 rounded-lg"
                onClick={() => setViewMode("table")}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button 
                variant={viewMode === "grid" ? "secondary" : "ghost"} 
                size="icon" 
                className="h-9 w-9 rounded-lg"
                onClick={() => setViewMode("grid")}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>

            <Button onClick={() => { resetForm(); setShowAdd(true); }} className="h-11 rounded-xl px-5 gap-2 shadow-lg shadow-primary/20">
              <Plus className="h-4 w-4" /> Add New Item
            </Button>
          </div>
        </div>

        {/* Form Dialog */}
        <Dialog open={showAdd} onOpenChange={(v) => { if (!v) resetForm(); }}>
          <DialogContent className="sm:max-w-lg rounded-3xl border-border/60 p-0 overflow-hidden">
            <div className="p-6 border-b border-border/40 bg-muted/20">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">{editId ? "Edit" : "Create"} Menu Item</DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">Provide the details for your dish below.</p>
              </DialogHeader>
            </div>
            <div className="p-6 space-y-5">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Restaurant</label>
                    <Select value={form.restaurant_id} onValueChange={(v) => setForm({ ...form, restaurant_id: v })}>
                      <SelectTrigger className="h-11 rounded-xl bg-muted/30 border-transparent">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {restaurants.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Category</label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger className="h-11 rounded-xl bg-muted/30 border-transparent">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {["nigerian", "rice", "grills", "soups", "chinese", "drinks", "desserts"].map((c) => (
                          <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Dish Name</label>
                  <Input placeholder="e.g. Jollof Rice with Grilled Chicken" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Description</label>
                  <Textarea placeholder="What makes this dish special?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-xl bg-muted/30 border-transparent min-h-[100px]" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Price (₦)</label>
                    <Input placeholder="3500" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" type="number" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Image URL</label>
                    <Input placeholder="https://..." value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="h-11 rounded-xl bg-muted/30 border-transparent" />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button variant="outline" onClick={resetForm} className="flex-1 h-12 rounded-xl">Cancel</Button>
                <Button onClick={handleSave} className="flex-1 h-12 rounded-xl shadow-lg shadow-primary/20">
                  {editId ? "Update Item" : "Create Item"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Items Display */}
        {viewMode === "table" ? (
          <div className="bg-card rounded-2xl border border-border/60 shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/30 border-b border-border/60">
                    <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Dish</th>
                    <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Restaurant</th>
                    <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Category</th>
                    <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Price</th>
                    <th className="text-left px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Status</th>
                    <th className="text-right px-6 py-4 font-bold text-muted-foreground uppercase tracking-wider text-[11px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}><td colSpan={6} className="px-6 py-4"><Skeleton className="h-12 w-full rounded-xl" /></td></tr>
                    ))
                  ) : filteredItems.length === 0 ? (
                    <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No menu items found.</td></tr>
                  ) : (
                    filteredItems.map((item) => (
                      <motion.tr layout key={item.id} className="hover:bg-muted/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-muted overflow-hidden shrink-0 border border-border/40">
                              {item.image_url ? (
                                <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xl">🍽️</div>
                              )}
                            </div>
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="font-bold text-foreground truncate max-w-[200px]">{item.name}</span>
                              <span className="text-[10px] text-muted-foreground truncate max-w-[180px]">{item.description || "No description"}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-medium text-foreground">{(item as any).restaurants?.name || "—"}</span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="secondary" className="capitalize text-[10px] font-bold tracking-wider rounded-lg">
                            {item.category}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 font-bold text-foreground">
                          {formatPrice(item.price)}
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => toggleAvailability(item.id, item.is_available)}
                            className={cn(
                              "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all active:scale-95",
                              item.is_available ? "bg-success/10 text-success border-success/20" : "bg-destructive/10 text-destructive border-destructive/20"
                            )}
                          >
                            <span className={cn("w-1.5 h-1.5 rounded-full", item.is_available ? "bg-success" : "bg-destructive")} />
                            {item.is_available ? "Available" : "Sold Out"}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-primary/10 hover:text-primary" onClick={() => handleEdit(item)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-muted">
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-xl border-border/60">
                                <DropdownMenuItem className="text-xs font-medium py-2">Duplicate Item</DropdownMenuItem>
                                <DropdownMenuItem className="text-xs font-medium py-2">View Analytics</DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-xs font-medium py-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                                  onClick={() => handleDelete(item.id)}
                                >
                                  Delete Item
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Grid View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {filteredItems.map((item, idx) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={item.id}
                  className="group bg-card rounded-3xl border border-border/60 shadow-soft overflow-hidden hover:shadow-premium transition-all duration-300"
                >
                  <div className="aspect-[4/3] relative overflow-hidden bg-muted">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl opacity-20">🍽️</div>
                    )}
                    <div className="absolute top-3 right-3 flex gap-2">
                       <Badge className={cn(
                         "h-6 rounded-lg font-bold border-none",
                         item.is_available ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"
                       )}>
                         {item.is_available ? "Live" : "Out"}
                       </Badge>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-1">
                       <h3 className="font-bold text-foreground truncate">{item.name}</h3>
                       <span className="font-bold text-primary shrink-0">{formatPrice(item.price)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px] mb-4">
                      {item.description || "No description provided for this menu item."}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-border/40">
                       <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest rounded-lg border-border/60">
                         {item.category}
                       </Badge>
                       <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => handleEdit(item)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => handleDelete(item.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                       </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminMenuItems;
