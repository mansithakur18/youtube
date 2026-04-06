import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import { Toaster } from "@/components/ui/sonner";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { UserProvider } from "../lib/AuthContext";
import { ThemeProvider, useTheme } from "next-themes";
import { useEffect } from "react";
import axios from "axios";

function ThemeLocationWrapper({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    const applyLocationTheme = async () => {
      try {
        const response = await axios.get("https://ipapi.co/json/");
        const state = response.data.region; 
        const southStates = ["Tamil Nadu", "Kerala", "Karnataka", "Andhra Pradesh", "Telangana"];
        
        const d = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000; 
        const utc = d.getTime() + (d.getTimezoneOffset() * 60000);
        const istDate = new Date(utc + istOffset);
        const hours = istDate.getHours();

        if (southStates.includes(state) && hours >= 10 && hours < 12) {
          setTheme("light");
        } else {
          setTheme("dark");
        }
      } catch (error) {
        setTheme("dark"); 
      }
    };
    applyLocationTheme();
  }, [setTheme]);

  return <>{children}</>;
}
export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark">
      <UserProvider>
        <ThemeLocationWrapper>
          <div className="min-h-screen bg-white text-black dark:bg-[#0f0f0f] dark:text-white">
            <title>Your-Tube Clone</title>
            <Header />
            <Toaster />
            <div className="flex">
              <Sidebar />
              <Component {...pageProps} />
            </div>
          </div>
        </ThemeLocationWrapper>
      </UserProvider>
    </ThemeProvider>
  );
}
