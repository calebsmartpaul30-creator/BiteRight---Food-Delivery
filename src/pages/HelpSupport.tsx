import { ArrowLeft, Mail, MessageCircle, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";

const helpItems = [
  { icon: MessageCircle, label: "Live Chat", description: "Chat with our support team", action: "chat" },
  { icon: Mail, label: "Email Us", description: "support@smartcfood.com", action: "email" },
  { icon: FileText, label: "FAQ", description: "Frequently asked questions", action: "faq" },
];

const faqList = [
  { q: "How do I track my order?", a: "Go to your orders page to see real-time tracking for active deliveries." },
  { q: "Can I cancel an order?", a: "You can cancel within 2 minutes of placing. After that, contact support." },
  { q: "What payment methods are accepted?", a: "We accept Visa, Mastercard, and mobile wallets." },
  { q: "How do refunds work?", a: "Refunds are processed within 3-5 business days to your original payment method." },
];

const HelpSupport = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pb-24">
      <div className="flex items-center gap-3 px-5 pt-6 safe-top">
        <button onClick={() => navigate(-1)} className="w-10 h-10 bg-card rounded-full flex items-center justify-center border border-border">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Help & Support</h1>
      </div>

      {/* Contact options */}
      <div className="px-5 mt-5 space-y-3">
        {helpItems.map(({ icon: Icon, label, description }) => (
          <button key={label} className="w-full flex items-center gap-4 p-4 bg-card rounded-xl shadow-card text-left hover:bg-muted/50 transition-colors">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground text-sm">{label}</p>
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
          </button>
        ))}
      </div>

      {/* FAQ */}
      <div className="px-5 mt-6">
        <h3 className="text-base font-semibold text-foreground mb-3">FAQ</h3>
        <div className="space-y-3">
          {faqList.map(({ q, a }) => (
            <div key={q} className="bg-card rounded-xl p-4 shadow-card">
              <p className="font-medium text-foreground text-sm">{q}</p>
              <p className="text-xs text-muted-foreground mt-1">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;
