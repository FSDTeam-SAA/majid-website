import { redirect } from "next/navigation";

/**
 * Alias route supporting `/payment/cash-management?tab=today|owner|close|shops`.
 * Forwards directly to the authenticated shopkeeper portal path preserving query parameters.
 */
export default async function PaymentCashManagementRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(resolved || {})) {
    if (typeof v === "string") query.set(k, v);
    else if (Array.isArray(v) && v[0]) query.set(k, v[0]);
  }
  const qs = query.toString();
  redirect(`/shopkeeper/payment/cash-management${qs ? `?${qs}` : ""}`);
}
