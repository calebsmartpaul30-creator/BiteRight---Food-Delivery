import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Star, Clock, MapPin, Heart, Share2, ShoppingBag } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import MenuItemCard from "@/components/MenuItemCard";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/currency";
import { useGeolocation, getDistanceKm, calculateDeliveryFee } from "@/hooks/useGeolocation";
import { supabase } from "@/integrations/supabase/client";
import type { Restaurant, MenuItem } from "@/types/database";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { getImageSrc, handleImageError } from "@/lib/image";

const RestaurantDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { totalItems, totalPrice } = useCart();
  const { latitude, longitude } = useGeolocation();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const [{ data: r }, { data: items }] = await Promise.all([
        supabase.from("restaurants").select("*").eq("id", id!).single(),
        supabase.from("menu_items").select("*").eq("restaurant_id", id!).eq("is_available", true),
      ]);
      if (r) setRestaurant(r as Restaurant);
      if (items) setMenuItems(items as MenuItem[]);
      setLoading(false);
    };
    if (id) fetch();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen pb-28">
        <Skeleton className="h-64 w-full" />
        <div className="px-5 mt-4 space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Restaurant not found</p>
      </div>
    );
  }

  const dynamicFee =
    latitude && longitude && restaurant.lat && restaurant.lng
      ? formatPrice(calculateDeliveryFee(getDistanceKm(latitude, longitude, Number(restaurant.lat), Number(restaurant.lng))))
      : formatPrice(500);

  return (
    <div className="min-h-screen pb-28 relative bg-background">
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}
        className="relative h-72 md:h-96 bg-muted overflow-hidden"
      >
        <motion.img
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          src={getImageSrc(restaurant.image_url)}
          alt={restaurant.name}
          onError={handleImageError}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        
        {/* Navigation Buttons */}
        <div className="absolute top-0 left-0 right-0 p-8 md:p-12 flex items-center justify-between z-20">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(-1)}
            className="w-10 h-10 md:w-12 md:h-12 glass-strong rounded-full flex items-center justify-center shadow-lg"
          >
            <ArrowLeft className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
          </motion.button>
          
          <div className="flex items-center gap-3">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }} 
              className="w-10 h-10 md:w-12 md:h-12 glass-strong rounded-full flex items-center justify-center shadow-lg"
            >
              <Share2 className="h-4 w-4 md:h-5 md:w-5 text-foreground" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setLiked((v) => !v)}
              className="w-10 h-10 md:w-12 md:h-12 glass-strong rounded-full flex items-center justify-center shadow-lg"
            >
              <Heart className={`h-4 w-4 md:h-5 md:w-5 transition-colors ${liked ? "fill-destructive text-destructive" : "text-foreground"}`} />
            </motion.button>
          </div>
        </div>
      </motion.div>

      <div className="max-w-4xl mx-auto px-5 -mt-16 md:-mt-24 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-card rounded-[2.5rem] p-6 md:p-10 shadow-premium border border-border/60 backdrop-blur-md"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-8">
            <div className="min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest">
                  {restaurant.cuisine}
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-success/10 text-success text-[10px] font-black uppercase tracking-widest">
                  <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                  Open Now
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">{restaurant.name}</h1>
              <p className="text-sm md:text-base text-muted-foreground mt-2 leading-relaxed">
                Experience the finest {restaurant.cuisine.toLowerCase()} delicacies crafted with passion and delivered to your doorstep.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 md:gap-6 mt-8 pt-8 border-t border-border/60">
            <div className="text-center group">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-amber-400/10 flex items-center justify-center mx-auto mb-2 transition-transform group-hover:scale-110">
                <Star className="h-5 w-5 md:h-6 md:w-6 fill-amber-400 text-amber-400" />
              </div>
              <p className="text-lg font-black text-foreground">{restaurant.rating}</p>
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest">Rating</p>
            </div>
            <div className="text-center group">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-2 transition-transform group-hover:scale-110">
                <Clock className="h-5 w-5 md:h-6 md:w-6 text-primary" />
              </div>
              <p className="text-lg font-black text-foreground">{restaurant.delivery_time}</p>
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest">Delivery</p>
            </div>
            <div className="text-center group">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-2 transition-transform group-hover:scale-110">
                <MapPin className="h-5 w-5 md:h-6 md:w-6 text-emerald-500" />
              </div>
              <p className="text-lg font-black text-foreground">{dynamicFee}</p>
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-widest">Fee</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="max-w-4xl mx-auto px-5 mt-12">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-black text-foreground tracking-tight">Signature Menu</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded-full px-4 text-xs font-bold">All</Button>
            <Button variant="ghost" size="sm" className="rounded-full px-4 text-xs font-bold text-muted-foreground">Popular</Button>
          </div>
        </div>

        {menuItems.length === 0 ? (
          <div className="text-center py-20 bg-muted/20 rounded-[2.5rem] border border-dashed border-border">
            <ShoppingBag className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">No menu items available at the moment</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {menuItems.map((item, i) => <MenuItemCard key={item.id} item={item} index={i} />)}
          </div>
        )}
      </div>

      <AnimatePresence>
        {totalItems > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="fixed bottom-10 left-5 right-5 z-40 max-w-lg mx-auto"
          >
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/cart")}
              className="w-full bg-gradient-primary text-white p-5 rounded-[2rem] font-black flex items-center justify-between shadow-[0_20px_50px_-10px_rgba(200,65,44,0.4)]"
            >
              <div className="flex items-center gap-4">
                <div className="bg-white/20 backdrop-blur-md rounded-2xl w-10 h-10 flex items-center justify-center text-sm font-black">
                  {totalItems}
                </div>
                <div className="text-left">
                  <p className="text-[10px] uppercase tracking-[0.2em] opacity-70 leading-none mb-1">View Your Cart</p>
                  <p className="text-lg leading-none">Checkout Now</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-black">{formatPrice(totalPrice)}</p>
              </div>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RestaurantDetail;
