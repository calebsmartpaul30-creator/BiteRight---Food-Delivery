import AdminLayout from "@/components/AdminLayout";
import { UserCog, Shield, Users, Lock, Key } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const AdminStaff = () => {
  return (
    <AdminLayout title="Staff Management">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <div className="bg-card p-8 rounded-3xl border border-border/60 shadow-soft flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                 <Shield className="w-8 h-8" />
              </div>
              <div>
                 <h3 className="text-lg font-bold">Role-Based Access</h3>
                 <p className="text-sm text-muted-foreground">Manage permissions for managers, dispatchers, and support staff.</p>
              </div>
           </div>
           <div className="bg-card p-8 rounded-3xl border border-border/60 shadow-soft flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                 <Users className="w-8 h-8" />
              </div>
              <div>
                 <h3 className="text-lg font-bold">Team Directory</h3>
                 <p className="text-sm text-muted-foreground">View and manage all administrative users in one central place.</p>
              </div>
           </div>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 shadow-soft p-16 text-center">
           <div className="w-24 h-24 rounded-[2.5rem] bg-muted/30 flex items-center justify-center mx-auto mb-6">
              <UserCog className="h-10 w-10 text-muted-foreground/40" />
           </div>
           <h2 className="text-2xl font-bold">Staff Portal Under Construction</h2>
           <p className="text-muted-foreground mt-2 max-w-md mx-auto">
              Our engineering team is finalizing the secure staff management system. Advanced audit logs and team collaboration tools are on the way.
           </p>
           <div className="mt-8 flex items-center justify-center gap-3">
              <Badge variant="outline" className="px-4 py-1.5 rounded-full border-border/60 text-xs font-bold text-muted-foreground">Audit Logs</Badge>
              <Badge variant="outline" className="px-4 py-1.5 rounded-full border-border/60 text-xs font-bold text-muted-foreground">Team Groups</Badge>
              <Badge variant="outline" className="px-4 py-1.5 rounded-full border-border/60 text-xs font-bold text-muted-foreground">Security Keys</Badge>
           </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminStaff;
