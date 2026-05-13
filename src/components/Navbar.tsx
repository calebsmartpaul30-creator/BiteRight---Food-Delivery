import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";
import {
  ShoppingBag, Sun, Moon, Menu, X,
  User, Settings, LogOut, Search,
  Package, ChevronDown, Bell, ArrowRight,
  ClipboardList, Navigation, ShoppingCart
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

const NAV_LINKS = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#services", label: "Services" },
  { href: "#about", label: "About" },
  { href: "#pricing", label: "Pricing" },
  { href: "#contact", label: "Contact" },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { totalItems } = useCart();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  const { scrollY } = useScroll();
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = React.useRef(0);

  const isLandingPage = location.pathname === "/";

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = lastScrollY.current;

    if (latest > previous && latest > 200) {
      setIsHidden(true);
    } else {
      setIsHidden(false);
    }

    lastScrollY.current = latest;
  });

  useEffect(() => {
    if (user) {
      supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("user_id", user.id)
        .maybeSingle()
        .then(({ data }) => setProfile(data));
    }
  }, [user]);

  const initials =
    profile?.full_name
      ?.split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith("#")) {
      e.preventDefault();
      if (!isLandingPage) {
        navigate("/" + href);
      } else {
        const el = document.querySelector(href);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }
      setMobileOpen(false);
    }
  };

  return (
    <motion.header
      animate={isHidden ? { y: "-120%" } : { y: 0 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="fixed top-0 left-0 right-0 z-50 pt-4"
    >
      {/* ===== SINGLE CLEAN NAVBAR ===== */}
      <div className="mx-auto max-w-[95%] md:max-w-7xl px-6 py-3
        bg-background/70 backdrop-blur-3xl
        border border-white/10 dark:border-white/5
        rounded-[2.5rem] shadow-premium
        flex items-center justify-between relative overflow-hidden"
      >
        {/* Logo */}
        <button onClick={() => navigate("/")} className="flex items-center gap-3 shrink-0">
          <div className="w-11 h-11 rounded-2xl bg-primary flex items-center justify-center text-white shadow-glow">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <span className="text-xl font-black hidden sm:block">
            Bite<span className="text-primary">Right</span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 bg-muted/20 px-2 py-1.5 rounded-[2rem]">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="px-5 py-2 text-[13px] font-black uppercase tracking-widest rounded-[1.5rem] text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all duration-300"
            >
              {link.label}
            </a>
          ))}
          <div className="w-px h-4 bg-border mx-2" />
          <button 
            onClick={() => navigate("/search")}
            className="px-5 py-2 text-[13px] font-black uppercase tracking-widest rounded-[1.5rem] text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all duration-300 flex items-center gap-2"
          >
            <Search className="w-4 h-4" /> Search
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Desktop Cart */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate("/cart")}
            className="hidden md:flex relative w-11 h-11 rounded-2xl bg-card border border-border/50 items-center justify-center text-foreground shadow-sm hover:border-primary/30 transition-all"
          >
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-primary text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-glow animate-in zoom-in">
                {totalItems}
              </span>
            )}
          </motion.button>

          {/* Theme */}
          <Button variant="ghost" size="icon" onClick={toggleTheme} className="rounded-2xl w-11 h-11 bg-card md:bg-transparent">
            {theme === "dark" ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
          </Button>

          {/* User */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 group p-1 pr-3 rounded-[1.5rem] hover:bg-muted/30 transition-all border border-transparent hover:border-border/40">
                  <Avatar className="w-9 h-9 border-2 border-primary/20">
                    <AvatarImage src={profile?.avatar_url || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary font-black">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="hidden md:block text-left">
                    <p className="text-xs font-black leading-none truncate max-w-[80px]">{profile?.full_name?.split(' ')[0] || "User"}</p>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">Profile</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-72 rounded-[2rem] p-3 border-border/60 shadow-premium backdrop-blur-xl">
                <DropdownMenuLabel className="px-4 py-3">
                  <p className="text-sm font-black tracking-tight">{profile?.full_name || "BiteRight Elite"}</p>
                  <p className="text-[10px] text-muted-foreground font-medium truncate">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border/40" />

                <div className="grid grid-cols-1 gap-1 p-1">
                  <DropdownMenuItem onClick={() => navigate("/profile")} className="rounded-xl px-4 py-3 cursor-pointer group">
                    <User className="w-4 h-4 mr-3 text-muted-foreground group-hover:text-primary transition-colors" /> 
                    <span className="font-bold text-sm">Edit Profile</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate("/order-history")} className="rounded-xl px-4 py-3 cursor-pointer group">
                    <ClipboardList className="w-4 h-4 mr-3 text-muted-foreground group-hover:text-primary transition-colors" /> 
                    <span className="font-bold text-sm">Order History</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate("/order-tracking")} className="rounded-xl px-4 py-3 cursor-pointer group">
                    <Navigation className="w-4 h-4 mr-3 text-muted-foreground group-hover:text-primary transition-colors" /> 
                    <span className="font-bold text-sm">Live Tracking</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={() => navigate("/settings")} className="rounded-xl px-4 py-3 cursor-pointer group">
                    <Settings className="w-4 h-4 mr-3 text-muted-foreground group-hover:text-primary transition-colors" /> 
                    <span className="font-bold text-sm">Settings</span>
                  </DropdownMenuItem>
                </div>

                <DropdownMenuSeparator className="bg-border/40" />

                <DropdownMenuItem onClick={signOut} className="rounded-xl px-4 py-3 cursor-pointer text-destructive focus:text-destructive group">
                  <LogOut className="w-4 h-4 mr-3 transition-transform group-hover:-translate-x-1" /> 
                  <span className="font-black uppercase text-[11px] tracking-[0.2em]">Secure Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={() => navigate("/register")} className="rounded-[1.25rem] px-6 h-11 font-black text-[13px] uppercase tracking-widest bg-primary text-white shadow-glow hover:scale-105 transition-all">
              Sign In
            </Button>
          )}

          {/* Mobile Menu */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden rounded-2xl w-11 h-11"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {/* ===== MOBILE NAV ===== */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="lg:hidden mt-4 mx-4 bg-background/95 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 shadow-premium p-6"
          >
            <div className="flex flex-col gap-2">
              <button 
                onClick={() => { navigate("/search"); setMobileOpen(false); }}
                className="flex items-center gap-4 p-4 rounded-2xl bg-primary/5 text-primary border border-primary/10"
              >
                <Search className="w-5 h-5" />
                <span className="font-black uppercase tracking-widest text-xs">Search Menu</span>
              </button>
              
              <div className="grid grid-cols-2 gap-2 mt-2">
                {NAV_LINKS.slice(0, 4).map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="p-4 rounded-2xl bg-muted/30 text-center font-black uppercase tracking-widest text-[10px] text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
              
              <button 
                onClick={() => { navigate("/cart"); setMobileOpen(false); }}
                className="flex items-center justify-between p-5 rounded-[1.75rem] bg-gradient-primary text-white mt-4 shadow-glow"
              >
                <div className="flex items-center gap-3">
                  <ShoppingCart className="w-5 h-5" />
                  <span className="font-black uppercase tracking-[0.2em] text-xs">My Cart</span>
                </div>
                <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-black">{totalItems}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Navbar;