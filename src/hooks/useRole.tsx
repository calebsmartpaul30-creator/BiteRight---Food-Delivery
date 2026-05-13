import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

type AppRole = "customer" | "driver" | "admin";

export const useRole = () => {
  const { user, loading: authLoading } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }

    const fetchRoles = async () => {
      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id);
        
        if (error) throw error;
        setRoles((data || []).map((r: any) => r.role as AppRole));
      } catch (error) {
        console.error("Error fetching roles:", error);
        // Do NOT clear roles on error if we already have some, 
        // to avoid accidental redirects during background refreshes
        if (roles.length === 0) setRoles([]); 
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, [user, authLoading]);

  return {
    roles,
    loading,
    isAdmin: roles.includes("admin"),
    isDriver: roles.includes("driver"),
    isCustomer: roles.includes("customer"),
  };
};
