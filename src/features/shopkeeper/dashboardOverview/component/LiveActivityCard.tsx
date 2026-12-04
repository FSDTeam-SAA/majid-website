"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  Wrench,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCurrency } from "@/hooks/useCurrency";
import { cn } from "@/lib/utils";
import { useLiveActivity } from "../hooks/useLiveActivity";
import type {
  LiveActivityCategory,
  LiveActivityItem,
} from "../types/dashboard.types";

const CATEGORIES: { value: LiveActivityCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "sales", label: "Sales" },
  { value: "purchases", label: "Purchases" },
  { value: "repairs", label: "Repairs" },
  { value: "money", label: "Money" },
];

function formatRelativeTime(isoDate: string, nowMs: number): string {
  const createdMs = new Date(isoDate).getTime();
  if (!Number.isFinite(createdMs)) return "Just now";
  const diffSec = Math.max(0, Math.floor((nowMs - createdMs) / 1000));
  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function isRecentItem(isoDate: string, nowMs: number): boolean {
  const createdMs = new Date(isoDate).getTime();
  if (!Number.isFinite(createdMs)) return false;
  return nowMs - createdMs < 120_000;
}

function ActivityIcon({ item }: { item: LiveActivityItem }) {
  const isOut = item.direction === "out";
  if (item.category === "sales") {
    if (isOut) {
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
          <RotateCcw className="h-4 w-4" />
        </div>
      );
    }
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6f3d8] text-[#2e7d1e] dark:bg-[#84c225]/20 dark:text-[#9bd83d]">
        <ShoppingCart className="h-4 w-4" />
      </div>
    );
  }
  if (item.category === "purchases") {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
        <ShoppingBag className="h-4 w-4" />
      </div>
    );
  }
  if (item.category === "repairs") {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">
        <Wrench className="h-4 w-4" />
      </div>
    );
  }
  return (
    <div
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
        isOut
          ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
      )}
    >
      <Wallet className="h-4 w-4" />
    </div>
  );
}

function ActivityRow({
  item,
  nowMs,
  formatCurrency,
  fallbackCurrency,
}: {
  item: LiveActivityItem;
  nowMs: number;
  formatCurrency: (amount: number, targetCurrency?: string) => string;
  fallbackCurrency: string;
}) {
  const isOut = item.direction === "out";
  const highlighted = isRecentItem(item.createdAt, nowMs) && !isOut;
  const targetCurrency = item.currency || fallbackCurrency || "GBP";
  const formattedAmount = `${isOut ? "-" : "+"}${formatCurrency(item.amount, targetCurrency)}`;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 transition-colors",
        highlighted
          ? "bg-[#eef5e3] dark:bg-[#84c225]/15"
          : "bg-slate-50/70 border border-slate-100 dark:bg-slate-800/40 dark:border-slate-800",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <ActivityIcon item={item} />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">
            {item.typeLabel} · {item.title}
          </p>
          <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {item.reference} · {item.paymentMethod} · {item.actorName}
          </p>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={cn(
            "text-[13px] font-extrabold tabular-nums",
            isOut
              ? "text-rose-600 dark:text-rose-400"
              : "text-[#1e7e34] dark:text-[#7ed348]",
          )}
        >
          {formattedAmount}
        </p>
        <p className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
          {formatRelativeTime(item.createdAt, nowMs)}
        </p>
      </div>
    </div>
  );
}

interface LiveActivityCardProps {
  shopkeeperId?: string;
  shopId?: string | null;
}

export function LiveActivityCard({
  shopkeeperId,
  shopId,
}: LiveActivityCardProps) {
  const [category, setCategory] = useState<LiveActivityCategory>("all");
  const [isPaused, setIsPaused] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { formatCurrency, currency } = useCurrency();

  const { data, isLoading, isError } = useLiveActivity({
    shopkeeperId,
    shopId,
    category,
    limit: 6,
    paused: isPaused,
  });

  const { data: modalData, isLoading: isModalLoading } = useLiveActivity({
    shopkeeperId,
    shopId,
    category,
    limit: 50,
    paused: isPaused || !isModalOpen,
    enabled: isModalOpen,
  });

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => setNowMs(Date.now()), 5_000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const summary = data?.summary;
  const activities = data?.activities ?? [];
  const modalActivities = modalData?.activities ?? activities;
  const activeCurrency = currency || summary?.currency || "GBP";

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-[28px] p-5 shadow-sm border border-slate-100 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Live Activity
            </h2>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide uppercase",
                isPaused
                  ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  : "bg-[#e9f5db] text-[#1e7e34] dark:bg-[#84c225]/20 dark:text-[#9bd83d]",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isPaused ? "bg-slate-400" : "animate-pulse bg-[#22c55e]",
                )}
              />
              {isPaused ? "Paused" : "LIVE"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-3 w-3" />
                Pause
              </>
            )}
          </button>
        </div>

        {/* Today summary */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Today
          </span>
          <span>
            <span className="text-slate-500 dark:text-slate-400">In </span>
            <span className="font-bold text-[#1e7e34] dark:text-[#7ed348]">
              {isLoading
                ? "..."
                : formatCurrency(summary?.totalIn ?? 0, activeCurrency)}
            </span>
          </span>
          <span>
            <span className="text-slate-500 dark:text-slate-400">Out </span>
            <span className="font-bold text-rose-600 dark:text-rose-400">
              {isLoading
                ? "..."
                : formatCurrency(summary?.totalOut ?? 0, activeCurrency)}
            </span>
          </span>
          <span>
            <span className="font-bold text-slate-900 dark:text-white">
              {isLoading ? "..." : (summary?.totalActivities ?? 0)}
            </span>{" "}
            <span className="text-slate-500 dark:text-slate-400">
              activities
            </span>
          </span>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "bg-[#84c225] text-white shadow-xs"
                    : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800",
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Activity Feed */}
        <div className="mt-3 max-h-[290px] space-y-2 overflow-y-auto pr-0.5">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-14 w-full rounded-2xl" />
            ))
          ) : isError ? (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Unable to load live activity right now.
            </div>
          ) : activities.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No activity found for this category yet.
            </div>
          ) : (
            activities.map((item) => (
              <ActivityRow
                key={item.id}
                item={item}
                nowMs={nowMs}
                formatCurrency={formatCurrency}
                fallbackCurrency={activeCurrency}
              />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 pt-1 text-center">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1e7e34] hover:underline underline-offset-4 dark:text-[#9bd83d]"
          >
            View all activity
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded Full-List Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>Live Activity</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                  isPaused
                    ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    : "bg-[#e9f5db] text-[#1e7e34] dark:bg-[#84c225]/20 dark:text-[#9bd83d]",
                )}
              >
                {isPaused ? "Paused" : "LIVE"}
              </span>
            </DialogTitle>
            <DialogDescription>
              Today: In {formatCurrency(summary?.totalIn ?? 0, activeCurrency)}{" "}
              · Out {formatCurrency(summary?.totalOut ?? 0, activeCurrency)} ·{" "}
              {summary?.totalActivities ?? 0} activities
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-1.5 py-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "bg-[#84c225] text-white"
                      : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800",
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {isModalLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 w-full rounded-2xl" />
              ))
            ) : modalActivities.length === 0 ? (
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No activity found for this category.
              </div>
            ) : (
              modalActivities.map((item) => (
                <ActivityRow
                  key={item.id}
                  item={item}
                  nowMs={nowMs}
                  formatCurrency={formatCurrency}
                  fallbackCurrency={activeCurrency}
                />
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
