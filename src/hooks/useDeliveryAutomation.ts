import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef } from "react";

export const useDeliveryAutomation = (orders: any[] = []) => {
  const { toast } = useToast();
  const automatedRefs = useRef<Set<string>>(new Set());

  // Stages definition
  const STAGES = [
    { status: "confirmed", delay: 0 },
    { status: "preparing", delay: 5 / 30 },
    { status: "ready_for_pickup", delay: 15 / 30 },
    { status: "out_for_delivery", delay: 20 / 30 },
    { status: "delivered", delay: 1 },
  ];

  const startOrderAutomation = async (orderId: string, durationMinutes: number = 30) => {
    if (automatedRefs.current.has(orderId)) return;
    
    try {
      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + durationMinutes * 60000);

      // Record start time using updated_at for demo purposes
      const { error: initialError } = await supabase
        .from("orders")
        .update({
          status: "confirmed",
          updated_at: startTime.toISOString(),
          // Note: estimated_delivery_duration and delivery_end_time are not in schema
        })
        .eq("id", orderId);

      if (initialError) throw initialError;

      automatedRefs.current.add(orderId);
      
      // Real-time Notification for User
      toast({
        title: "Order Accepted! 🚀",
        description: "Your order has been accepted and will be delivered within 30 minutes.",
        duration: 5000,
      });

      scheduleNextStages(orderId, startTime, durationMinutes);
    } catch (error: any) {
      toast({
        title: "Automation Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const scheduleNextStages = (orderId: string, startTime: Date, durationMinutes: number) => {
    STAGES.forEach((stage) => {
      if (stage.delay === 0) return;

      const targetTime = startTime.getTime() + (stage.delay * durationMinutes * 60000);
      const now = new Date().getTime();
      const delayMs = targetTime - now;

      if (delayMs > 0) {
        setTimeout(async () => {
          // Re-fetch order to check if a driver was assigned manually
          const { data: currentOrder } = await supabase.from("orders").select("driver_id").eq("id", orderId).single();
          
          if (currentOrder?.driver_id) {
             console.log(`Order ${orderId} has a driver assigned. Stopping automation.`);
             return;
          }

          const { error } = await supabase
            .from("orders")
            .update({ status: stage.status as any })
            .eq("id", orderId);

          if (!error) {
            console.log(`Order ${orderId} progressed to ${stage.status}`);
            
            // Stage-specific notifications
            const messages: Record<string, string> = {
              preparing: "The chef is cooking your meal! 🍳",
              ready_for_pickup: "Your order is packed and ready! 🥡",
              out_for_delivery: "Your courier is on the way! 🚲",
              delivered: "Order delivered! Enjoy your meal! 🎉",
            };

            if (messages[stage.status]) {
              toast({
                title: "Order Update",
                description: messages[stage.status],
                duration: 4000,
              });
            }
          }
        }, delayMs);
      }
    });
  };

  // Auto-resume automation for active orders if the admin dashboard is open
  useEffect(() => {
    if (!orders || orders.length === 0) return;

    orders.forEach(order => {
      const isAutoStatus = ["confirmed", "preparing", "ready_for_pickup", "out_for_delivery"].includes(order.status);
      if (isAutoStatus && !automatedRefs.current.has(order.id) && order.updated_at) {
        const startTime = new Date(order.updated_at);
        const duration = order.estimated_delivery_duration || 30;
        
        // Only resume if it was started recently (within the duration)
        const elapsedMinutes = (new Date().getTime() - startTime.getTime()) / 60000;
        if (elapsedMinutes < duration) {
          automatedRefs.current.add(order.id);
          scheduleNextStages(order.id, startTime, duration);
        }
      }
    });
  }, [orders]);

  return { startOrderAutomation };
};
