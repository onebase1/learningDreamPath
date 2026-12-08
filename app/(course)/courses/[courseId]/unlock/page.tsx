"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function UnlockPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const router = useRouter();
  const returnQuery = courseId
    ? `?from=${encodeURIComponent(courseId)}`
    : "";

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-4">Insufficient Credits</h1>
        <p className="mb-4">
          You need more credits to access this content. You can:
        </p>
        <ul className="list-disc ml-6 mb-6">
          <li>Purchase more credits</li>
          <li>Subscribe to get unlimited access</li>
          <li>Try our free content first</li>
        </ul>
        <div className="flex flex-wrap gap-4">
          <Link href={`/credits${returnQuery}`}>
            <Button>Purchase Credits</Button>
          </Link>
          <Link href="/subscription">
            <Button variant="secondary">View Subscription Plans</Button>
          </Link>
          <Button variant="outline" onClick={() => router.back()}>
            Go Back
          </Button>
        </div>
      </Card>
    </div>
  );
}
