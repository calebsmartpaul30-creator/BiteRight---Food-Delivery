import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { useTheme } from "@/hooks/useTheme";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { User, MapPin, CreditCard, Bell, HelpCircle, LogOut, ChevronRight, ClipboardList, Moon, Sun, Shield } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const profileOptions = [
  { icon: ClipboardList, label: "Order History", path: "/order-history" },
  { icon: MapPin, label: "My Addresses", path: "/addresses" },
  { icon: CreditCard, label: "Payment Methods", path: "/payment-methods" },
  { icon: Bell, label: "Notifications", path: "/notifications" },
  { icon: HelpCircle, label: "Help & Support", path: "/help" },
];

const Profile = () => {
  const { user, signOut } = useAuth();
  const { isAdmin, isDriver } = useRole();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const displayName = user?.user_metadata?.full_name || "User";
  const email = user?.email || "";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="min-h-screen pb-32 bg-background relative">
      <div className="max-w-4xl mx-auto">
        <div className="px-5 pt-4 mb-10">
          <h1 className="text-3xl font-black text-foreground tracking-tight">Your Profile</h1>
          <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest mt-1">Manage your account & settings</p>
        </div>

        <div className="px-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-[2.5rem] p-8 md:p-10 shadow-premium border border-border/60 backdrop-blur-md flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-primary/10 transition-colors" />
            <div className="relative">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-[2rem] bg-gradient-primary flex items-center justify-center shadow-glow">
                <span className="text-3xl md:text-4xl font-black text-white">{initials}</span>
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-success border-4 border-card rounded-2xl flex items-center justify-center shadow-lg">
                <Shield className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="flex-1 text-center md:text-left pt-2">
              <h2 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">{displayName}</h2>
              <p className="text-base text-muted-foreground font-medium mt-1">{email}</p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-6">
                <button className="px-5 py-2.5 rounded-xl bg-muted text-foreground text-xs font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-sm">
                  Edit Profile
                </button>
                <button className="px-5 py-2.5 rounded-xl bg-muted text-foreground text-xs font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-sm">
                  Settings
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="px-5 mt-10 space-y-4">
          <div className="bg-card rounded-[2.5rem] shadow-premium border border-border/60 overflow-hidden">
            <div className="px-8 py-6 border-b border-border/40">
              <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em]">Personal Dashboard</h3>
            </div>
            {profileOptions.map(({ icon: Icon, label, path }, i) => (
              <motion.button
                key={label}
                whileHover={{ x: 4, backgroundColor: "hsl(var(--muted)/0.3)" }}
                onClick={() => navigate(path)}
                className={`w-full flex items-center gap-5 px-8 py-6 text-foreground transition-all text-left ${
                  i < profileOptions.length - 1 ? "border-b border-border/40" : ""
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary shrink-0 group-hover:scale-110 transition-transform">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="flex-1 text-base font-black tracking-tight">{label}</span>
                <ChevronRight className="h-5 w-5 text-muted-foreground/30" />
              </motion.button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Dark mode toggle */}
            <div className="bg-card rounded-[2rem] shadow-premium border border-border/60 px-8 py-6 flex items-center justify-between group">
              <div className="flex items-center gap-5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${theme === "dark" ? "bg-amber-400/10 text-amber-400" : "bg-primary/5 text-primary"}`}>
                  {theme === "dark" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                </div>
                <span className="text-base font-black tracking-tight text-foreground">Dark Theme</span>
              </div>
              <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} className="data-[state=checked]:bg-primary" />
            </div>

            {/* Admin panel link */}
            {isAdmin && (
              <motion.button
                whileHover={{ y: -2 }}
                onClick={() => navigate("/admin")}
                className="bg-card rounded-[2rem] shadow-premium border border-border/60 px-8 py-6 flex items-center justify-between group hover:border-primary/40 transition-all"
              >
                <div className="flex items-center gap-5">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-glow">
                    <Shield className="h-5 w-5" />
                  </div>
                  <span className="text-base font-black tracking-tight text-foreground">Management</span>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground/30" />
              </motion.button>
            )}

            {/* Rider Dashboard link */}
            {isDriver && (
              <motion.button
                whileHover={{ y: -2 }}
                onClick={() => navigate("/rider")}
                className="bg-card rounded-[2rem] shadow-premium border border-border/60 px-8 py-6 flex items-center justify-between group hover:border-primary/40 transition-all"
              >
                <div className="flex items-center gap-5">
                  <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-glow">
                    <Bike className="h-5 w-5" />
                  </div>
                  <span className="text-base font-black tracking-tight text-foreground">Rider Hub</span>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground/30" />
              </motion.button>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-4 px-8 py-6 bg-destructive/5 rounded-[2rem] border border-destructive/20 text-destructive hover:bg-destructive hover:text-white transition-all shadow-sm group"
          >
            <LogOut className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
            <span className="text-base font-black uppercase tracking-widest">Sign Out Securely</span>
          </motion.button>
        </div>

        <div className="px-5 mt-12 mb-10 text-center">
          <p className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-[0.3em]">
            BiteRight Elite v2.4.0 • Secured by Supabase
          </p>
        </div>
      </div>
    </div>
  );
};

export default Profile;
