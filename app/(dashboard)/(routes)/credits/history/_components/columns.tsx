"use client";

import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { getCreditPackageById } from "../../_components/credit-packages-data";

export interface CreditPurchaseRow {
  id: string;
  packageId: string;
  creditsAmount: number | null;
  amountPaid: number;
  createdAt: Date | string;
}

export const columns: ColumnDef<CreditPurchaseRow>[] = [
  {
    accessorKey: "packageId",
    header: "Package",
    cell: ({ row }) => {
      const creditPackage = getCreditPackageById(row.original.packageId);
      return creditPackage?.name || row.original.packageId;
    },
  },
  {
    accessorKey: "creditsAmount",
    header: "Credits",
    cell: ({ row }) => (
      <div>{(row.original.creditsAmount ?? 0).toLocaleString()} credits</div>
    ),
  },
  {
    accessorKey: "amountPaid",
    header: "Amount",
    cell: ({ row }) => <div>${row.original.amountPaid.toFixed(2)}</div>,
  },
  {
    accessorKey: "createdAt",
    header: "Purchase Date",
    cell: ({ row }) => format(new Date(row.original.createdAt), "PPP"),
  },
];
