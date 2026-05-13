import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";

const SplashScreen = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => setFadeOut(true), 2200);
    const timer2 = setTimeout(() => {
      if (loading) return;
      navigate(user ? "/" : "/login", { replace: true });
    }, 2700);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [navigate, user, loading]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-500 px-6 ${
        fadeOut ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Background gradient + mesh */}
      <div className="absolute inset-0 bg-gradient-primary" />
      <div className="absolute inset-0 bg-gradient-mesh opacity-60 mix-blend-overlay" />

      {/* Floating ambient orbs */}
      <motion.div
        aria-hidden
        className="absolute -top-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-white/20 blur-3xl"
        animate={{ y: [0, 20, 0], x: [0, 10, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-24 -right-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full bg-amber-300/30 blur-3xl"
        animate={{ y: [0, -25, 0], x: [0, -15, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Logo */}
      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 16 }}
        className="relative z-10 mb-7"
      >
        <div className="relative">
          <div className="absolute inset-0 rounded-[28px] bg-white/40 blur-2xl scale-110" aria-hidden />
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-white/25 backdrop-blur-xl border border-white/40 flex items-center justify-center shadow-premium">
            <span className="text-5xl sm:text-6xl drop-shadow-lg">🍽️</span>
          </div>
        </div>
      </motion.div>

      {/* App name */}
      <motion.h1
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.25 }}
        className="relative z-10 font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-center"
      >
        Smart C
      </motion.h1>
      <motion.p
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="relative z-10 text-white/85 text-sm sm:text-base mt-2 font-medium tracking-wide text-center"
      >
        Delicious food, delivered fast
      </motion.p>

      {/* Loading dots */}
      <div className="relative z-10 flex gap-1.5 mt-10">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="w-2 h-2 rounded-full bg-white"
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
          />
        ))}
      </div>

      {/* Footer brand */}
      <div className="absolute bottom-8 left-0 right-0 text-center z-10 safe-bottom">
        <p className="text-white/70 text-xs uppercase tracking-[0.3em] font-semibold">
          Smart C · Food Delivery
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
