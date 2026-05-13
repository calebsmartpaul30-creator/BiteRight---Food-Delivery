import { useState } from "react";
import { ArrowLeft, Plus, MapPin, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const mockAddresses = [
  { id: "1", label: "Home", address: "123 Main Street, Apt 4B" },
  { id: "2", label: "Work", address: "456 Business Ave, Suite 200" },
];

const MyAddresses = () => {
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState(mockAddresses);
  const [showAdd, setShowAdd] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newAddress, setNewAddress] = useState("");

  const handleAdd = () => {
    if (!newLabel.trim() || !newAddress.trim()) return;
    setAddresses([...addresses, { id: Date.now().toString(), label: newLabel, address: newAddress }]);
    setNewLabel("");
    setNewAddress("");
    setShowAdd(false);
  };

  const handleDelete = (id: string) => {
    setAddresses(addresses.filter((a) => a.id !== id));
  };

  return (
    <div className="min-h-screen pb-24">
      <div className="flex items-center gap-3 px-5 pt-6 safe-top">
        <button onClick={() => navigate(-1)} className="w-10 h-10 bg-card rounded-full flex items-center justify-center border border-border">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">My Addresses</h1>
      </div>

      <div className="px-5 mt-5 space-y-3">
        {addresses.map((addr) => (
          <div key={addr.id} className="flex items-center gap-4 p-4 bg-card rounded-xl shadow-card">
            <MapPin className="h-5 w-5 text-primary shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-foreground text-sm">{addr.label}</p>
              <p className="text-xs text-muted-foreground">{addr.address}</p>
            </div>
            <button onClick={() => handleDelete(addr.id)} className="text-muted-foreground hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}

        {showAdd ? (
          <div className="bg-card rounded-xl p-4 shadow-card space-y-3">
            <Input placeholder="Label (e.g. Home)" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} className="h-10 rounded-lg" />
            <Input placeholder="Full address" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} className="h-10 rounded-lg" />
            <div className="flex gap-2">
              <Button onClick={handleAdd} size="sm" className="rounded-lg">Save</Button>
              <Button onClick={() => setShowAdd(false)} size="sm" variant="outline" className="rounded-lg">Cancel</Button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowAdd(true)} className="w-full flex items-center justify-center gap-2 p-4 bg-card rounded-xl shadow-card text-primary font-medium text-sm border border-dashed border-primary/30">
            <Plus className="h-4 w-4" /> Add New Address
          </button>
        )}
      </div>
    </div>
  );
};

export default MyAddresses;
