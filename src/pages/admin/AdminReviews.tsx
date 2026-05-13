import AdminLayout from "@/components/AdminLayout";
import { Star, MessageSquare, ThumbsUp, Filter, Search } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const AdminReviews = () => {
  return (
    <AdminLayout title="Reviews & Feedback">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="bg-card p-6 rounded-3xl border border-border/60 shadow-soft">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Avg. Rating</p>
              <div className="flex items-end gap-2">
                 <span className="text-4xl font-bold">4.8</span>
                 <div className="flex mb-1.5">
                    {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 fill-primary text-primary" />)}
                 </div>
              </div>
           </div>
           <div className="bg-card p-6 rounded-3xl border border-border/60 shadow-soft">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Response Rate</p>
              <span className="text-4xl font-bold">92%</span>
           </div>
           <div className="bg-card p-6 rounded-3xl border border-border/60 shadow-soft">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Total Reviews</p>
              <span className="text-4xl font-bold">1.2k</span>
           </div>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 shadow-soft p-12 text-center">
           <div className="w-20 h-20 rounded-[2rem] bg-muted/30 flex items-center justify-center mx-auto mb-6">
              <ThumbsUp className="h-8 w-8 text-muted-foreground/40" />
           </div>
           <h3 className="text-xl font-bold">Review Management</h3>
           <p className="text-muted-foreground text-sm mt-2 max-w-sm mx-auto">
              We're integrating a comprehensive review management system. Soon you'll be able to moderate and respond to feedback here.
           </p>
           <Badge className="mt-6 bg-primary/10 text-primary border-none font-bold px-4 py-1.5">Feature Launching Soon</Badge>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReviews;
