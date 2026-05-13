import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Bell, Search, Sun, Moon, Command, Menu, 
  User, Settings, Shield, LogOut, HelpCircle,
  ChevronDown, MessageSquare, Globe, ShoppingBag
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

interface AdminNavbarProps {
  title: string;
  actions?: React.ReactNode;
}

const AdminNavbar: React.FC<AdminNavbarProps> = ({ title, actions }) => {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [profile, setProfile] = useState<{ full_name: string | null; avatar_url: string | null } | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data) setProfile(data);
      })
      .catch(err => console.error("Error fetching admin profile:", err));

    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [user]);

  const fullName = profile?.full_name || "Admin User";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "AD";

  return (
    <header className={cn(
      "sticky top-0 z-40 w-full transition-all duration-300 border-b",
      isScrolled 
        ? "bg-background/80 backdrop-blur-md border-border/40 shadow-sm" 
        : "bg-background border-transparent"
    )}>
      <div className="h-16 flex items-center justify-between px-4 md:px-8">
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          <SidebarTrigger className="h-9 w-9 text-muted-foreground hover:text-foreground transition-colors shrink-0" />
          
          <div className="hidden lg:block h-6 w-px bg-border/60 mx-1" />
          
          <div className="min-w-0">
             <div className="hidden md:flex items-center gap-2 text-[10px] lg:text-xs font-medium text-muted-foreground mb-0.5 whitespace-nowrap overflow-hidden">
                <Globe className="h-3 w-3 shrink-0" />
                <span className="truncate">Admin Dashboard</span>
                <span className="shrink-0">/</span>
                <span className="text-foreground/80 truncate">{title}</span>
             </div>
             <h1 className="text-base md:text-lg font-bold text-foreground tracking-tight truncate max-w-[120px] sm:max-w-[200px] md:max-w-none">
                {title}
             </h1>
          </div>

          {actions && (
            <div className="hidden sm:flex items-center ml-4">
              {actions}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          {/* Search Bar */}
          <div className="hidden md:flex items-center relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input 
              placeholder="Search anything..." 
              className="pl-10 pr-12 h-10 w-64 lg:w-80 bg-muted/40 border-transparent focus:bg-background focus:border-primary/30 transition-all rounded-xl"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden lg:inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground/50 bg-background/50 border border-border/40 rounded px-1.5 py-0.5">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </div>

          <div className="flex items-center gap-1 md:gap-2">
            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9 md:h-10 md:w-10 rounded-xl hover:bg-muted transition-colors"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={theme}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 md:h-5 md:w-5 text-amber-400" />
                  ) : (
                    <Moon className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                  )}
                </motion.div>
              </AnimatePresence>
            </Button>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-9 w-9 md:h-10 md:w-10 rounded-xl hover:bg-muted transition-colors">
                  <Bell className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                  <span className="absolute top-2 md:top-2.5 right-2 md:right-2.5 w-1.5 h-1.5 md:w-2 md:h-2 bg-primary rounded-full ring-2 ring-background animate-pulse" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[calc(100vw-2rem)] sm:w-80 p-0 rounded-2xl shadow-xl border-border/40 overflow-hidden">
                <div className="p-4 border-b bg-muted/30 flex items-center justify-between">
                  <h3 className="font-bold text-sm">Notifications</h3>
                  <Badge variant="secondary" className="rounded-full px-2 py-0">4 New</Badge>
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                   {[1, 2, 3, 4].map((i) => (
                     <DropdownMenuItem key={i} className="p-4 flex gap-3 focus:bg-muted/50 cursor-pointer border-b last:border-0 border-border/10">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                           <ShoppingBag className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex flex-col gap-1 min-w-0">
                           <p className="text-sm font-semibold truncate">New order received #ORD-284{i}</p>
                           <p className="text-xs text-muted-foreground">Just now · $45.00 total</p>
                        </div>
                     </DropdownMenuItem>
                   ))}
                </div>
                <Button variant="ghost" className="w-full rounded-none h-12 text-xs font-bold text-primary hover:text-primary hover:bg-muted/50 transition-colors">
                  View all notifications
                </Button>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Messages */}
            <Button variant="ghost" size="icon" className="hidden sm:flex h-9 w-9 md:h-10 md:w-10 rounded-xl hover:bg-muted transition-colors">
              <MessageSquare className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
            </Button>
          </div>

          <div className="h-6 w-px bg-border/60 mx-1 hidden sm:block" />

          {/* Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="p-1 h-auto rounded-2xl hover:bg-muted transition-all flex items-center gap-1.5 md:gap-2 group">
                <Avatar className="h-8 w-8 md:h-9 md:w-9 border-2 border-transparent group-hover:border-primary/20 transition-all shadow-sm shrink-0">
                  <AvatarImage src={profile?.avatar_url || ""} />
                  <AvatarFallback className="bg-gradient-to-br from-primary to-primary-foreground text-white font-bold text-[10px] md:text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col items-start text-left mr-1">
                  <span className="text-sm font-bold text-foreground leading-none mb-1">{fullName}</span>
                  <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Super Admin</span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors hidden md:block shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[calc(100vw-2rem)] sm:w-64 p-2 rounded-2xl shadow-2xl border-border/40">
              <DropdownMenuLabel className="p-3">
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-bold text-foreground">{fullName}</p>
                  <p className="text-xs text-muted-foreground font-medium truncate">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="mx-2" />
              <DropdownMenuItem className="p-3 rounded-xl cursor-pointer focus:bg-primary/5 group">
                <User className="mr-3 h-4 w-4 text-muted-foreground group-focus:text-primary transition-colors" />
                <span className="font-medium">My Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="p-3 rounded-xl cursor-pointer focus:bg-primary/5 group">
                <Settings className="mr-3 h-4 w-4 text-muted-foreground group-focus:text-primary transition-colors" />
                <span className="font-medium">Account Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="p-3 rounded-xl cursor-pointer focus:bg-primary/5 group">
                <Shield className="mr-3 h-4 w-4 text-muted-foreground group-focus:text-primary transition-colors" />
                <span className="font-medium">Security</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="mx-2" />
              <DropdownMenuItem className="p-3 rounded-xl cursor-pointer focus:bg-primary/5 group">
                <HelpCircle className="mr-3 h-4 w-4 text-muted-foreground group-focus:text-primary transition-colors" />
                <span className="font-medium">Help Center</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="mx-2" />
              <DropdownMenuItem 
                onClick={() => signOut()} 
                className="p-3 rounded-xl cursor-pointer focus:bg-destructive/10 group text-destructive"
              >
                <LogOut className="mr-3 h-4 w-4" />
                <span className="font-bold">Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default AdminNavbar;
