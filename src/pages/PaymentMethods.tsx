import { useState } from "react";
import { ArrowLeft, Plus, CreditCard, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const mockCards = [
  { id: "1", label: "Visa ending 4242", last4: "4242" },
  { id: "2", label: "Mastercard ending 8888", last4: "8888" },
];

const PaymentMethods = () => {
  const navigate = useNavigate();
  const [cards, setCards] = useState(mockCards);
  const [showAdd, setShowAdd] = useState(false);
  const [newCard, setNewCard] = useState("");

  const handleAdd = () => {
    if (!newCard.trim() || newCard.length < 4) return;
    const last4 = newCard.slice(-4);
    setCards([...cards, { id: Date.now().toString(), label: `Card ending ${last4}`, last4 }]);
    setNewCard("");
    setShowAdd(false);
  };

  return (
    <div className="min-h-screen pb-24">
      <div className="flex items-center gap-3 px-5 pt-6 safe-top">
        <button onClick={() => navigate(-1)} className="w-10 h-10 bg-card rounded-full flex items-center justify-center border border-border">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Payment Methods</h1>
      </div>

      <div className="px-5 mt-5 space-y-3">
        {cards.map((card) => (
          <div key={card.id} className="flex items-center gap-4 p-4 bg-card rounded-xl shadow-card">
            <CreditCard className="h-5 w-5 text-primary shrink-0" />
            <p className="flex-1 font-medium text-foreground text-sm">{card.label}</p>
            <button onClick={() => setCards(cards.filter((c) => c.id !== card.id))} className="text-muted-foreground hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}

        {showAdd ? (
          <div className="bg-card rounded-xl p-4 shadow-card space-y-3">
            <Input placeholder="Card number" value={newCard} onChange={(e) => setNewCard(e.target.value.replace(/\D/g, "").slice(0, 16))} className="h-10 rounded-lg" maxLength={16} />
            <div className="flex gap-2">
              <Button onClick={handleAdd} size="sm" className="rounded-lg">Save</Button>
              <Button onClick={() => setShowAdd(false)} size="sm" variant="outline" className="rounded-lg">Cancel</Button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowAdd(true)} className="w-full flex items-center justify-center gap-2 p-4 bg-card rounded-xl shadow-card text-primary font-medium text-sm border border-dashed border-primary/30">
            <Plus className="h-4 w-4" /> Add New Card
          </button>
        )}
      </div>
    </div>
  );
};

export default PaymentMethods;
