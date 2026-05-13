import { Home, Search, ShoppingBag, User } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useCart } from "@/contexts/CartContext";

const tabs = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Search, label: "Search", path: "/search" },
  { icon: ShoppingBag, label: "Cart", path: "/cart" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems } = useCart();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 safe-bottom pointer-events-none">
      <div className="w-full max-w-2xl mx-auto px-4 pb-3">
        <div className="glass-strong rounded-2xl shadow-premium pointer-events-auto">
          <div className="flex justify-around items-center h-16">
            {tabs.map(({ icon: Icon, label, path }) => {
              const active = location.pathname === path;
              return (
                <motion.button
                  key={path}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => navigate(path)}
                  className={`relative flex flex-col items-center gap-0.5 px-4 py-2 transition-colors ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="bottom-active"
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-gradient-primary"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <div className="relative">
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                    {label === "Cart" && totalItems > 0 && (
                      <motion.span
                        key={totalItems}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1.5 -right-2.5 bg-gradient-primary text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-glow"
                      >
                        {totalItems}
                      </motion.span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold">{label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
