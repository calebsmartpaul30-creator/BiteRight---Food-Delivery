import { useRole } from "@/hooks/useRole";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";

interface RiderLayoutProps {
  children: React.ReactNode;
}

const RiderLayout = ({ children }: RiderLayoutProps) => {
  const { isDriver, loading } = useRole();
  const { user } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-12 h-12 border-[3px] border-primary/20 rounded-full" />
          <div className="w-12 h-12 border-[3px] border-primary border-t-transparent rounded-full animate-spin absolute inset-0" />
        </div>
        <p className="text-sm text-muted-foreground font-medium animate-pulse">Initializing Rider App...</p>
      </div>
    </div>
  );
  
  if (!user) return <Navigate to="/login" replace />;
  if (!isDriver) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col w-full bg-[#F8F9FB] selection:bg-primary/10 selection:text-primary">
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="flex-1 flex flex-col pb-24"
      >
        {children}
      </motion.main>
    </div>
  );
};

export default RiderLayout;
