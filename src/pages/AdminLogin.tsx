import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Mail, Lock, Eye, EyeOff, Shield, AlertTriangle, Loader2, ArrowRight } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import { motion } from "framer-motion";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const AdminLogin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin");
        if (data && data.length > 0) navigate("/admin", { replace: true });
      }
    };
    checkAdmin();
  }, [navigate]);

  useEffect(() => {
    const stored = localStorage.getItem("admin_lockout");
    if (stored) {
      const until = parseInt(stored);
      if (Date.now() < until) setLockoutUntil(until);
      else localStorage.removeItem("admin_lockout");
    }
    const storedAttempts = localStorage.getItem("admin_attempts");
    if (storedAttempts) setAttempts(parseInt(storedAttempts));
  }, []);

  const isLocked = lockoutUntil && Date.now() < lockoutUntil;
  const remainingMinutes = lockoutUntil ? Math.ceil((lockoutUntil - Date.now()) / 60000) : 0;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      localStorage.setItem("admin_attempts", String(newAttempts));

      if (newAttempts >= MAX_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_MINUTES * 60000;
        setLockoutUntil(until);
        localStorage.setItem("admin_lockout", String(until));
        localStorage.setItem("admin_attempts", "0");
        setAttempts(0);
        toast({ title: "Too many attempts", description: `Account locked for ${LOCKOUT_MINUTES} minutes.`, variant: "destructive" });
      } else {
        toast({ title: "Login failed", description: `Invalid credentials. ${MAX_ATTEMPTS - newAttempts} attempts remaining.`, variant: "destructive" });
      }
      setLoading(false);
      return;
    }

    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin");
    if (!roleData || roleData.length === 0) {
      await supabase.auth.signOut();
      toast({ title: "Access denied", description: "This account does not have admin privileges.", variant: "destructive" });
      setLoading(false);
      return;
    }

    localStorage.removeItem("admin_attempts");
    localStorage.removeItem("admin_lockout");
    setLoading(false);
    navigate("/admin", { replace: true });
  };

  return (
    <AuthLayout
      title="Admin Portal"
      subtitle="Authorized access only. Please sign in with your administrative credentials to manage the platform."
      illustration={
        <div className="relative aspect-square w-full max-w-md mx-auto">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 to-transparent rounded-3xl transform -rotate-3 blur-sm" />
          <div className="absolute inset-0 bg-card border border-border rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 text-center space-y-6">
            <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
              <Shield className="w-12 h-12" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">Secure Access</h3>
              <p className="text-muted-foreground">Advanced encryption and multi-role security management.</p>
            </div>
            <div className="flex gap-2">
               {[1,2,3].map(i => (
                 <div key={i} className="w-8 h-1.5 rounded-full bg-primary/20" />
               ))}
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {isLocked && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3 p-4 rounded-2xl bg-destructive/10 border border-destructive/20"
          >
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
            <div>
              <p className="text-sm font-semibold text-destructive">Account Locked</p>
              <p className="text-xs text-muted-foreground">Too many failed attempts. Try again in {remainingMinutes} min.</p>
            </div>
          </motion.div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-2"
          >
            <Label htmlFor="email">Admin Email</Label>
            <div className="relative group">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <Input
                id="email"
                type="email"
                placeholder="admin@biteright.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-11 bg-background/50 backdrop-blur-sm border-border/60 focus:border-primary/50 transition-all duration-300"
                required
                disabled={!!isLocked}
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-2"
          >
            <Label htmlFor="password">Password</Label>
            <div className="relative group">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-11 pr-11 bg-background/50 backdrop-blur-sm border-border/60 focus:border-primary/50 transition-all duration-300"
                required
                disabled={!!isLocked}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Button
              type="submit"
              disabled={loading || !!isLocked}
              className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-[0.98] transition-all duration-200"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                <>
                  Sign In as Admin
                  <ArrowRight className="ml-2 h-5 w-5" />
                </>
              )}
            </Button>
          </motion.div>
        </form>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center text-sm text-muted-foreground"
        >
          Not an admin?{" "}
          <button
            onClick={() => navigate("/login")}
            className="text-primary font-semibold hover:underline underline-offset-4 transition-all"
          >
            Customer Login
          </button>
        </motion.p>
      </div>
    </AuthLayout>
  );
};

export default AdminLogin;
