import { auth } from "@clerk/nextjs/server";
import { Navbar } from "@/app/(dashboard)/_components/navbar";
import { Sidebar } from "@/app/(dashboard)/_components/sidebar";
import { SubscriptionNavBar } from "./_components/subscription-navbar";
import { SubscriptionFooter } from "./_components/subscription-footer";
import { PricingSection } from "./_components/pricing-cards";

export default async function SubscriptionPage() {
  const { userId } = await auth();

  if (userId) {
    return (
      <div className="h-full min-h-screen">
        <div className="h-[80px] md:pl-80 fixed inset-y-0 w-full z-50">
          <Navbar />
        </div>
        <div className="hidden md:flex h-full w-80 flex-col fixed inset-y-0 z-50">
          <Sidebar />
        </div>
        <main className="md:pl-80 pt-[80px] h-full min-h-screen bg-gradient-to-tl from-indigo-950 to-black">
          <PricingSection />
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-tl from-indigo-950 to-black">
      <SubscriptionNavBar />
      <main className="flex-1">
        <PricingSection />
      </main>
      <SubscriptionFooter />
    </div>
  );
}
