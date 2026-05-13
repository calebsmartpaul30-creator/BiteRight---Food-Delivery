import { ArrowLeft, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";

const notificationOptions = [
  { id: "orders", label: "Order Updates", description: "Get notified about your order status" },
  { id: "promos", label: "Promotions", description: "Receive deals and special offers" },
  { id: "new_restaurants", label: "New Restaurants", description: "Know when new restaurants join" },
  { id: "delivery", label: "Delivery Alerts", description: "Real-time delivery tracking updates" },
];

const Notifications = () => {
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    orders: true,
    promos: true,
    new_restaurants: false,
    delivery: true,
  });

  const toggle = (id: string) => {
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen pb-24">
      <div className="flex items-center gap-3 px-5 pt-6 safe-top">
        <button onClick={() => navigate(-1)} className="w-10 h-10 bg-card rounded-full flex items-center justify-center border border-border">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Notifications</h1>
      </div>

      <div className="px-5 mt-5">
        <div className="bg-card rounded-2xl shadow-card overflow-hidden">
          {notificationOptions.map(({ id, label, description }, i) => (
            <div
              key={id}
              className={`flex items-center justify-between px-5 py-4 ${
                i < notificationOptions.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{description}</p>
                </div>
              </div>
              <Switch checked={enabled[id]} onCheckedChange={() => toggle(id)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
