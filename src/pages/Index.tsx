import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  AnimatePresence,
} from "framer-motion";
import {
  ShoppingBag, MapPin, Clock, ChefHat, Navigation,
  Star, ArrowRight, Play, CheckCircle2, Zap, Utensils,
  Globe, ShieldCheck, Heart, Award, ArrowUpRight,
  Smartphone, MessageCircle, Share2, Mail,
  TrendingUp, Users, Truck, CreditCard,
  ChevronRight, Sparkles, BellRing,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Restaurant } from "@/types/database";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

/* ─── REAL PIZZA IMAGE (Unsplash, free to use) ─── */
const PIZZA_IMG =
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&auto=format&fit=crop&q=85";
const HERO_DISH =
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900&auto=format&fit=crop&q=85";

/* ─── ANIMATION HELPERS ─── */
const Reveal = ({
  children,
  delay = 0,
  x = 0,
  y = 24,
}: {
  children: React.ReactNode;
  delay?: number;
  x?: number;
  y?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, x, y }}
    whileInView={{ opacity: 1, x: 0, y: 0 }}
    viewport={{ once: true, margin: "-80px" }}
    transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
);

const FloatingBadge = ({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.8, y: 16 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ delay, duration: 0.6, ease: "easeOut" }}
    className={className}
  >
    <motion.div
      animate={{ y: [0, -9, 0] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  </motion.div>
);

const SectionHeading = ({
  badge,
  title,
  subtitle,
  centered = true,
}: {
  badge: string;
  title: string;
  subtitle?: string;
  centered?: boolean;
}) => (
  <Reveal>
    <div
      className={cn(
        "mb-16",
        centered ? "text-center max-w-3xl mx-auto" : "text-left max-w-2xl"
      )}
    >
      <div
        className={cn(
          "inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.18em] mb-6",
          !centered && "mx-0"
        )}
      >
        <Sparkles className="w-3 h-3 fill-primary" />
        {badge}
      </div>
      <h2 className="font-display font-black text-4xl md:text-5xl xl:text-6xl tracking-tight leading-[1.05] mb-6">
        {title}
      </h2>
      {subtitle && (
        <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  </Reveal>
);

/* ─── STAT BAR DATA ─── */
const STATS = [
  { num: "200+", label: "Partner Restaurants" },
  { num: "15k",  label: "Active Foodies" },
  { num: "4.9★", label: "Avg Rating" },
  { num: "18m",  label: "Avg Delivery" },
];

/* ─── MAIN COMPONENT ─── */
const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [arrivedOrder, setArrivedOrder] = useState<any>(null);

  const { scrollY } = useScroll();
  const heroY       = useTransform(scrollY, [0, 500], [0, 130]);
  const heroOpacity = useTransform(scrollY, [0, 280], [1, 0]);
  const heroScale   = useTransform(scrollY, [0, 500], [1, 0.94]);

  useSpring(scrollY, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    // Enable smooth scrolling on the body
    document.documentElement.style.scrollBehavior = "smooth";
    return () => {
      document.documentElement.style.scrollBehavior = "auto";
    };
  }, []);

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const { data } = await supabase
          .from("restaurants")
          .select("*")
          .eq("is_active", true)
          .order("featured", { ascending: false })
          .limit(6);
        if (data) setRestaurants(data as Restaurant[]);
      } catch (err) {
        console.error("Error loading restaurants:", err);
      }
    };

    fetchRestaurants();

    // Set up real-time subscription
    const channel = supabase
      .channel("public:restaurants")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "restaurants" },
        () => {
          fetchRestaurants();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Real-time Order Arrival Monitoring
  useEffect(() => {
    const checkActiveOrders = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const channel = supabase
        .channel(`user-orders-${user.id}`)
        .on(
          "postgres_changes",
          { 
            event: "UPDATE", 
            schema: "public", 
            table: "orders", 
            filter: `user_id=eq.${user.id}` 
          },
          (payload) => {
            if (payload.new.status === "delivered" && payload.old.status !== "delivered") {
              setArrivedOrder(payload.new);
              if ("vibrate" in navigator) window.navigator.vibrate([200, 100, 200]);
              toast({
                title: "Order Arrived! 🎉",
                description: "Your delicious meal has been delivered.",
                duration: 10000,
              });
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    checkActiveOrders();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(address ? `/search?address=${encodeURIComponent(address)}` : "/search");
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground overflow-x-hidden selection:bg-primary selection:text-primary-foreground scroll-smooth">
      {/* Arrival Popup */}
      <AnimatePresence>
        {arrivedOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-card w-full max-w-sm rounded-[2.5rem] p-8 text-center shadow-premium border border-border/60"
            >
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <BellRing className="w-10 h-10 text-primary animate-bounce" />
              </div>
              <h2 className="text-2xl font-black tracking-tight mb-2 text-foreground">Order Arrived! 🎉</h2>
              <p className="text-muted-foreground font-medium mb-8">Your courier has arrived with your delicious meal. Enjoy your food!</p>
              <div className="flex flex-col gap-3">
                <Button 
                  onClick={() => navigate(`/order-tracking/${arrivedOrder.id}`)} 
                  className="w-full h-14 rounded-2xl bg-gradient-primary font-black shadow-glow text-white"
                >
                  View Order details
                </Button>
                <Button 
                  variant="ghost"
                  onClick={() => setArrivedOrder(null)} 
                  className="w-full h-12 rounded-2xl font-bold text-muted-foreground"
                >
                  Dismiss
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════ */}
      <section
        id="home"
        className="relative min-h-[100svh] lg:h-screen flex items-center pt-24 md:pt-32 lg:pt-0 overflow-hidden"
      >
        {/* Background layers */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          {/* Subtle grid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--foreground)/0.03)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/0.03)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_60%,transparent_100%)]" />
          {/* Radial glows */}
          <motion.div
            style={{ y: heroY, opacity: heroOpacity }}
            className="absolute top-1/4 -right-20 w-[700px] h-[700px] rounded-full blur-[160px]"
            style={{ background: "radial-gradient(circle, hsl(var(--primary)/0.12) 0%, transparent 70%)" }}
          />
          <motion.div
            style={{ y: heroY, opacity: heroOpacity }}
            className="absolute -bottom-10 -left-20 w-[550px] h-[550px] rounded-full blur-[130px]"
            style={{ background: "radial-gradient(circle, hsl(var(--accent)/0.07) 0%, transparent 70%)" }}
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 w-full py-6 lg:py-0">
          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-8 lg:gap-16 xl:gap-20 items-center">

            {/* LEFT: Content */}
            <div className="max-w-2xl text-center lg:text-left order-2 lg:order-1">
              {/* Live badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-6 shadow-sm shadow-primary/10"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                </span>
                Now Serving Across Lagos
              </motion.div>

              {/* Headline */}
              <motion.h1
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="font-display font-black text-3xl md:text-6xl xl:text-[5rem] leading-[0.93] tracking-[-0.04em] mb-4 md:mb-6"
              >
                Elite Dining{" "}
                <br />
                <span className="text-primary relative inline-block">
                  Redefined
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ delay: 0.9, duration: 1 }}
                    className="absolute bottom-2 left-0 h-[5px] bg-primary/20 -z-10 rounded-full"
                  />
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="text-base md:text-xl text-foreground/60 mb-6 md:mb-8 leading-relaxed max-w-lg mx-auto lg:mx-0 font-medium"
              >
                Discover the city's most exclusive culinary masterpieces,
                delivered with surgical precision to your doorstep.
              </motion.p>

              {/* Search bar */}
              <motion.div
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="relative group max-w-xl mx-auto lg:mx-0"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-primary to-orange-400 rounded-[2.5rem] blur opacity-20 group-focus-within:opacity-45 transition duration-700 group-hover:duration-200" />
                <form
                  onSubmit={handleSearch}
                  className="relative flex flex-col sm:flex-row items-center gap-2 p-2 sm:p-2.5 bg-card/50 backdrop-blur-3xl border border-border/50 rounded-[2rem] sm:rounded-[2.25rem] shadow-2xl focus-within:border-primary/40 transition-all duration-500"
                >
                  <div className="flex-1 flex items-center gap-3 sm:gap-4 px-4 sm:px-6 w-full">
                    <MapPin className="w-5 h-5 text-primary flex-shrink-0" />
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter your delivery address..."
                      className="flex-1 bg-transparent h-12 sm:h-14 outline-none text-foreground text-sm sm:text-base font-bold placeholder:text-muted-foreground/50"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full sm:w-auto h-12 sm:h-14 px-8 sm:px-10 rounded-[1.5rem] sm:rounded-[1.75rem] bg-primary text-white font-black text-sm sm:text-base shadow-xl shadow-primary/30 hover:shadow-primary/50 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Start Order
                    <ArrowRight className="ml-2 w-4 h-4 sm:w-5 sm:h-5" />
                  </Button>
                </form>
              </motion.div>

              {/* Trust row */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1, delay: 0.65 }}
                className="mt-8 sm:mt-12 flex flex-wrap justify-center lg:justify-start items-center gap-6 sm:gap-10"
              >
                <div className="flex flex-col items-center lg:items-start gap-2">
                  <div className="flex -space-x-3">
                    {[11, 22, 33].map((n) => (
                      <div
                        key={n}
                        className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-[2px] sm:border-[3px] border-background overflow-hidden"
                      >
                        <img
                          src={`https://i.pravatar.cc/80?img=${n}`}
                          alt="User"
                          className="w-full h-full object-cover"
                          loading="eager"
                        />
                      </div>
                    ))}
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-[2px] sm:border-[3px] border-background bg-primary text-white flex items-center justify-center text-[8px] sm:text-[10px] font-black">
                      +2k
                    </div>
                  </div>
                  <div className="flex flex-col items-center lg:items-start gap-0.5">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-[9px] sm:text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                      4.9 / 5 · 12,000+ reviews
                    </span>
                  </div>
                </div>

                <div className="h-8 sm:h-10 w-px bg-border hidden sm:block" />

                <div className="flex items-center gap-3 sm:gap-4 bg-muted/20 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border border-border/50">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-primary/15 flex items-center justify-center">
                    <Award className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-foreground leading-none">Top Choice</p>
                    <p className="text-[8px] sm:text-[10px] font-bold text-muted-foreground mt-0.5">2026 Delivery Excellence</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* RIGHT: Pizza visual */}
            <div className="relative flex justify-center items-center order-1 lg:order-2 scale-75 sm:scale-90 lg:scale-100">
              <motion.div style={{ scale: heroScale }} className="relative">
                {/* Rotating rings */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
                  className="absolute -inset-10 sm:-inset-16 border-[1.5px] border-dashed border-primary/20 rounded-full"
                />
                <motion.div
                  animate={{ rotate: -360 }}
                  transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
                  className="absolute -inset-20 sm:-inset-28 border border-dotted border-primary/10 rounded-full"
                />
                {/* Glow pulse */}
                <motion.div
                  animate={{ scale: [1, 1.12, 1], opacity: [0.08, 0.18, 0.08] }}
                  transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -inset-28 sm:-inset-36 bg-primary rounded-full blur-2xl sm:blur-3xl"
                />

                {/* ── REAL PIZZA IMAGE ── */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.75 }}
                  animate={{ opacity: 1, scale: [1, 1.035, 1] }}
                  transition={{
                    opacity: { duration: 1.2 },
                    scale: { duration: 6, repeat: Infinity, ease: "easeInOut" },
                  }}
                  className="relative z-10 w-[200px] h-[200px] sm:w-[320px] sm:h-[320px] lg:w-[400px] lg:h-[400px] rounded-full overflow-hidden border-[6px] sm:border-[10px] border-background shadow-premium group"
                >
                  <img
                    src={PIZZA_IMG}
                    alt="Gourmet Wood-Fired Pizza"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2.5s]"
                    loading="eager"
                  />
                  {/* Subtle vignette */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity duration-700" />
                  {/* Rim glow on hover */}
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-[-3px] border-2 border-primary/40 rounded-full blur-[3px] opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  />
                </motion.div>

                {/* Floating badge — delivery time */}
                <FloatingBadge delay={0.9} className="absolute -left-6 sm:-left-14 top-6 sm:top-12 z-20">
                  <div className="bg-card/90 backdrop-blur-2xl border border-border/50 p-3 sm:p-5 rounded-[1.5rem] sm:rounded-[2rem] shadow-premium flex items-center gap-2 sm:gap-4 hover:scale-105 transition-transform cursor-default">
                    <div className="w-10 h-10 sm:w-[52px] sm:h-[52px] rounded-xl sm:rounded-2xl bg-primary/15 flex items-center justify-center text-primary">
                      <Zap className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                    </div>
                    <div>
                      <p className="text-[8px] sm:text-[10px] font-black text-muted-foreground uppercase tracking-[0.18em] mb-0.5">
                        Live Tracking
                      </p>
                      <p className="text-sm sm:text-xl font-black tracking-tight">18 Mins</p>
                    </div>
                  </div>
                </FloatingBadge>

                {/* Floating badge — quality */}
                <FloatingBadge delay={1.3} className="absolute -right-4 sm:-right-10 bottom-6 sm:bottom-12 z-20">
                  <div className="bg-card/90 backdrop-blur-2xl border border-border/50 p-3 sm:p-5 rounded-[1.5rem] sm:rounded-[2rem] shadow-premium flex items-center gap-2 sm:gap-4 hover:scale-105 transition-transform cursor-default">
                    <div className="w-10 h-10 sm:w-[52px] sm:h-[52px] rounded-xl sm:rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                      <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <p className="text-[8px] sm:text-[10px] font-black text-muted-foreground uppercase tracking-[0.18em] mb-0.5">
                        Quality Check
                      </p>
                      <p className="text-sm sm:text-xl font-black tracking-tight">100% Secure</p>
                    </div>
                  </div>
                </FloatingBadge>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          STATS BAR
      ═══════════════════════════════════════════ */}
      <section className="border-y border-border/50 bg-muted/5">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border/50">
            {STATS.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className="flex flex-col items-center justify-center py-10 gap-1.5">
                  <span className="text-3xl md:text-4xl font-black tracking-[-0.04em] text-primary">
                    {s.num}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-bold">
                    {s.label}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          FEATURES
      ═══════════════════════════════════════════ */}
      <section id="features" className="py-32 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <SectionHeading
            badge="Why BiteRight"
            title="Experience the Future of Dining"
            subtitle="We've combined world-class gastronomy with cutting-edge technology to create a delivery service that's second to none."
          />

          <div className="grid md:grid-cols-3 gap-6 xl:gap-8">
            {[
              { icon: ChefHat,    title: "Curated Culinary Selection",  desc: "Every partner is hand-picked for quality, consistency, and culinary innovation.",                      color: "primary", delay: 0    },
              { icon: Truck,      title: "Hyper-Local Logistics",       desc: "Our routing engine ensures your meal arrives as fresh as the chef intended.",                          color: "blue",    delay: 0.08 },
              { icon: Smartphone, title: "Frictionless Experience",     desc: "AI-powered recommendations and one-tap ordering, designed to be effortlessly smooth.",                 color: "emerald", delay: 0.16 },
              { icon: CreditCard, title: "Secure & Flexible Payments",  desc: "Multiple payment options with end-to-end encryption. Seamless checkout.",                             color: "amber",   delay: 0.24 },
              { icon: Clock,      title: "24/7 Premium Support",        desc: "Our dedicated concierge team is always available to ensure your experience is perfect.",               color: "purple",  delay: 0.32 },
              { icon: TrendingUp, title: "Sustainability Minded",       desc: "Eco-friendly packaging and carbon-neutral delivery options to protect our planet.",                    color: "rose",    delay: 0.40 },
            ].map((f) => (
              <Reveal key={f.title} delay={f.delay}>
                <div className="group h-full p-8 xl:p-10 rounded-[2.5rem] bg-card/40 border border-border/50 hover:border-primary/40 transition-all duration-500 hover:shadow-premium relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div
                    className={cn(
                      "w-14 h-14 rounded-[1.25rem] flex items-center justify-center mb-8 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500",
                      f.color === "primary" ? "bg-primary/15 text-primary" :
                      f.color === "blue"    ? "bg-blue-500/15 text-blue-400" :
                      f.color === "emerald" ? "bg-emerald-500/15 text-emerald-400" :
                      f.color === "amber"   ? "bg-amber-500/15 text-amber-400" :
                      f.color === "purple"  ? "bg-purple-500/15 text-purple-400" :
                                             "bg-rose-500/15 text-rose-400"
                    )}
                  >
                    <f.icon className="w-7 h-7" />
                  </div>
                  <h3 className="font-display font-black text-xl mb-3 group-hover:text-primary transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-sm font-medium">{f.desc}</p>
                  <div className="mt-7 flex items-center gap-2 text-primary font-black text-[10px] uppercase tracking-widest opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-400">
                    Learn More <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          ABOUT
      ═══════════════════════════════════════════ */}
      <section id="about" className="py-32 relative bg-muted/5 border-y border-border/50">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="grid lg:grid-cols-2 gap-20 items-center">
            <Reveal x={-40}>
              <div className="relative">
                <div className="aspect-square rounded-[3.5rem] overflow-hidden border-[10px] border-border/50 shadow-2xl">
                  <img
                    src={HERO_DISH}
                    alt="Our Story"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -bottom-8 -right-8 p-8 rounded-[2rem] bg-primary text-white shadow-glow max-w-[230px]">
                  <p className="text-4xl font-black mb-1">15k+</p>
                  <p className="text-sm font-bold opacity-80 uppercase tracking-widest">
                    Active Monthly Foodies
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="space-y-8">
              <SectionHeading
                centered={false}
                badge="Our Mission"
                title="Redefining the Art of Gourmet Delivery"
                subtitle="BiteRight was born from a simple observation: high-end dining shouldn't be confined to the four walls of a restaurant."
              />

              <div className="grid gap-5">
                {[
                  { title: "Uncompromising Quality",    desc: "We maintain rigorous standards for every meal that leaves our partner kitchens." },
                  { title: "Innovation at Core",        desc: "Using AI and machine learning to optimise every step of your food's journey." },
                  { title: "Community First",           desc: "Supporting local restaurants and building a sustainable ecosystem for foodies." },
                ].map((item, i) => (
                  <Reveal key={item.title} delay={i * 0.1} x={40}>
                    <div className="flex gap-5 p-6 rounded-[1.75rem] bg-card/40 border border-border/50 hover:border-primary/25 transition-all">
                      <div className="w-11 h-11 rounded-xl bg-primary/15 flex-shrink-0 flex items-center justify-center text-primary font-black text-sm">
                        0{i + 1}
                      </div>
                      <div>
                        <h4 className="font-black text-lg mb-1.5">{item.title}</h4>
                        <p className="text-muted-foreground text-sm font-medium leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>

              <Reveal delay={0.4} x={40}>
                <Button className="h-14 px-10 rounded-2xl font-black text-base gap-2 mt-4 bg-primary text-white shadow-xl shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02] transition-all">
                  Read Our Story
                  <ArrowUpRight className="w-5 h-5" />
                </Button>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SERVICES
      ═══════════════════════════════════════════ */}
      <section id="services" className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <SectionHeading
            badge="Services"
            title="Tailored to Your Lifestyle"
            subtitle="Whether it's a quick lunch or a celebratory dinner, we have the perfect solution for every occasion."
          />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "Express Delivery",   desc: "Get your favorites in under 25 mins.",    icon: Zap,   bg: "bg-orange-500/10", text: "text-orange-400" },
              { title: "BiteRight Pro",      desc: "Unlimited free delivery for members.",    icon: Award, bg: "bg-primary/10",    text: "text-primary"   },
              { title: "Corporate Catering", desc: "Elevate your office meals effortlessly.", icon: Users, bg: "bg-blue-500/10",   text: "text-blue-400"  },
              { title: "Gift Vouchers",      desc: "The perfect gift for food lovers.",       icon: Heart, bg: "bg-rose-500/10",   text: "text-rose-400"  },
            ].map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <div className="group p-8 rounded-[2.25rem] bg-card/40 border border-border/50 hover:border-primary/40 transition-all text-center">
                  <div className={cn("w-18 w-[72px] h-[72px] rounded-3xl mx-auto flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-400", s.bg, s.text)}>
                    <s.icon className="w-9 h-9" />
                  </div>
                  <h3 className="font-black text-lg mb-2">{s.title}</h3>
                  <p className="text-muted-foreground text-sm font-medium mb-6">{s.desc}</p>
                  <Button
                    variant="ghost"
                    className="rounded-xl font-black text-[10px] uppercase tracking-widest hover:text-primary text-muted-foreground/50"
                  >
                    Learn More
                  </Button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          FEATURED RESTAURANTS
      ═══════════════════════════════════════════ */}
      <section id="restaurants" className="py-32 bg-muted/5 border-y border-border/50">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex flex-col md:flex-row items-end justify-between gap-8 mb-16">
            <div className="max-w-2xl">
              <SectionHeading
                centered={false}
                badge="Trending Now"
                title="Explore Top-Rated Local Favorites"
                subtitle="From artisanal bistros to world-renowned franchises, discover the best your city has to offer."
              />
            </div>
            <Reveal x={20}>
              <Button
                onClick={() => navigate("/search")}
                variant="outline"
                className="group h-13 h-[52px] px-8 rounded-[1.25rem] font-black text-sm gap-2 border border-border text-foreground hover:bg-primary hover:border-primary hover:text-white transition-all"
              >
                View All Outlets
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Button>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {restaurants.length === 0
              ? [1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-[460px] rounded-[3rem] bg-muted" />
                ))
              : restaurants.map((r, i) => (
                  <Reveal key={r.id} delay={i * 0.08}>
                    <div
                      onClick={() => navigate(`/restaurant/${r.id}`)}
                      className="group relative cursor-pointer bg-card rounded-[3rem] border border-border overflow-hidden hover:shadow-premium hover:border-primary/30 transition-all duration-600 hover:-translate-y-2"
                    >
                      {/* Image */}
                      <div className="aspect-[4/3] relative overflow-hidden bg-gradient-to-br from-orange-950/60 to-stone-900">
                        <img
                          src={r.image_url || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&auto=format&fit=crop"}
                          alt={r.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1.8s]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                        <div className="absolute top-6 left-6">
                          <Badge className="bg-black/60 backdrop-blur-xl text-white border-white/10 font-black py-1.5 px-4 rounded-xl text-xs">
                            {r.rating}{" "}
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400 ml-1 inline" />
                          </Badge>
                        </div>
                        {r.featured && (
                          <div className="absolute top-6 right-6">
                            <Badge className="bg-primary text-white border-none font-black py-1.5 px-4 rounded-xl text-xs shadow-lg shadow-primary/30">
                              Elite
                            </Badge>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-8">
                        <div className="flex items-start justify-between gap-4 mb-5">
                          <div>
                            <h3 className="font-display font-black text-2xl mb-1 group-hover:text-primary transition-colors">
                              {r.name}
                            </h3>
                            <div className="flex items-center gap-1.5 text-muted-foreground font-bold text-xs">
                              <MapPin className="w-3 h-3" />
                              Lekki Phase 1
                            </div>
                          </div>
                          <div className="p-3 rounded-xl bg-muted group-hover:bg-primary/10 transition-colors">
                            <Utensils className="w-5 h-5 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                          </div>
                        </div>

                        <p className="text-muted-foreground font-medium line-clamp-2 mb-7 min-h-[40px] leading-relaxed text-sm">
                          {r.description}
                        </p>

                        <div className="flex items-center justify-between pt-6 border-t border-border">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                              <Clock className="w-4 h-4 text-primary" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                              25-35 min
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                              <ShoppingBag className="w-4 h-4 text-emerald-400" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                              Free Delivery
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          PRICING
      ═══════════════════════════════════════════ */}
      <section id="pricing" className="py-32 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <SectionHeading
            badge="Pricing Plans"
            title="Premium Dining, Accessible Pricing"
            subtitle="Choose the plan that fits your appetite. From occasional orders to professional foodies."
          />

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              {
                title:    "Casual",
                price:    "Free",
                desc:     "Perfect for occasional diners.",
                features: ["Standard delivery fee", "24/7 Support", "Personalised feed"],
                cta:      "Get Started",
                popular:  false,
              },
              {
                title:    "BiteRight Pro",
                price:    "₦5,000",
                desc:     "The ultimate experience for foodies.",
                features: ["Unlimited free delivery", "Priority handling", "Exclusive restaurant access", "Early access to new menus"],
                cta:      "Start Free Trial",
                popular:  true,
              },
              {
                title:    "Enterprise",
                price:    "Custom",
                desc:     "Tailored solutions for businesses.",
                features: ["Group ordering", "Monthly billing", "Dedicated account manager", "Custom delivery windows"],
                cta:      "Contact Sales",
                popular:  false,
              },
            ].map((p, i) => (
              <Reveal key={p.title} delay={i * 0.1} y={30}>
                <div
                  className={cn(
                    "relative p-10 rounded-[2.5rem] border transition-all duration-500 flex flex-col h-full",
                    p.popular
                      ? "bg-primary/[0.08] border-primary/50 shadow-glow scale-[1.03] z-10"
                      : "bg-card border-border hover:border-primary/25"
                  )}
                >
                  {p.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-primary text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full shadow-lg shadow-primary/30">
                      Most Popular
                    </div>
                  )}
                  <h3 className="font-black text-xl mb-2">{p.title}</h3>
                  <div className="flex items-baseline gap-1 mb-5">
                    <span className="text-4xl font-black">{p.price}</span>
                    {p.price !== "Custom" && p.price !== "Free" && (
                      <span className="text-muted-foreground font-bold text-sm">/mo</span>
                    )}
                  </div>
                  <p className="text-muted-foreground text-sm font-medium mb-8">{p.desc}</p>

                  <ul className="space-y-3.5 mb-10 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-3 text-sm font-bold text-foreground/80">
                        <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Button
                    className={cn(
                      "w-full h-13 h-[52px] rounded-2xl font-black text-sm transition-all",
                      p.popular
                        ? "bg-primary text-white shadow-xl shadow-primary/25 hover:scale-[1.03]"
                        : "bg-muted text-foreground hover:bg-primary hover:text-white"
                    )}
                  >
                    {p.cta}
                  </Button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          TESTIMONIALS
      ═══════════════════════════════════════════ */}
      <section className="py-32 relative bg-muted/5 border-y border-border/50">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <SectionHeading
            badge="Testimonials"
            title="Trusted by the City's Finest"
            subtitle="Join thousands of satisfied customers who have elevated their dining experience with BiteRight."
          />

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "Sarah Jenkins", role: "Food Critic",       text: "BiteRight has completely changed how I experience food at home. The delivery is always on point and the restaurant selection is unparalleled.", img: "https://i.pravatar.cc/100?img=32" },
              { name: "David Okafor",  role: "Tech Entrepreneur", text: "The app interface is so smooth. It's the only delivery service that feels like a premium product. Truly a game-changer in Lagos.",              img: "https://i.pravatar.cc/100?img=12" },
              { name: "Aisha Mohammed",role: "Lifestyle Blogger", text: "Every order feels like a gift. The packaging, the speed, and the quality of food are consistently excellent. Highly recommended!",          img: "https://i.pravatar.cc/100?img=45" },
            ].map((t, i) => (
              <Reveal key={t.name} delay={i * 0.1}>
                <div className="p-8 rounded-[2.5rem] bg-card border border-border hover:border-primary/30 transition-all group">
                  <div className="flex gap-1 mb-6">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-base font-medium leading-relaxed mb-8 italic text-foreground/70">
                    "{t.text}"
                  </p>
                  <div className="flex items-center gap-4">
                    <img
                      src={t.img}
                      alt={t.name}
                      className="w-12 h-12 rounded-2xl object-cover border-2 border-primary/20 group-hover:border-primary transition-all"
                      loading="lazy"
                    />
                    <div>
                      <h4 className="font-black text-base leading-none mb-1">{t.name}</h4>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                        {t.role}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          APP DOWNLOAD
      ═══════════════════════════════════════════ */}
      <section id="app" className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="relative bg-gradient-to-br from-primary via-orange-500 to-red-500 rounded-[4rem] p-12 lg:p-20 overflow-hidden shadow-glow">
            {/* Decorative shapes */}
            <div className="absolute top-0 right-0 w-1/2 h-full bg-white/5 skew-x-12 translate-x-1/4 pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-[400px] h-[400px] bg-black/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 grid lg:grid-cols-2 gap-16 items-center">
              <div className="text-center lg:text-left text-white">
                <Reveal x={-20}>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-[0.2em] mb-8">
                    Mobile First
                  </div>
                  <h2 className="font-display font-black text-5xl md:text-6xl tracking-[-0.04em] mb-8 leading-[0.95]">
                    The World in <br /> Your Pocket.
                  </h2>
                  <p className="text-lg opacity-85 mb-12 max-w-lg mx-auto lg:mx-0 font-medium leading-relaxed">
                    Download the BiteRight app for exclusive rewards, real-time
                    tracking, and a curated culinary feed tailored just for you.
                  </p>
                  <div className="flex flex-wrap justify-center lg:justify-start gap-5">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="h-[72px] px-8 rounded-3xl bg-white text-black hover:bg-white/90 gap-4 shadow-2xl hover:scale-105 transition-all"
                    >
                      <Smartphone className="w-7 h-7" />
                      <div className="text-left">
                        <p className="text-[9px] font-black uppercase opacity-50 leading-none mb-1">
                          Download on
                        </p>
                        <p className="text-lg font-black leading-none">App Store</p>
                      </div>
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      className="h-[72px] px-8 rounded-3xl bg-black text-white hover:bg-black/90 gap-4 shadow-2xl border border-white/10 hover:scale-105 transition-all"
                    >
                      <Play className="w-7 h-7 fill-current" />
                      <div className="text-left">
                        <p className="text-[9px] font-black uppercase opacity-50 leading-none mb-1">
                          Get it on
                        </p>
                        <p className="text-lg font-black leading-none">Google Play</p>
                      </div>
                    </Button>
                  </div>
                </Reveal>
              </div>

              <div className="relative hidden lg:block">
                <motion.div
                  initial={{ y: 80, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="relative z-10"
                >
                  <div className="w-[300px] h-[600px] mx-auto bg-black rounded-[3.5rem] border-[10px] border-black/30 shadow-2xl overflow-hidden relative">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-6 bg-black rounded-b-3xl z-20" />
                    <img
                      src={HERO_DISH}
                      alt="App Interface"
                      className="w-full h-full object-cover opacity-50"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
                      <div className="w-20 h-20 rounded-[1.75rem] bg-white flex items-center justify-center mb-6 shadow-2xl rotate-6">
                        <ShoppingBag className="w-10 h-10 text-primary" />
                      </div>
                      <h4 className="text-3xl font-black tracking-tight mb-1">BiteRight</h4>
                      <p className="text-base font-bold opacity-70">Gourmet at Home</p>
                    </div>
                  </div>
                </motion.div>

                <FloatingBadge
                  delay={0.5}
                  className="absolute -left-12 top-1/4 bg-card text-foreground p-5 rounded-[1.75rem] shadow-premium border border-border/50 flex items-center gap-4 z-20"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">Status</p>
                    <p className="text-base font-black leading-none">Delivering Now!</p>
                  </div>
                </FloatingBadge>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          CTA
      ═══════════════════════════════════════════ */}
      <section className="py-32 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="relative rounded-[3.5rem] bg-card p-16 lg:p-28 text-center overflow-hidden border border-border">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,hsl(var(--primary)/0.06),transparent_70%)]" />
            <Reveal y={20}>
              <div className="relative z-10 max-w-4xl mx-auto">
                <h2 className="font-display font-black text-5xl md:text-7xl tracking-[-0.04em] leading-none mb-10">
                  Ready to Experience{" "}
                  <br />
                  <span className="text-primary italic">Pure Culinary Bliss?</span>
                </h2>
                <p className="text-xl md:text-2xl text-muted-foreground mb-14 font-medium leading-relaxed">
                  Join the elite circle of foodies who never settle for anything
                  less than perfection.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                  <Button
                    size="lg"
                    onClick={() => navigate("/register")}
                    className="w-full sm:w-auto h-16 px-12 rounded-2xl bg-primary text-white font-black text-lg shadow-xl shadow-primary/25 hover:scale-[1.03] transition-all"
                  >
                    Get Started Now
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto h-16 px-12 rounded-2xl font-black text-lg border border-border text-foreground hover:bg-muted transition-all"
                  >
                    View Menu
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════ */}
      <footer id="contact" className="pt-24 pb-14 bg-background border-t border-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-24">
            {/* Brand */}
            <div className="space-y-7">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-[1.1rem] bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/25">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <span className="text-2xl font-black tracking-[-0.04em]">
                  Bite<span className="text-primary">Right</span>
                </span>
              </div>
              <p className="text-muted-foreground font-medium leading-relaxed">
                Redefining the art of food delivery with curated culinary
                experiences and world-class logistics.
              </p>
              <div className="flex items-center gap-4">
                {[Share2, MessageCircle, Globe, Mail].map((Icon, i) => (
                  <a
                    key={i}
                    href="#"
                    className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center hover:bg-primary hover:text-white transition-all duration-300 border border-border text-muted-foreground hover:text-white"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-black text-sm mb-8 text-foreground uppercase tracking-[0.15em]">
                Quick Links
              </h4>
              <ul className="space-y-4">
                {["Home", "Features", "Services", "About", "Pricing"].map((l) => (
                  <li key={l}>
                    <a
                      href={`#${l.toLowerCase()}`}
                      className="text-muted-foreground hover:text-primary font-bold text-sm transition-colors flex items-center group"
                    >
                      <ChevronRight className="w-3.5 h-3.5 mr-1.5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div>
              <h4 className="font-black text-sm mb-8 text-foreground uppercase tracking-[0.15em]">
                Support
              </h4>
              <ul className="space-y-4">
                {["Help Center", "Safety Info", "Terms of Service", "Privacy Policy", "Partner with us"].map((l) => (
                  <li key={l}>
                    <a
                      href="#"
                      className="text-muted-foreground hover:text-primary font-bold text-sm transition-colors flex items-center group"
                    >
                      <ChevronRight className="w-3.5 h-3.5 mr-1.5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter */}
            <div>
              <h4 className="font-black text-sm mb-8 text-foreground uppercase tracking-[0.15em]">
                Newsletter
              </h4>
              <p className="text-muted-foreground font-medium mb-6 text-sm leading-relaxed">
                Stay updated with our latest offers and exclusive restaurant
                additions.
              </p>
              <div className="space-y-3">
                <Input
                  placeholder="Your email address"
                  className="h-13 h-[52px] px-5 rounded-[1.1rem] bg-muted/50 border-border focus:border-primary/50 focus:bg-muted/70 transition-all text-foreground placeholder:text-muted-foreground/50 font-medium"
                />
                <Button className="w-full h-[52px] rounded-[1.1rem] font-black text-sm shadow-lg shadow-primary/15 hover:scale-[1.02] transition-all bg-primary text-white">
                  Subscribe Now
                </Button>
              </div>
            </div>
          </div>

          <div className="pt-10 border-t border-border flex flex-col md:flex-row items-center justify-between gap-6 text-[11px] font-black text-muted-foreground/50 uppercase tracking-[0.25em]">
            <p>© 2026 BiteRight Delivery. All rights reserved.</p>
            <div className="flex items-center gap-8">
              <a href="#" className="hover:text-primary transition-colors">
                Lagos, Nigeria
              </a>
              <a href="#" className="hover:text-primary transition-colors">
                Crafted by Elite Design
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;