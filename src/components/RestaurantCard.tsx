import { Star, Clock, Bike } from "lucide-react";
import { Restaurant } from "@/types/database";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useGeolocation, getDistanceKm, calculateDeliveryFee } from "@/hooks/useGeolocation";
import { formatPrice } from "@/lib/currency";
import { getImageSrc, handleImageError } from "@/lib/image";

interface RestaurantCardProps {
  restaurant: Restaurant;
  index?: number;
}

const RestaurantCard = ({ restaurant, index = 0 }: RestaurantCardProps) => {
  const navigate = useNavigate();
  const { latitude, longitude } = useGeolocation();

  const dynamicFee =
    latitude && longitude && restaurant.lat && restaurant.lng
      ? formatPrice(calculateDeliveryFee(getDistanceKm(latitude, longitude, Number(restaurant.lat), Number(restaurant.lng))))
      : formatPrice(500);

  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -8 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => navigate(`/restaurant/${restaurant.id}`)}
      className="w-full text-left rounded-[2.5rem] overflow-hidden bg-card border border-border/60 shadow-soft hover:shadow-premium transition-all duration-500 group"
    >
      <div className="relative h-48 md:h-56 overflow-hidden bg-muted">
        <img
          src={getImageSrc(restaurant.image_url)}
          alt={restaurant.name}
          loading="lazy"
          onError={handleImageError}
          className="w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
        
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {restaurant.featured && (
            <span className="bg-primary text-white text-[10px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full shadow-glow">
              Elite
            </span>
          )}
          <div className="bg-black/60 backdrop-blur-xl rounded-full px-3 py-1.5 text-[10px] font-black flex items-center gap-1.5 text-white shadow-lg border border-white/10">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{restaurant.rating}</span>
          </div>
        </div>

        <div className="absolute top-4 right-4">
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-4 py-2 text-[10px] font-black flex items-center gap-2 text-white shadow-xl">
            <Bike className="h-4 w-4" />
            <span>{dynamicFee}</span>
          </div>
        </div>

        <div className="absolute bottom-4 left-6 right-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-1 rounded-full bg-primary/20 backdrop-blur-md text-primary text-[9px] font-black uppercase tracking-widest border border-primary/30">
              {restaurant.cuisine}
            </span>
          </div>
          <h3 className="font-black text-white text-xl md:text-2xl truncate tracking-tight group-hover:text-primary transition-colors">{restaurant.name}</h3>
        </div>
      </div>
      
      <div className="p-6 md:p-8 bg-card">
        <div className="flex items-center justify-between text-[11px] md:text-xs font-black uppercase tracking-widest text-muted-foreground/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <Clock className="h-4 w-4" />
            </div>
            <span>{restaurant.delivery_time}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-success">Available</span>
          </div>
        </div>
      </div>
    </motion.button>
  );
};

export default RestaurantCard;
