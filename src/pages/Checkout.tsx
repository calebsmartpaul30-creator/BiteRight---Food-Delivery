import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, CreditCard, MapPin, CheckCircle, Wallet, Banknote, Tag, Sparkles } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";
import { useGeolocation, calculateDeliveryFee } from "@/hooks/useGeolocation";
import { createOrder } from "@/services/orderService";
import { supabase } from "@/integrations/supabase/client";

type PaymentMethod = "cash_on_delivery" | "card" | "bank_transfer";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const { toast } = useToast();
  const { latitude, longitude } = useGeolocation();
  const [step, setStep] = useState<"details" | "payment" | "success">("details");
  const [address, setAddress] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash_on_delivery");
  const [promoCode, setPromoCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoApplied, setPromoApplied] = useState(false);

  const deliveryFee = latitude && longitude ? calculateDeliveryFee(5) : 500;
  const total = totalPrice + deliveryFee - discount;

  if (items.length === 0 && step !== "success") {
    navigate("/cart", { replace: true });
    return null;
  }

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    const { data } = await supabase.from("promo_codes").select("*").eq("code", promoCode.toUpperCase()).eq("is_active", true).single();
    if (!data) return toast({ title: "Invalid promo code", variant: "destructive" });
    if (totalPrice < (data.min_order || 0))
      return toast({ title: "Minimum order not met", description: `Minimum ₦${data.min_order} required`, variant: "destructive" });
    const amt = data.discount_percent ? Math.round(totalPrice * data.discount_percent / 100) : data.discount_amount || 0;
    setDiscount(amt);
    setPromoApplied(true);
    toast({ title: "Promo applied!", description: `You saved ${formatPrice(amt)}` });
  };

  const handlePlaceOrder = () => {
    if (!address.trim()) return toast({ title: "Address required", variant: "destructive" });
    if (paymentMethod === "card") setStep("payment");
    else handleFinalizeOrder();
  };

  const handleFinalizeOrder = async () => {
    setProcessing(true);
    try {
      await createOrder({
        items: items.map((i) => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity, image: i.image_url || "" })),
        subtotal: totalPrice, deliveryFee, total,
        deliveryAddress: address, paymentMethod, discount,
        deliveryLat: latitude || undefined, deliveryLng: longitude || undefined,
      });
      clearCart();
      setStep("success");
    } catch (err: any) {
      toast({ title: "Order failed", description: err.message, variant: "destructive" });
    } finally { setProcessing(false); }
  };

  const handlePay = async () => {
    if (!cardNumber || !expiry || !cvv) return toast({ title: "Card details required", variant: "destructive" });
    await handleFinalizeOrder();
  };

  if (step === "success") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-mesh opacity-50" />
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="relative w-24 h-24 rounded-full bg-gradient-primary flex items-center justify-center mb-6 shadow-glow"
        >
          <CheckCircle className="h-12 w-12 text-white" strokeWidth={2.5} />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="relative text-center">
          <h1 className="text-2xl font-bold text-foreground">Order Placed! 🎉</h1>
          <p className="text-muted-foreground text-sm mt-2 max-w-xs">Your order is being prepared. Track it in real-time.</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="relative mt-8 flex flex-col gap-3 w-full max-w-xs">
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/order-tracking", { replace: true })}
            className="bg-gradient-primary text-white px-8 py-3 rounded-xl font-bold shadow-glow"
          >
            Track My Order
          </motion.button>
          <button
            onClick={() => navigate("/", { replace: true })}
            className="border border-border bg-card text-foreground px-8 py-3 rounded-xl font-semibold hover:bg-muted transition-colors"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 relative bg-background">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 px-5 pt-4">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }} 
            onClick={() => (step === "payment" ? setStep("details") : navigate(-1))} 
            className="w-10 h-10 md:w-12 md:h-12 glass rounded-full flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="h-5 w-5 md:h-6 md:w-6 text-foreground" />
          </motion.button>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">
              {step === "details" ? "Checkout" : "Secure Payment"}
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground font-medium uppercase tracking-[0.2em]">
              Step {step === "details" ? "1" : "2"} of 2
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === "details" && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -20 }}
              className="px-5 mt-8 space-y-8"
            >
              <section>
                <label className="text-xs font-black text-foreground mb-3 flex items-center gap-2 uppercase tracking-[0.15em]">
                  <MapPin className="h-4 w-4 text-primary" /> Delivery Destination
                </label>
                <Input 
                  placeholder="Street address, Apartment, Suite..." 
                  value={address} 
                  onChange={(e) => setAddress(e.target.value)} 
                  className="h-14 rounded-2xl bg-card border-border/60 focus-visible:ring-primary/30 text-base font-medium shadow-soft" 
                />
              </section>

              <section>
                <label className="text-xs font-black text-foreground mb-4 block uppercase tracking-[0.15em]">Select Payment Method</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {([
                    { value: "cash_on_delivery" as const, label: "Cash", sub: "On delivery", icon: Banknote },
                    { value: "card" as const, label: "Card", sub: "Pay online", icon: CreditCard },
                    { value: "bank_transfer" as const, label: "Transfer", sub: "Direct pay", icon: Wallet },
                  ]).map(({ value, label, sub, icon: Icon }) => (
                    <motion.button
                      key={value}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setPaymentMethod(value)}
                      className={`flex md:flex-col items-center gap-4 p-5 rounded-[2rem] border-2 transition-all text-left md:text-center ${
                        paymentMethod === value 
                          ? "border-primary bg-primary/5 shadow-glow" 
                          : "border-border/60 bg-card hover:border-primary/30"
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${paymentMethod === value ? "bg-gradient-primary text-white" : "bg-muted text-muted-foreground"}`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <div>
                        <p className={`text-base font-black ${paymentMethod === value ? "text-foreground" : "text-foreground/80"}`}>{label}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{sub}</p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </section>

              <section>
                <label className="text-xs font-black text-foreground mb-3 flex items-center gap-2 uppercase tracking-[0.15em]">
                  <Tag className="h-4 w-4 text-primary" /> Exclusive Promo
                </label>
                <div className="flex gap-3">
                  <Input 
                    placeholder="Enter code" 
                    value={promoCode} 
                    onChange={(e) => setPromoCode(e.target.value)} 
                    className="h-14 rounded-2xl bg-card border-border/60 flex-1 text-base font-medium shadow-soft uppercase" 
                    disabled={promoApplied} 
                  />
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleApplyPromo}
                    disabled={promoApplied}
                    className={`h-14 px-8 rounded-2xl font-black text-sm border transition-all ${
                      promoApplied 
                        ? "bg-success/10 text-success border-success/30" 
                        : "bg-card border-border/60 hover:border-primary shadow-soft"
                    }`}
                  >
                    {promoApplied ? "Applied ✓" : "Apply"}
                  </motion.button>
                </div>
              </section>

              <div className="bg-card rounded-[2.5rem] p-6 md:p-8 border border-border/60 shadow-premium space-y-4">
                <h3 className="text-sm font-black text-foreground uppercase tracking-[0.2em] mb-4">Order Breakdown</h3>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm md:text-base">
                      <span className="text-muted-foreground font-medium">{item.name} × {item.quantity}</span>
                      <span className="font-bold text-foreground">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border/60 pt-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground font-medium">Logistics & Handling</span>
                    <span className="font-bold text-foreground">{formatPrice(deliveryFee)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-success font-black flex items-center gap-2">
                        <Sparkles className="h-4 w-4" /> PROMO SAVINGS
                      </span>
                      <span className="font-black text-success">-{formatPrice(discount)}</span>
                    </div>
                  )}
                </div>
                <div className="border-t border-border/60 pt-6 flex justify-between items-center">
                  <div>
                    <span className="font-black text-foreground text-lg uppercase tracking-widest leading-none">Total Payable</span>
                    <p className="text-[10px] text-muted-foreground font-bold mt-1 uppercase tracking-wider">All taxes included</p>
                  </div>
                  <span className="font-black text-3xl text-primary tracking-tighter">{formatPrice(total)}</span>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }} 
                whileTap={{ scale: 0.98 }}
                onClick={handlePlaceOrder}
                disabled={processing}
                className="w-full h-16 rounded-[2rem] bg-gradient-primary text-white font-black text-lg shadow-[0_20px_50px_-10px_rgba(200,65,44,0.4)] disabled:opacity-60 flex items-center justify-center gap-3"
              >
                {processing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing...</span>
                  </div>
                ) : (
                  <>
                    {paymentMethod === "card" ? "Continue to Payment" : `Confirm Order • ${formatPrice(total)}`}
                    <ArrowRight className="w-6 h-6" />
                  </>
                )}
              </motion.button>
            </motion.div>
          )}

          {step === "payment" && (
            <motion.div
              key="payment"
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -20 }}
              className="px-5 mt-8 space-y-8"
            >
              <section>
                <label className="text-xs font-black text-foreground mb-4 flex items-center gap-2 uppercase tracking-[0.15em]">
                  <CreditCard className="h-4 w-4 text-primary" /> Card Information
                </label>
                <div className="space-y-4">
                  <Input 
                    placeholder="0000 0000 0000 0000" 
                    value={cardNumber} 
                    onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, "").slice(0, 16))} 
                    className="h-14 rounded-2xl bg-card border-border/60 text-lg font-bold tracking-widest shadow-soft" 
                    maxLength={16} 
                  />
                  <div className="flex gap-4">
                    <Input 
                      placeholder="MM / YY" 
                      value={expiry} 
                      onChange={(e) => setExpiry(e.target.value.slice(0, 5))} 
                      className="h-14 rounded-2xl bg-card border-border/60 flex-1 text-center font-bold shadow-soft" 
                      maxLength={5} 
                    />
                    <Input 
                      placeholder="CVV" 
                      value={cvv} 
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} 
                      className="h-14 rounded-2xl bg-card border-border/60 w-32 text-center font-bold shadow-soft" 
                      maxLength={4} 
                      type="password" 
                    />
                  </div>
                </div>
              </section>

              <div className="bg-gradient-primary rounded-[2.5rem] p-8 text-white shadow-glow relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
                <div className="relative flex justify-between items-center">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.2em] opacity-70 mb-1">Payment Amount</p>
                    <p className="text-4xl font-black tracking-tighter">{formatPrice(total)}</p>
                  </div>
                  <CreditCard className="w-12 h-12 opacity-20" strokeWidth={1.5} />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }} 
                whileTap={{ scale: 0.98 }}
                onClick={handlePay} 
                disabled={processing}
                className="w-full h-16 rounded-[2rem] bg-gradient-primary text-white font-black text-lg shadow-[0_20px_50px_-10px_rgba(200,65,44,0.4)] disabled:opacity-60"
              >
                {processing ? "Securing Transaction..." : `Pay Now • ${formatPrice(total)}`}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Checkout;
