import React from "react";
import { motion } from "framer-motion";
import { UtensilsCrossed } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  illustration?: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children, title, subtitle, illustration }) => {
  return (
    <div className="min-h-screen w-full flex bg-background overflow-hidden">
      {/* Left Side: Branding & Visuals (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-primary/5 items-center justify-center p-12 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 z-0">
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 90, 0],
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: "linear",
            }}
            className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[100px]"
          />
          <motion.div
            animate={{
              scale: [1, 1.3, 1],
              rotate: [0, -90, 0],
            }}
            transition={{
              duration: 25,
              repeat: Infinity,
              ease: "linear",
            }}
            className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-secondary/10 rounded-full blur-[100px]"
          />
        </div>

        <div className="relative z-10 max-w-lg text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="flex items-center gap-3 mb-8 justify-center lg:justify-start"
          >
            <div className="p-3 bg-primary rounded-2xl shadow-lg shadow-primary/20">
              <UtensilsCrossed className="w-8 h-8 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold tracking-tight text-foreground">BiteRight</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-4xl xl:text-5xl font-extrabold text-foreground leading-tight mb-6"
          >
            {title}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl text-muted-foreground mb-12"
          >
            {subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="hidden xl:block"
          >
            {illustration || (
              <div className="relative aspect-square w-full max-w-md mx-auto">
                 <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-3xl transform rotate-3 blur-sm" />
                 <div className="absolute inset-0 bg-card border border-border rounded-3xl shadow-2xl flex items-center justify-center p-8">
                    <div className="space-y-6 w-full">
                       <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-muted animate-pulse" />
                          <div className="space-y-2 flex-1">
                             <div className="h-4 bg-muted rounded w-1/2 animate-pulse" />
                             <div className="h-3 bg-muted rounded w-1/4 animate-pulse" />
                          </div>
                       </div>
                       <div className="space-y-3">
                          <div className="h-20 bg-muted/50 rounded-xl animate-pulse" />
                          <div className="h-12 bg-primary/20 rounded-xl animate-pulse" />
                       </div>
                    </div>
                 </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Right Side: Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-background relative">
        {/* Mobile-only branding */}
        <div className="absolute top-8 left-8 flex items-center gap-2 lg:hidden">
           <div className="p-2 bg-primary rounded-xl">
              <UtensilsCrossed className="w-5 h-5 text-primary-foreground" />
           </div>
           <span className="text-xl font-bold tracking-tight text-foreground">BiteRight</span>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-8 text-center mt-12">
            <h1 className="text-3xl font-bold text-foreground mb-2">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  );
};

export default AuthLayout;
