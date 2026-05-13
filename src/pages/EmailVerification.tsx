import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import { motion } from "framer-motion";

const EmailVerification = () => {
  const navigate = useNavigate();

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="We've sent a verification link to your email address. Please click the link to verify your account."
    >
      <div className="space-y-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-24 h-24 rounded-full bg-primary/10 mx-auto flex items-center justify-center text-primary shadow-inner"
        >
          <CheckCircle2 className="w-12 h-12" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-2"
        >
          <h3 className="text-xl font-bold text-foreground">Awaiting Verification</h3>
          <p className="text-muted-foreground">
            Please check your inbox (and spam folder) for a message from BiteRight. 
            Once verified, you'll be able to access all features.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="pt-4 space-y-4"
        >
          <Button
            onClick={() => navigate("/login")}
            className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20"
          >
            Back to Login
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          
          <p className="text-sm text-muted-foreground">
            Didn't receive the email?{" "}
            <button className="text-primary font-medium hover:underline underline-offset-4">
              Resend verification
            </button>
          </p>
        </motion.div>
      </div>
    </AuthLayout>
  );
};

export default EmailVerification;
