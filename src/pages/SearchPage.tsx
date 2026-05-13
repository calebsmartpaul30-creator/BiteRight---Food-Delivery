import { useState, useEffect } from "react";
import { ArrowLeft, Search as SearchIcon, SlidersHorizontal, UtensilsCrossed, Plus, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SearchBar from "@/components/SearchBar";
import CategoryFilter from "@/components/CategoryFilter";
import MenuItemCard from "@/components/MenuItemCard";
import { categories } from "@/types/database";
import type { MenuItem } from "@/types/database";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/currency";
import { getImageSrc, handleImageError } from "@/lib/image";

const SearchPage = () => {
  const navigate = useNavigate();
  const { addItem, items: cartItems } = useCart();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("is_available", true);
      if (!error && data) setMenuItems(data as MenuItem[]);
      setLoading(false);
    };
    fetchItems();
  }, []);

  const filtered = menuItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const isInCart = (id: string) => cartItems.some(item => item.id === id);

  return (
    <div className="min-h-screen pb-32 bg-background relative">
      <div className="max-w-4xl mx-auto">
        <div className="px-5 pt-4">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate(-1)} 
                className="w-10 h-10 md:w-12 md:h-12 bg-card rounded-full flex items-center justify-center border border-border shadow-sm"
              >
                <ArrowLeft className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
              </motion.button>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">Search</h1>
                <p className="text-[10px] md:text-xs text-muted-foreground font-black uppercase tracking-widest mt-0.5">Find your next meal</p>
              </div>
            </div>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-10 h-10 md:w-12 md:h-12 bg-card rounded-full flex items-center justify-center border border-border shadow-sm text-muted-foreground"
            >
              <SlidersHorizontal className="h-5 w-5" />
            </motion.button>
          </div>
          
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary to-orange-400 rounded-3xl blur opacity-10 group-focus-within:opacity-25 transition-all" />
            <SearchBar value={search} onChange={setSearch} />
          </div>

          <div className="mt-8">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] mb-4 ml-1">Categories</h3>
            <CategoryFilter categories={categories} selected={selectedCategory} onSelect={setSelectedCategory} />
          </div>
        </div>

        <div className="px-5 mt-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-black text-foreground tracking-tight">
              {filtered.length} {filtered.length === 1 ? "Result" : "Results"} Found
            </h3>
            {search && (
              <button 
                onClick={() => setSearch("")}
                className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
              >
                Clear Search
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {loading ? (
                [1, 2, 3, 4].map((i) => (
                  <motion.div
                    key={`skeleton-${i}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="h-32 bg-card rounded-[2rem] border border-border/60 animate-pulse"
                  />
                ))
              ) : filtered.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="col-span-full text-center py-20 bg-muted/20 rounded-[3rem] border border-dashed border-border"
                >
                  <div className="w-20 h-20 bg-card rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-soft">
                    <UtensilsCrossed className="h-10 w-10 text-muted-foreground/30" />
                  </div>
                  <h3 className="text-xl font-black text-foreground tracking-tight">No flavors found</h3>
                  <p className="text-muted-foreground font-medium mt-2 max-w-xs mx-auto">We couldn't find any items matching "{search}". Try a different search term.</p>
                </motion.div>
              ) : (
                filtered.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group relative bg-card border border-border/60 rounded-[2.5rem] p-4 flex gap-4 hover:border-primary/40 hover:shadow-premium transition-all duration-500 overflow-hidden"
                  >
                    <div className="w-24 h-24 shrink-0 rounded-2xl overflow-hidden bg-muted">
                      <img 
                        src={getImageSrc(item.image_url)} 
                        alt={item.name} 
                        className="w-full h-full object-cover transition-transform group-hover:scale-110" 
                        onError={handleImageError}
                      />
                    </div>
                    <div className="flex-1 min-w-0 py-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-black text-foreground text-sm truncate">{item.name}</h4>
                        <p className="text-[10px] text-muted-foreground font-medium line-clamp-2 mt-0.5">{item.description}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-primary font-black text-lg tracking-tighter">{formatPrice(item.price)}</span>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => addItem(item)}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                            isInCart(item.id) 
                              ? "bg-success text-white shadow-success/20" 
                              : "bg-primary text-white shadow-glow"
                          }`}
                        >
                          {isInCart(item.id) ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchPage;
