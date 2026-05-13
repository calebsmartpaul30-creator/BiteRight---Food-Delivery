import { SidebarProvider } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/AdminSidebar";
import AdminNavbar from "@/components/AdminNavbar";
import { useRole } from "@/hooks/useRole";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  actions?: React.ReactNode;
}

const AdminLayout = ({ children, title, actions }: AdminLayoutProps) => {
  const { isAdmin, loading } = useRole();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-12 h-12 border-[3px] border-primary/20 rounded-full" />
          <div className="w-12 h-12 border-[3px] border-primary border-t-transparent rounded-full animate-spin absolute inset-0" />
        </div>
        <p className="text-sm text-muted-foreground font-medium animate-pulse">Initializing Dashboard...</p>
      </div>
    </div>
  );
  
  if (!isAdmin) return <Navigate to="/admin-login" replace />;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background selection:bg-primary/10 selection:text-primary">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <AdminNavbar title={title} actions={actions} />
          
          <motion.main
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
            className="flex-1 overflow-x-hidden p-4 md:p-8 relative"
          >
            {/* Ambient Background Glows */}
            <div className="absolute top-0 right-0 -z-10 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px] pointer-events-none" />
            
            <div className="max-w-7xl mx-auto w-full">
              {children}
            </div>
          </motion.main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminLayout;
