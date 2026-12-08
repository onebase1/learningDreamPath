import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { DataTable } from "./_components/data-table";
import { columns } from "./_components/columns";

export default async function CreditHistoryPage() {
  const { userId } = await auth();

  if (!userId) {
    return redirect("/");
  }

  const purchases = await db.creditPurchase.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Credit Purchase History</h1>
        <Link href="/credits">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Credits
          </Button>
        </Link>
      </div>
      <DataTable columns={columns} data={purchases} />
    </div>
  );
}
