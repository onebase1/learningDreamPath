"use client";

import {
  BarChart,
  Compass,
  Layout,
  List,
  HelpCircle,
  Mail,
  AlertCircle,
  CreditCard,
  Users,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { SidebarItem } from "./sidebar-item";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";

const guestRoutes = [
  { icon: Layout, label: "Dashboard", href: "/" },
  { icon: Users, label: "Browse by Profession", href: "/browse" },
  { icon: Compass, label: "Search Courses", href: "/search" },
  // Reserved for Phase 2 human/AI add-ons — route /credits remains available
  // { icon: Coins, label: "Credits", href: "/credits" },
];
const teacherRoutes = [
  { icon: List, label: "Courses", href: "/teacher/courses" },
  { icon: BarChart, label: "Analytics", href: "/teacher/analytics" },
];

const supportRoutes = [
  { icon: HelpCircle, label: "Help Center", href: "/help" },
  { icon: Mail, label: "Feedback", href: "/feedback" },
  { icon: AlertCircle, label: "Report Issue", href: "/report" },
];

export const SidebarRoutes = () => {
  const pathname = usePathname();
  const { userId } = useAuth();
  const isTeacherPage = pathname?.includes("/teacher");
  const routes = isTeacherPage ? teacherRoutes : guestRoutes;

  const [hasPaidAccess, setHasPaidAccess] = useState<boolean>(false);

  // Fetch access status on client side
  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/user-subscription");
        if (!res.ok) throw new Error("Failed to fetch subscription");
        const data = await res.json();
        if (!cancelled) {
          setHasPaidAccess(Boolean(data.hasPaidAccess));
        }
      } catch {
        if (!cancelled) {
          setHasPaidAccess(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const effectiveHasPaidAccess = userId ? hasPaidAccess : false;
  const needsUpgrade = !effectiveHasPaidAccess;

  return (
    <div className="flex flex-col w-full h-full">
      <div className="flex-1">
        <div className="px-4 py-2">
          <h2 className="text-xs uppercase text-slate-500 font-semibold mb-2">Menu</h2>
          {routes.map((route) => (
            <SidebarItem
              key={route.href}
              icon={route.icon}
              label={route.label}
              href={route.href}
            />
          ))}
        </div>
      </div>

      {needsUpgrade && (
        <div className="border-t">
          <div className="px-4 py-2">
            <SidebarItem
              icon={CreditCard}
              label="Upgrade"
              href="/subscription"
            />
          </div>
        </div>
      )}

      <div className="border-t mt-auto">
        <div className="px-4 py-2">
          <h2 className="text-xs uppercase text-slate-500 font-semibold mb-2">Support</h2>
          {supportRoutes.map((route) => (
            <SidebarItem
              key={route.href}
              icon={route.icon}
              label={route.label}
              href={route.href}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
