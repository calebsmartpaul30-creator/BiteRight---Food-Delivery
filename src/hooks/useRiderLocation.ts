import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

// Lagos Default Center
const restaurantPos: [number, number] = [6.5244, 3.3792];

export const useRiderLocation = (userId: string | undefined, isActive: boolean = false, destination?: [number, number]) => {
  useEffect(() => {
    if (!userId || !isActive || !destination) return;

    let currentLat = restaurantPos[0];
    let currentLng = restaurantPos[1];
    
    const targetLat = destination[0];
    const targetLng = destination[1];

    const steps = 100;
    const intervalTime = 5000; // 5 seconds
    
    const latStep = (targetLat - currentLat) / steps;
    const lngStep = (targetLng - currentLng) / steps;
    
    let stepCount = 0;

    const interval = setInterval(async () => {
      if (stepCount >= steps) {
        clearInterval(interval);
        return;
      }

      currentLat += latStep;
      currentLng += lngStep;
      stepCount++;

      // Update driver location in DB
      await supabase
        .from("drivers")
        .update({
          current_lat: currentLat,
          current_lng: currentLng,
        })
        .eq("user_id", userId);

    }, intervalTime);

    return () => clearInterval(interval);
  }, [userId, isActive, destination]);
};
