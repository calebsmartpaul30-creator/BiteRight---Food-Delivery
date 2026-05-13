import { Plus } from "lucide-react";
import { motion } from "framer-motion";
import { MenuItem } from "@/types/database";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/currency";
import { getImageSrc, handleImageError } from "@/lib/image";

interface MenuItemCardProps {
  item: MenuItem;
  index?: number;
}

const MenuItemCard = ({ item, index = 0 }: MenuItemCardProps) => {
  const { addItem } = useCart();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4, shadow: "0 20px 40px -10px rgba(0,0,0,0.1)" }}
      className="group flex gap-4 md:gap-6 p-4 md:p-6 bg-card border border-border/60 rounded-[2rem] shadow-soft hover:shadow-premium transition-all duration-500 overflow-hidden relative"
    >
      <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
        <div>
          <h4 className="font-black text-foreground text-base md:text-lg tracking-tight group-hover:text-primary transition-colors">{item.name}</h4>
          <p className="text-xs md:text-sm text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed font-medium">{item.description}</p>
        </div>
        <div className="mt-4">
          <p className="text-xl md:text-2xl font-black text-primary tracking-tighter">{formatPrice(item.price)}</p>
        </div>
      </div>
      <div className="relative w-28 h-28 md:w-36 md:h-36 shrink-0 overflow-hidden rounded-2xl md:rounded-[1.75rem]">
        <img
          src={getImageSrc(item.image_url)}
          alt={item.name}
          loading="lazy"
          onError={handleImageError}
          className="w-full h-full object-cover bg-muted transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <motion.button
          whileTap={{ scale: 0.85 }}
          whileHover={{ scale: 1.1 }}
          onClick={() => addItem(item)}
          className="absolute bottom-2 right-2 md:bottom-3 md:right-3 w-10 h-10 md:w-12 md:h-12 bg-gradient-primary text-white rounded-2xl flex items-center justify-center shadow-glow transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500"
          aria-label={`Add ${item.name}`}
        >
          <Plus className="h-5 w-5 md:h-6 md:w-6" strokeWidth={3} />
        </motion.button>
      </div>
    </motion.div>
  );
};

export default MenuItemCard;
