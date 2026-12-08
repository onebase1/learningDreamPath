"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";
import { Coins, History } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditPackages } from "./_components/credit-packages";

function InternalCreditsPage() {
  const searchParams = useSearchParams();
  const [credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    if (searchParams.get("success")) {
      toast.success("Credits purchased successfully!");
    }
    if (searchParams.get("canceled")) {
      toast.error("Purchase canceled");
    }
  }, [searchParams]);

  useEffect(() => {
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
  }, [searchParams]);

  return (
    <div className="p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Purchase Credits</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Top up credits to unlock practice tests and AI feedback sessions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/credits/history">
            <Button variant="outline" size="sm">
              <History className="h-4 w-4 mr-2" />
              Purchase History
            </Button>
          </Link>
          <Card className="p-4 flex items-center gap-x-2">
            <Coins className="h-6 w-6 text-amber-700" />
            <div>
              <p className="text-sm text-muted-foreground">Current Balance</p>
              <p className="text-2xl font-bold">
                {credits === null
                  ? "Loading..."
                  : `${credits.toLocaleString()} credits`}
              </p>
            </div>
          </Card>
        </div>
      </div>
      <CreditPackages />
    </div>
  );
}

export default function CreditsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <InternalCreditsPage />
    </Suspense>
  );
}
