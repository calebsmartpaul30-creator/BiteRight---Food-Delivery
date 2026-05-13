// Shared types derived from Supabase schema — replaces mockData types

export interface Category {
  id: string;
  name: string;
  emoji: string;
}

export interface Restaurant {
  id: string;
  name: string;
  image_url: string | null;
  rating: number | null;
  delivery_time: string | null;
  cuisine: string | null;
  featured: boolean | null;
  lat: number | null;
  lng: number | null;
  is_active: boolean | null;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string | null;
  restaurant_id: string;
  is_available: boolean | null;
}

export interface Order {
  id: string;
  user_id: string;
  restaurant_id: string | null;
  status: "pending" | "confirmed" | "preparing" | "ready_for_pickup" | "out_for_delivery" | "delivered" | "cancelled";
  total: number;
  subtotal: number;
  delivery_fee: number;
  delivery_address: string | null;
  payment_method: "cash_on_delivery" | "card" | "bank_transfer" | null;
  created_at: string;
  updated_at: string;
  driver_id: string | null;
  out_for_delivery_at: string | null;
  estimated_delivery_duration: number | null; // in minutes
  delivery_end_time: string | null;
}

export const categories: Category[] = [
  { id: "all", name: "All", emoji: "🍽️" },
  { id: "nigerian", name: "Nigerian", emoji: "🇳🇬" },
  { id: "rice", name: "Rice", emoji: "🍚" },
  { id: "grills", name: "Grills", emoji: "🔥" },
  { id: "soups", name: "Soups", emoji: "🍲" },
  { id: "chinese", name: "Chinese", emoji: "🥡" },
];
