import { ArrowLeft, ArrowRight, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/currency";
import { useGeolocation, calculateDeliveryFee } from "@/hooks/useGeolocation";
import { getImageSrc, handleImageError } from "@/lib/image";

const Cart = () => {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, totalPrice, clearCart } = useCart();
  const { latitude, longitude } = useGeolocation();

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5 pb-28">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 rounded-full bg-gradient-primary flex items-center justify-center mb-6 shadow-glow"
        >
          <ShoppingBag className="h-10 w-10 text-white" />
        </motion.div>
        <h2 className="text-xl font-bold text-foreground">Your cart is empty</h2>
        <p className="text-sm text-muted-foreground mt-1 text-center">Add some delicious items to get started</p>
        <motion.button
          whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
          onClick={() => navigate("/")}
          className="mt-6 bg-gradient-primary text-white px-6 py-3 rounded-xl font-bold shadow-glow"
        >
          Browse Restaurants
        </motion.button>
      </div>
    );
  }

  const avgDistance = latitude && longitude ? 5 : 0;
  const deliveryFee = latitude && longitude ? calculateDeliveryFee(avgDistance > 0 ? avgDistance : 3) : 500;
  const total = totalPrice + deliveryFee;

  return (
    <div className="min-h-screen pb-32 relative bg-background">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 px-5 pt-4">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }} 
            onClick={() => navigate(-1)} 
            className="w-10 h-10 md:w-12 md:h-12 glass rounded-full flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
          </motion.button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">Your Cart</h1>
            <p className="text-xs md:text-sm text-muted-foreground font-medium">{items.length} items selected</p>
          </div>
          <button 
            onClick={clearCart} 
            className="ml-auto px-4 py-2 rounded-xl bg-destructive/10 text-destructive text-xs font-black uppercase tracking-widest hover:bg-destructive hover:text-white transition-all"
          >
            Clear all
          </button>
        </div>

        <div className="px-5 mt-8 space-y-4">
          <AnimatePresence mode="popLayout">
            {items.map((item, i) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="group flex gap-4 md:gap-6 p-4 md:p-6 bg-card rounded-[2rem] border border-border/60 shadow-soft hover:shadow-premium transition-all"
              >
                <div className="relative w-24 h-24 md:w-32 md:h-32 shrink-0 overflow-hidden rounded-2xl">
                  <img
                    src={getImageSrc(item.image_url)}
                    alt={item.name}
                    onError={handleImageError}
                    className="w-full h-full object-cover bg-muted transition-transform group-hover:scale-110 duration-700"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-black text-foreground text-base md:text-lg truncate tracking-tight">{item.name}</h4>
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={() => removeItem(item.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors p-1"
                      >
                        <Trash2 className="h-4 w-4 md:h-5 md:w-5" />
                      </motion.button>
                    </div>
                    <p className="text-primary font-black text-lg md:text-xl mt-1">{formatPrice(item.price)}</p>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-4 bg-muted/50 p-1 rounded-full border border-border/40">
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 rounded-full bg-card flex items-center justify-center text-muted-foreground shadow-sm hover:text-primary transition-colors"
                      >
                        <Minus className="h-4 w-4" />
                      </motion.button>
                      <motion.span 
                        key={item.quantity} 
                        initial={{ y: 4, opacity: 0 }} 
                        animate={{ y: 0, opacity: 1 }} 
                        className="text-sm font-black text-foreground w-6 text-center"
                      >
                        {item.quantity}
                      </motion.span>
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 rounded-full bg-gradient-primary text-white flex items-center justify-center shadow-glow"
                      >
                        <Plus className="h-4 w-4" />
                      </motion.button>
                    </div>
                    <p className="font-black text-foreground/40 text-sm hidden sm:block">
                      Subtotal: <span className="text-foreground">{formatPrice(item.price * item.quantity)}</span>
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3 }}
          className="px-5 mt-10"
        >
          <div className="bg-card rounded-[2.5rem] p-6 md:p-10 border border-border/60 shadow-premium space-y-4">
            <h3 className="text-lg font-black text-foreground uppercase tracking-widest mb-6">Order Summary</h3>
            <div className="flex justify-between text-sm md:text-base">
              <span className="text-muted-foreground font-medium">Items Subtotal</span>
              <span className="font-bold text-foreground">{formatPrice(totalPrice)}</span>
            </div>
            <div className="flex justify-between text-sm md:text-base">
              <span className="text-muted-foreground font-medium">Delivery Logistics</span>
              <span className="font-bold text-foreground">{formatPrice(deliveryFee)}</span>
            </div>
            {latitude && longitude && (
              <p className="text-[10px] md:text-xs text-emerald-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Optimized delivery from your location
              </p>
            )}
            <div className="border-t border-border/60 pt-6 mt-6 flex justify-between items-center">
              <div>
                <span className="font-black text-foreground text-lg uppercase tracking-widest">Total Amount</span>
                <p className="text-xs text-muted-foreground font-medium">Incl. all taxes and fees</p>
              </div>
              <span className="font-black text-3xl md:text-4xl text-primary tracking-tighter">{formatPrice(total)}</span>
            </div>
          </div>
        </motion.div>

        <div className="px-5 mt-8 mb-10">
          <motion.button
            whileHover={{ scale: 1.02 }} 
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/checkout")}
            className="w-full bg-gradient-primary text-white py-6 rounded-[2rem] font-black text-lg md:text-xl shadow-[0_20px_50px_-10px_rgba(200,65,44,0.4)] flex items-center justify-center gap-3"
          >
            Checkout Securely
            <ArrowRight className="w-6 h-6" />
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
