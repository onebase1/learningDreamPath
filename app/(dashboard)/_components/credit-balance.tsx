"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Coins } from "lucide-react";
import { Card } from "@/components/ui/card";

export function CreditBalance() {
  const [credits, setCredits] = useState<number | null>(null);
  const { userId } = useAuth();

  useEffect(() => {
    if (!userId) {
      setCredits(null);
      return;
    }

    const controller = new AbortController();

    const fetchCredits = async () => {
      try {
        const response = await fetch("/api/credits/balance", {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("Failed to fetch credits");
        }
        const data: { credits?: number } = await response.json();
        setCredits(typeof data.credits === "number" ? data.credits : 0);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setCredits(0);
      }
    };

    fetchCredits();

    return () => {
      controller.abort();
    };
  }, [userId]);

  if (!userId) {
    return null;
  }

  return (
    <Link href="/credits" className="block">
      <Card className="p-4 flex items-center gap-x-3 hover:bg-slate-50 transition">
        <Coins className="h-5 w-5 text-amber-700 shrink-0" />
        <div>
          <div className="text-xs text-muted-foreground">Credits Available</div>
          <div className="text-lg font-bold">
            {credits === null ? "Loading..." : credits.toLocaleString()}
          </div>
        </div>
      </Card>
    </Link>
  );
}
