"use client";

import { useRef, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useUser } from "@/lib/AuthContext";
import UpgradeModal from "./UpgradeModal";

interface VideoPlayerProps {
  video: {
    _id: string;
    videotitle: string;
    filepath: string;
  };
  nextVideoId?: string;
}

export default function VideoPlayer({ video, nextVideoId }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const router = useRouter();
  const { user } = useUser();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const taps = useRef({ count: 0, timer: null as any, lastTime: 0 });

  const planLimits = {
    Free: 5 * 60,
    Bronze: 7 * 60,
    Silver: 10 * 60,
    Gold: Infinity,
    Premium: Infinity
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const plan = user?.result?.plan || "Free";
    const limit = planLimits[plan as keyof typeof planLimits] || 300;
    
    if (videoRef.current.currentTime >= limit) {
      videoRef.current.pause();
      if (!showUpgradeModal) setShowUpgradeModal(true);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    const now = Date.now();
    
    let zone = "center";
    if (x < width / 3) zone = "left";
    else if (x > (2 * width) / 3) zone = "right";

    if (now - taps.current.lastTime < 300) {
      taps.current.count += 1;
    } else {
      taps.current.count = 1;
    }
    taps.current.lastTime = now;

    if (taps.current.timer) clearTimeout(taps.current.timer);

    taps.current.timer = setTimeout(() => {
      const { count } = taps.current;
      taps.current.count = 0; 
      const v = videoRef.current;
      if (!v) return;

      if (count === 1 && zone === "center") {
        if (v.paused) v.play();
        else v.pause();
      } else if (count === 2) {
        if (zone === "right") v.currentTime += 10;
        else if (zone === "left") v.currentTime -= 10;
      } else if (count === 3) {
        if (zone === "center" && nextVideoId) {
          router.push(`/watch/${nextVideoId}`);
        } else if (zone === "right") {
          router.push("/");
        } else if (zone === "left") {
          document.getElementById("comments-section")?.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }, 300);
  };

  return (
    <>
      {showUpgradeModal && <UpgradeModal onClose={() => setShowUpgradeModal(false)} />}
      <div 
        className="aspect-video bg-black rounded-lg overflow-hidden relative cursor-pointer group" 
      >
        <video
          ref={videoRef}
          className="w-full h-full relative z-0"
          controls
          onTimeUpdate={handleTimeUpdate}
          poster={`/placeholder.svg?height=480&width=854`}
          src={video?.filepath?.startsWith("http") ? video.filepath : `http://localhost:5000/${video?.filepath}`}
        />
        <div 
           className="absolute inset-x-0 top-0 bottom-[60px] z-10 touch-none" 
           onPointerDown={handlePointerDown} 
           title="Tap regions active: center/left/right"
        ></div>
      </div>
    </>
  );
}
