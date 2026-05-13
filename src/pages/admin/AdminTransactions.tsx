import AdminLayout from "@/components/AdminLayout";
import { CreditCard, ArrowUpRight, ArrowDownRight, Wallet, Receipt, Filter } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const AdminTransactions = () => {
  return (
    <AdminLayout title="Transactions & Payouts">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
           <div className="bg-card p-5 rounded-2xl border border-border/60 shadow-soft">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Gross Volume</p>
              <p className="text-2xl font-bold mt-1">₦0.00</p>
           </div>
           <div className="bg-card p-5 rounded-2xl border border-border/60 shadow-soft">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Pending Payouts</p>
              <p className="text-2xl font-bold mt-1 text-amber-500">₦0.00</p>
           </div>
           <div className="bg-card p-5 rounded-2xl border border-border/60 shadow-soft">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Net Earnings</p>
              <p className="text-2xl font-bold mt-1 text-success">₦0.00</p>
           </div>
           <div className="bg-card p-5 rounded-2xl border border-border/60 shadow-soft">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Refunds</p>
              <p className="text-2xl font-bold mt-1 text-destructive">₦0.00</p>
           </div>
        </div>

        <div className="bg-card rounded-3xl border border-border/60 shadow-soft p-12 text-center">
           <div className="w-20 h-20 rounded-[2rem] bg-muted/30 flex items-center justify-center mx-auto mb-6 text-muted-foreground/30">
              <Receipt className="h-10 w-10" />
           </div>
           <h3 className="text-xl font-bold">Ledger & Reconciliation</h3>
           <p className="text-muted-foreground text-sm mt-2 max-w-sm mx-auto">
              Real-time transaction tracking and automated driver payout reconciliation is currently in beta.
           </p>
           <div className="mt-8 flex justify-center">
              <Badge className="bg-blue-500/10 text-blue-600 border-none font-bold px-4 py-1.5 flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                 Beta Integration Active
              </Badge>
           </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminTransactions;
