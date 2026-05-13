import { supabase } from "@/integrations/supabase/client";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface CreateOrderParams {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  deliveryAddress: string;
  paymentMethod: "cash_on_delivery" | "card" | "bank_transfer";
  restaurantId?: string;
  discount?: number;
  promoCodeId?: string;
  deliveryLat?: number;
  deliveryLng?: number;
}

export const createOrder = async (params: CreateOrderParams) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      restaurant_id: params.restaurantId || null,
      subtotal: params.subtotal,
      delivery_fee: params.deliveryFee,
      total: params.total,
      delivery_address: params.deliveryAddress,
      delivery_lat: params.deliveryLat || null,
      delivery_lng: params.deliveryLng || null,
      payment_method: params.paymentMethod,
      discount: params.discount || 0,
      promo_code_id: params.promoCodeId || null,
      status: "pending",
    })
    .select()
    .single();

  if (orderError) throw orderError;

  const orderItems = params.items.map((item) => ({
    order_id: order.id,
    name: item.name,
    price: item.price,
    quantity: item.quantity,
    image_url: item.image,
  }));

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(orderItems);

  if (itemsError) throw itemsError;

  // Create payment record
  await supabase.from("payments").insert({
    order_id: order.id,
    amount: params.total,
    method: params.paymentMethod,
    status: params.paymentMethod === "cash_on_delivery" ? "pending" : "processing",
  });

  return order;
};

export const getUserOrders = async () => {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (*)
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
};

export const getAdminStats = async () => {
  const { data: orders } = await supabase.from("orders").select("total, status");
  const { count: userCount } = await supabase.from("profiles").select("*", { count: "exact", head: true });
  const { count: restaurantCount } = await supabase.from("restaurants").select("*", { count: "exact", head: true });
  const { count: driverCount } = await supabase.from("drivers").select("*", { count: "exact", head: true });

  const totalOrders = orders?.length || 0;
  const totalRevenue = orders?.reduce((sum, o) => sum + (o.total || 0), 0) || 0;
  const deliveredOrders = orders?.filter((o) => o.status === "delivered").length || 0;

  return {
    totalOrders,
    totalRevenue,
    deliveredOrders,
    activeUsers: userCount || 0,
    activeRestaurants: restaurantCount || 0,
    activeDrivers: driverCount || 0,
  };
};
