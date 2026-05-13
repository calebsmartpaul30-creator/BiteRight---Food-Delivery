import AdminLayout from "@/components/AdminLayout";
import { MessageSquare, Clock, Search, Filter } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

const AdminMessages = () => {
  return (
    <AdminLayout title="Messages & Support">
      <div className="h-[calc(100vh-200px)] flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-6"
        >
          <div className="w-24 h-24 rounded-[2.5rem] bg-primary/10 flex items-center justify-center mx-auto shadow-inner">
            <MessageSquare className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">Communication Hub</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              We're building a powerful messaging system to help you communicate with customers and drivers in real-time.
            </p>
          </div>
          <div className="flex flex-col gap-3">
             <div className="p-4 rounded-2xl bg-card border border-border/60 flex items-center justify-between text-left group hover:border-primary/30 transition-all cursor-default">
                <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-primary" />
                   <span className="text-xs font-bold">Direct Customer Chat</span>
                </div>
                <Badge variant="secondary" className="text-[10px] uppercase font-bold">Coming Q3</Badge>
             </div>
             <div className="p-4 rounded-2xl bg-card border border-border/60 flex items-center justify-between text-left group hover:border-primary/30 transition-all cursor-default">
                <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-blue-500" />
                   <span className="text-xs font-bold">Driver Dispatch Radio</span>
                </div>
                <Badge variant="secondary" className="text-[10px] uppercase font-bold">In Dev</Badge>
             </div>
          </div>
          <Button variant="outline" className="rounded-xl h-11 px-8 border-border/60">
             Get Notified on Launch
          </Button>
        </motion.div>
      </div>
    </AdminLayout>
  );
};

import { Badge } from "@/components/ui/badge";
export default AdminMessages;
