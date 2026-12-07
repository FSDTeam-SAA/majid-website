import React, { Suspense } from "react";
import CashManagementPage from "@/features/shopkeeper/cashManagement/components/CashManagementPage";

export default function ShopkeeperCashManagementPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-7xl mx-auto">
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading cash management...
          </div>
        </div>
      }
    >
      <CashManagementPage />
    </Suspense>
  );
}
