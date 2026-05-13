import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const ReviewPage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const restaurantId = params.get("restaurant");
  const orderId = params.get("order");
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: "Please select a rating", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "Not authenticated", variant: "destructive" });
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("reviews").insert({
      user_id: user.id,
      restaurant_id: restaurantId,
      order_id: orderId || null,
      rating,
      comment: comment.trim() || null,
    });

    setSubmitting(false);
    if (error) {
      toast({ title: "Failed to submit review", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Review submitted!", description: "Thank you for your feedback" });
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen pb-24">
      <div className="flex items-center gap-3 px-5 pt-6 safe-top">
        <button onClick={() => navigate(-1)} className="w-10 h-10 bg-card rounded-full flex items-center justify-center border border-border">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Leave a Review</h1>
      </div>

      <div className="px-5 mt-8 space-y-6">
        {/* Star rating */}
        <div className="text-center">
          <p className="text-sm font-semibold text-foreground mb-4">How was your experience?</p>
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="transition-transform hover:scale-110"
              >
                <Star
                  className={`h-10 w-10 ${
                    star <= (hoverRating || rating)
                      ? "fill-primary text-primary"
                      : "text-muted-foreground/30"
                  }`}
                />
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {rating === 0 ? "Tap to rate" : `${rating} star${rating > 1 ? "s" : ""}`}
          </p>
        </div>

        {/* Comment */}
        <div>
          <label className="text-sm font-semibold text-foreground mb-2 block">Your Review (Optional)</label>
          <Textarea
            placeholder="Tell us about your experience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="rounded-xl bg-card border-border min-h-[120px] resize-none"
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground mt-1 text-right">{comment.length}/500</p>
        </div>

        <Button onClick={handleSubmit} disabled={submitting || rating === 0} className="w-full h-12 rounded-xl text-base font-semibold">
          {submitting ? "Submitting..." : "Submit Review"}
        </Button>
      </div>
    </div>
  );
};

export default ReviewPage;
