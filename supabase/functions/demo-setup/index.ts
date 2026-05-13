import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const { user_id, action } = body;

    if (action === "assign_role") {
      const { role } = body;
      if (!user_id || !role) {
        return new Response(JSON.stringify({ error: "Missing user_id or role" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: existing, error: fetchError } = await supabaseAdmin
        .from("user_roles").select("id").eq("user_id", user_id).eq("role", role).maybeSingle();
      
      if (fetchError) throw fetchError;

      if (!existing) {
        const { error: insertError } = await supabaseAdmin.from("user_roles").insert({ user_id, role });
        if (insertError) throw insertError;
      }
      
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "assign_admin") {
      const { data: existing, error: fetchError } = await supabaseAdmin
        .from("user_roles").select("id").eq("user_id", user_id).eq("role", "admin").maybeSingle();
      
      if (fetchError) throw fetchError;
      
      if (!existing) {
        const { error: insertError } = await supabaseAdmin.from("user_roles").insert({ user_id, role: "admin" });
        if (insertError) throw insertError;
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "create_demo_admin") {
      const email = "admin@smartcfood.app";
      const password = "Admin123!";

      // List users and find existing
      const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) throw listError;
      
      const existingUser = listData?.users?.find((u: any) => u.email === email);

      if (existingUser) {
        // Update password and confirm
        const { error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(existingUser.id, {
          password,
          email_confirm: true,
          user_metadata: { full_name: "Demo Admin" },
        });
        if (updateErr) throw updateErr;

        // Ensure admin role
        const { data: roleExists, error: roleFetchError } = await supabaseAdmin
          .from("user_roles").select("id").eq("user_id", existingUser.id).eq("role", "admin").maybeSingle();
        
        if (roleFetchError) throw roleFetchError;
        
        if (!roleExists) {
          const { error: roleInsertError } = await supabaseAdmin.from("user_roles").insert({ user_id: existingUser.id, role: "admin" });
          if (roleInsertError) throw roleInsertError;
        }
        return new Response(JSON.stringify({ success: true, user_id: existingUser.id }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Create new admin user
      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Demo Admin" },
      });

      if (createError) throw createError;

      if (newUser?.user) {
        await supabaseAdmin.from("user_roles").insert({ user_id: newUser.user.id, role: "admin" });
      }

      return new Response(JSON.stringify({ success: true, user_id: newUser?.user?.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "seed_demo_data") {
      const { data: existingRestaurants } = await supabaseAdmin.from("restaurants").select("id").limit(1);

      if (!existingRestaurants || existingRestaurants.length === 0) {
        const restaurants = [
          { name: "Mama Nkechi's Kitchen", cuisine: "Nigerian", rating: 4.9, featured: true, delivery_time: "25-35 min", image_url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400" },
          { name: "Suya Republic", cuisine: "Nigerian Grill", rating: 4.8, delivery_time: "20-30 min", image_url: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400" },
          { name: "Ofada House", cuisine: "Nigerian", rating: 4.7, delivery_time: "30-40 min", image_url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400" },
          { name: "Golden Wok", cuisine: "Chinese", rating: 4.6, delivery_time: "25-35 min", image_url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400" },
          { name: "Pepper Soup Joint", cuisine: "Nigerian", rating: 4.8, delivery_time: "15-25 min", image_url: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=400" },
          { name: "Rice & Spice", cuisine: "Nigerian", rating: 4.5, delivery_time: "20-30 min", image_url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400" },
          { name: "Dragon Palace", cuisine: "Chinese", rating: 4.7, delivery_time: "30-40 min", image_url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400" },
          { name: "Egusi Express", cuisine: "Nigerian", rating: 4.6, delivery_time: "20-30 min", image_url: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400" },
        ];

        const { data: insertedRestaurants } = await supabaseAdmin.from("restaurants").insert(restaurants).select("id, name");

        if (insertedRestaurants && insertedRestaurants.length > 0) {
          const menuItemTemplates = [
            { name: "Jollof Rice & Chicken", description: "Smoky tomato-infused rice with grilled chicken", price: 3500, category: "nigerian", image_url: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=300" },
            { name: "Egusi Soup & Pounded Yam", description: "Creamy melon seed soup with assorted meat", price: 4000, category: "soups", image_url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=300" },
            { name: "Suya Skewers", description: "Char-grilled seasoned beef with yaji spice", price: 2500, category: "grills", image_url: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=300" },
            { name: "Ofada Rice & Ayamase", description: "Unpolished rice with green pepper sauce", price: 3800, category: "nigerian" },
            { name: "Goat Pepper Soup", description: "Fiery broth with goat meat and African spices", price: 3000, category: "soups" },
            { name: "Fried Rice Special", description: "Wok-tossed rice with shrimp and vegetables", price: 3200, category: "rice" },
            { name: "Chinese Egg Fried Rice", description: "Classic fried rice with scrambled eggs and soy", price: 2800, category: "chinese" },
            { name: "Chicken Stir Fry", description: "Tender chicken with peppers in ginger-soy glaze", price: 3500, category: "chinese" },
            { name: "Plantain & Beans", description: "Sweet fried plantain with seasoned beans", price: 2000, category: "nigerian" },
            { name: "Moi Moi", description: "Steamed bean pudding with egg and fish", price: 1500, category: "nigerian" },
          ];

          const menuItems: any[] = [];
          for (const restaurant of insertedRestaurants) {
            const shuffled = [...menuItemTemplates].sort(() => Math.random() - 0.5);
            const count = 4 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i++) {
              menuItems.push({ ...shuffled[i], restaurant_id: restaurant.id, price: shuffled[i].price + Math.floor(Math.random() * 500) });
            }
          }
          await supabaseAdmin.from("menu_items").insert(menuItems);
        }
      }

      const { data: existingPromos } = await supabaseAdmin.from("promo_codes").select("id").limit(1);
      if (!existingPromos || existingPromos.length === 0) {
        await supabaseAdmin.from("promo_codes").insert([
          { code: "WELCOME10", discount_percent: 10, min_order: 2000, max_uses: 1000 },
          { code: "FREEDEL", discount_amount: 500, min_order: 3000, max_uses: 500 },
          { code: "NAIJA20", discount_percent: 20, min_order: 5000, max_uses: 200 },
        ]);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
