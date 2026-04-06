import { useState, useEffect } from "react";
import { useUser } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import axiosInstance from "@/lib/axiosinstance";

export default function UpgradeModal({ onClose }: { onClose: () => void }) {
  const { user, setUser } = useUser();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const plans = [
    { name: "Bronze", limit: "7 mins", price: 10 },
    { name: "Silver", limit: "10 mins", price: 50 },
    { name: "Gold", limit: "Unlimited", price: 100 },
  ];

  const handlePayment = async (plan: string, amount: number) => {
    if (!user) return toast.error("Please login first");
    
    setLoading(true);
    try {
      const orderRes = await axiosInstance.post("/subscription/orders", { plan });
      const order = orderRes.data.data;

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "mock_key_id",
        amount: order.amount,
        currency: order.currency,
        name: "YouTube Clone Premium",
        description: `Upgrade to ${plan}`,
        order_id: order.id,
        handler: async (response: any) => {
          try {
            const verifyRes = await axiosInstance.post("/subscription/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan,
              userId: user?.result?._id,
            });

            if (verifyRes.data.message === "Payment verified successfully") {
              toast.success(`Upgraded to ${plan} successfully!`);
              if (setUser) setUser({ ...user, result: { ...user.result, plan } });
              onClose();
            }
          } catch (err) {
            toast.error("Verification failed");
          }
        },
        prefill: {
          name: user?.result?.name,
          email: user?.result?.email,
        },
        theme: { color: "#FF0000" },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        toast.error(response.error.description);
      });
      rzp.open();
    } catch (error) {
      toast.error("Failed to initiate payment. Is backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80">
      <div className="bg-white dark:bg-[#1a1a1a] p-8 rounded-lg max-w-4xl w-full m-4">
        <h2 className="text-3xl font-bold mb-2">Watch Limit Reached!</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6 font-medium">
          You've reached your free preview limit. Upgrade your plan to continue watching.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {plans.map((p) => (
            <div key={p.name} className="border-2 border-transparent hover:border-red-500 bg-gray-50 dark:bg-zinc-900 p-8 rounded-2xl text-center flex flex-col justify-between transition-all duration-300 transform hover:-translate-y-1 shadow-lg">
              <div>
                <h3 className="text-2xl font-black mb-1 text-red-600 dark:text-red-500 uppercase tracking-wide">{p.name}</h3>
                <p className="text-lg text-gray-500 dark:text-gray-400 font-medium mb-6 flex items-center justify-center gap-2">
                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                  {p.limit} Watch Time
                </p>
                <div className="text-5xl font-extrabold my-8 text-black dark:text-white">
                  ₹{p.price}
                </div>
              </div>
              <Button disabled={loading} onClick={() => handlePayment(p.name, p.price)} className="w-full text-lg py-6 font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-md">
                Upgrade Now
              </Button>
            </div>
          ))}
        </div>

        <Button variant="ghost" onClick={onClose} className="w-full text-gray-500 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 font-semibold rounded-lg py-6">
          Not Now, I'll Skip For Now
        </Button>
      </div>
    </div>
  );
}
