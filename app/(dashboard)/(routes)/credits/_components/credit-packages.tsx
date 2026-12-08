"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Coins, Check } from "lucide-react";
import { toast } from "react-hot-toast";
import {
  CREDIT_PACKAGE_LIST,
  type CreditPackageId,
} from "./credit-packages-data";

export function CreditPackages() {
  const [loading, setLoading] = useState<CreditPackageId | null>(null);

  const onPurchase = async (packageId: CreditPackageId) => {
    try {
      setLoading(packageId);
      const response = await fetch("/api/credits/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId }),
      });

      if (!response.ok) {
        throw new Error("Purchase request failed");
      }

      const data: { url?: string } = await response.json();

      if (data.url) {
        window.location.assign(data.url);
      } else {
        throw new Error("Missing checkout URL");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
      {CREDIT_PACKAGE_LIST.map((pkg) => (
        <Card key={pkg.id} className="p-6 flex flex-col">
          <div className="flex items-center gap-x-2 mb-4">
            <Coins className="h-6 w-6 text-amber-700" />
            <h3 className="text-xl font-semibold">{pkg.name}</h3>
          </div>

          <div className="text-3xl font-bold mb-2">
            {pkg.credits.toLocaleString()} Credits
          </div>

          <div className="text-sm text-muted-foreground mb-4">
            ${pkg.price.toFixed(2)}
            <span className="text-xs ml-1">USD</span>
          </div>

          <div className="space-y-2 mb-6 flex-1">
            {pkg.features.map((feature, index) => (
              <div key={index} className="flex items-center gap-x-2">
                <Check className="h-4 w-4 text-green-500 shrink-0" />
                <span className="text-sm">{feature}</span>
              </div>
            ))}
          </div>

          <Button
            onClick={() => onPurchase(pkg.id)}
            disabled={loading !== null}
            className="w-full"
          >
            {loading === pkg.id ? "Processing..." : "Purchase"}
          </Button>
        </Card>
      ))}
    </div>
  );
}
