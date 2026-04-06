import { useEffect, useState } from "react";
import { useUser } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Download, AlertCircle } from "lucide-react";

export default function DownloadsPage() {
  const { user } = useUser();
  const [downloads, setDownloads] = useState([]);

  useEffect(() => {
    // Here we'd fetch actual user downloads from the backend if stored
  }, [user]);

  if (!user) {
    return <div className="p-8 text-center text-red-500">Please login to view downloads</div>;
  }

  return (
    <div className="p-8 w-full min-h-screen">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Download className="w-6 h-6" /> Your Downloads
      </h1>

      <div className="bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200 p-4 rounded-lg flex items-start gap-4 mb-8">
        <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
        <div>
          <h2 className="font-semibold text-lg">Download Limits</h2>
          <p className="mt-1 opacity-90">
            Free plan users are limited to 1 download per day. Upgrade to Premium for unlimited downloads!
          </p>
          <div className="mt-2 font-bold">
            Current Plan: <span className="uppercase bg-white/20 px-2 py-1 rounded text-sm">{user?.result?.plan || 'Free'}</span>
          </div>
        </div>
      </div>

      {downloads.length === 0 ? (
        <div className="text-center text-gray-500 mt-20">
          <p className="text-xl">You have no downloaded videos yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Map downloaded videos here */}
        </div>
      )}
    </div>
  );
}
