"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import Icon from "./Icon";

type Step = { t: string; d: string };
type Perk = { i: string; t: string; d: string };

export type Feature = {
  key: string;
  icon: string;
  /** colour class used by the tile in the platform grid */
  tone: "c-l" | "c-b" | "c-v" | "c-t" | "c-a";
  title: string;
  /** one-line text shown on the tile */
  blurb: string;
  soon?: boolean;
  /** headline on the detail page; the highlighted part is wrapped in .gx */
  head: [string, string];
  intro: string;
  steps: Step[];
  perks: Perk[];
};

export const FEATURES: Feature[] = [
  {
    key: "inventory",
    icon: "box",
    tone: "c-l",
    title: "Inventory",
    blurb:
      "Plugged into a world product catalogue: pick the model and specs, images and barcodes fill in.",
    head: ["Add stock in seconds,", "not minutes"],
    intro:
      "IMOSCAN is connected to a world product catalogue. Pick the model and the specs, photos and barcode are filled in for you, so your team spends time selling instead of typing.",
    steps: [
      {
        t: "Pick the model",
        d: "Search the catalogue by name or scan the box barcode.",
      },
      {
        t: "Details fill in",
        d: "Specs, colour, storage, images and barcode appear automatically.",
      },
      {
        t: "Set your price",
        d: "See the live market value while you decide on a selling price.",
      },
      {
        t: "Ready to sell",
        d: "The item is instantly available in EPOS and across your stores.",
      },
    ],
    perks: [
      {
        i: "bolt",
        t: "Minimal typing",
        d: "Most products are added with a couple of taps.",
      },
      {
        i: "store",
        t: "Stock across stores",
        d: "See and move stock between every location you run.",
      },
      {
        i: "alert",
        t: "Low-stock alerts",
        d: "Know what to reorder before it runs out.",
      },
      {
        i: "rpt",
        t: "Purchase records",
        d: "Supplier, cost and purchase invoice kept with each item.",
      },
    ],
  },
  {
    key: "repairs",
    icon: "wrench",
    tone: "c-b",
    title: "Repairs",
    blurb: "Book in, track live, notify customers by SMS and email.",
    head: ["Repairs customers", "can follow"],
    intro:
      "Book a repair in under a minute, use parts straight from stock and keep the customer updated automatically from booking to collection.",
    steps: [
      {
        t: "Book it in",
        d: "Pick the device and fault, capture IMEI and the customer's details.",
      },
      {
        t: "Diagnose and quote",
        d: "Add parts from your stock and labour, then send the quote.",
      },
      {
        t: "Repair",
        d: "Track status live; parts are deducted from inventory automatically.",
      },
      {
        t: "Ready to collect",
        d: "The customer gets an SMS and email the moment it's done.",
      },
    ],
    perks: [
      {
        i: "search",
        t: "Public tracking page",
        d: "Customers check repair status themselves, no phone calls.",
      },
      {
        i: "chat",
        t: "Automatic updates",
        d: "SMS and email at every stage you choose.",
      },
      {
        i: "print",
        t: "Labels and tickets",
        d: "Print a job label with barcode and QR for the device.",
      },
      {
        i: "box",
        t: "Parts from stock",
        d: "Repair parts are linked to your inventory and suppliers.",
      },
    ],
  },
  {
    key: "epos",
    icon: "cart",
    tone: "c-v",
    title: "EPOS and checkout",
    blurb: "Walk-in, repair, delivery, online and returns. Nothing to type.",
    head: ["Checkout with", "nothing to type"],
    intro:
      "Products and customers are already loaded. Tap, scan and take payment for walk-in sales, repairs, deliveries, online orders and returns from one screen.",
    steps: [
      {
        t: "Scan or tap",
        d: "Add items by barcode, IMEI or by tapping a category tile.",
      },
      {
        t: "Pick the customer",
        d: "Find returning customers instantly, or add a new one in seconds.",
      },
      {
        t: "Take payment",
        d: "Cash, card or split payments, with the drawer tracked for you.",
      },
      {
        t: "Receipt sent",
        d: "An invoice goes out by email, SMS or print automatically.",
      },
    ],
    perks: [
      {
        i: "swap",
        t: "Trade-ins at the till",
        d: "Take a device in part-exchange during the same sale.",
      },
      {
        i: "wallet",
        t: "Cash management",
        d: "Opening float, cash in and out, and end-of-day totals.",
      },
      {
        i: "doc",
        t: "Returns made simple",
        d: "Refund or exchange against the original invoice.",
      },
      {
        i: "user",
        t: "Customer history",
        d: "Every purchase and repair on one customer record.",
      },
    ],
  },
  {
    key: "nfc",
    icon: "nfc",
    tone: "c-t",
    title: "NFC attendance",
    blurb: "Staff tap in and out. See who is working right now.",
    head: ["NFC attendance and", "automatic wages"],
    intro:
      "Staff tap their NFC card to clock in and out. You see who is working right now, in every store, and wages are calculated from the hours they really worked.",
    steps: [
      {
        t: "Tap in",
        d: "Staff tap their card on the shop's NFC point when they arrive.",
      },
      { t: "See who's in", d: "A live view of who is working in each store." },
      {
        t: "Rota and exceptions",
        d: "Late arrivals and missed shifts are flagged against the rota.",
      },
      {
        t: "Wages calculated",
        d: "Pay is worked out from real hours, ready to review.",
      },
    ],
    perks: [
      {
        i: "clock",
        t: "No timesheets",
        d: "Hours are recorded automatically, no paper or guesswork.",
      },
      {
        i: "dollar",
        t: "Accurate pay",
        d: "Wages come from real clock-in and clock-out times.",
      },
      {
        i: "store",
        t: "Every location",
        d: "Attendance for all your shops on one screen.",
      },
      {
        i: "shield",
        t: "No buddy punching",
        d: "Each card belongs to one member of staff.",
      },
    ],
  },
  {
    key: "score",
    icon: "star",
    tone: "c-a",
    title: "Score+",
    blurb: "Turn happy customers into local reviews. You choose who is asked.",
    head: ["Turn happy customers into", "local reviews"],
    intro:
      "Score+ asks your happiest customers for a Google review at the right moment. You stay in control of who is asked, so your rating grows with genuine feedback.",
    steps: [
      {
        t: "Sale or repair done",
        d: "Score+ knows when a customer has just been served.",
      },
      {
        t: "You choose",
        d: "Decide which customers receive a review request.",
      },
      {
        t: "Request sent",
        d: "A short message with a direct link to your Google review page.",
      },
      {
        t: "Rating grows",
        d: "More reviews help new customers find your shop locally.",
      },
    ],
    perks: [
      {
        i: "star",
        t: "More Google reviews",
        d: "Ask at the moment customers are most likely to reply.",
      },
      {
        i: "mail",
        t: "SMS or email",
        d: "Reach customers the way they prefer.",
      },
      {
        i: "user",
        t: "You stay in control",
        d: "Nobody is asked unless you decide they should be.",
      },
      {
        i: "globe",
        t: "Local visibility",
        d: "Better reviews help you rank in local search.",
      },
    ],
  },
  {
    key: "invoices",
    icon: "doc",
    tone: "c-l",
    title: "Smart invoices",
    blurb: "Auto-filled, QR-verified, sent by email, SMS or print.",
    head: ["Invoices that", "fill themselves in"],
    intro:
      "Customer, device, IMEI, warranty and payment details appear on the invoice automatically. Every invoice carries a QR code so anyone can verify it is genuine.",
    steps: [
      {
        t: "Complete the sale",
        d: "The invoice is created from the sale, repair or purchase.",
      },
      {
        t: "Details added",
        d: "Customer, device, IMEI, warranty and payment fill in for you.",
      },
      {
        t: "QR verified",
        d: "A QR code links to the original record to prove it is genuine.",
      },
      {
        t: "Send in one tap",
        d: "Email, SMS or print, whichever the customer wants.",
      },
    ],
    perks: [
      {
        i: "doc",
        t: "One place for all invoices",
        d: "Purchase, sales and delivery invoices together.",
      },
      {
        i: "badge",
        t: "Your branding",
        d: "Your logo, details and terms on every invoice.",
      },
      {
        i: "shield",
        t: "Hard to fake",
        d: "QR verification protects you and your customers.",
      },
      {
        i: "rpt",
        t: "Ready for tax season",
        d: "Records are kept tidy and easy to export.",
      },
    ],
  },
  {
    key: "insights",
    icon: "bolt",
    tone: "c-b",
    title: "AI business insights",
    blurb:
      "AI-powered insights on sales, stock and staff, so you know what to do next.",
    head: ["Know what to", "do next"],
    intro:
      "IMOSCAN looks across your sales, stock and staff and tells you in plain language what is working, what isn't and what to do about it.",
    steps: [
      {
        t: "Data comes together",
        d: "Sales, stock, repairs and staff in one place.",
      },
      {
        t: "AI spots patterns",
        d: "Best sellers, slow stock and busy hours are found for you.",
      },
      {
        t: "Plain advice",
        d: "Clear suggestions instead of charts you have to decode.",
      },
      {
        t: "You act",
        d: "Reorder, reprice or adjust the rota with confidence.",
      },
    ],
    perks: [
      { i: "chart", t: "Sales trends", d: "See what sells, where and when." },
      {
        i: "box",
        t: "Smarter stock",
        d: "Spot slow-moving items before they cost you money.",
      },
      {
        i: "user",
        t: "Staff performance",
        d: "Understand who sells what and when you're busiest.",
      },
      {
        i: "bolt",
        t: "No analyst needed",
        d: "Insights written for shop owners, not data teams.",
      },
    ],
  },
  {
    key: "tradein",
    icon: "chart",
    tone: "c-v",
    title: "Live trade-in prices",
    blurb: "Type the model. See market value, offer and margin.",
    head: ["Type the model.", "See what it's worth."],
    intro:
      "Get today's market value for a device, a suggested offer and your expected margin before you commit, so every trade-in is a good deal.",
    steps: [
      {
        t: "Enter the model",
        d: "Type it in or scan the IMEI to identify it.",
      },
      { t: "Pick the condition", d: "Grade the device and storage size." },
      {
        t: "See the value",
        d: "Live market value with the recent price trend.",
      },
      {
        t: "Make your offer",
        d: "A suggested offer and the margin you'll make.",
      },
    ],
    perks: [
      {
        i: "chart",
        t: "Live market data",
        d: "Prices that follow the market, not last month's list.",
      },
      {
        i: "dollar",
        t: "Protect your margin",
        d: "Know your profit before you pay out.",
      },
      {
        i: "shield",
        t: "Check before you buy",
        d: "Run a blacklist and lock check on the same screen.",
      },
      {
        i: "swap",
        t: "Straight into stock",
        d: "Accepted trade-ins go into inventory automatically.",
      },
    ],
  },
  {
    key: "stores",
    icon: "store",
    tone: "c-t",
    title: "Multi-store control",
    blurb: "All shops, sales, cash and staff live from one screen.",
    head: ["Every store, live,", "from one click"],
    intro:
      "Sales, staff and cash for every location on one screen, with one login. No phone calls and no waiting for end-of-day reports.",
    steps: [
      {
        t: "Add your stores",
        d: "Every location sits under one account and one login.",
      },
      { t: "Watch live", d: "Sales, cash and staff update in real time." },
      {
        t: "Compare",
        d: "See which store is ahead today, this week or this month.",
      },
      { t: "Act fast", d: "Move stock or staff where they're needed." },
    ],
    perks: [
      {
        i: "store",
        t: "One login",
        d: "Switch between stores without signing out.",
      },
      {
        i: "wallet",
        t: "Cash per store",
        d: "Know what's in every drawer at any time.",
      },
      {
        i: "swap",
        t: "Stock transfers",
        d: "Move items between shops in a few taps.",
      },
      {
        i: "user",
        t: "Staff everywhere",
        d: "Attendance and wages for every location.",
      },
    ],
  },
  {
    key: "ecommerce",
    icon: "globe",
    tone: "c-a",
    soon: true,
    title: "E-commerce site",
    blurb: "A ready-made online shop that syncs with your stock.",
    head: ["Your shop,", "online"],
    intro:
      "A ready-made online shop that stays in sync with your stock. Products you add in store appear online, and online orders flow back into IMOSCAN. Coming soon.",
    steps: [
      {
        t: "Switch it on",
        d: "Your online shop is built from the stock you already have.",
      },
      {
        t: "Stock stays in sync",
        d: "Sell something in store and it updates online.",
      },
      {
        t: "Orders flow in",
        d: "Online orders appear in EPOS ready to fulfil.",
      },
      {
        t: "Deliver or collect",
        d: "Offer delivery or click-and-collect from your store.",
      },
    ],
    perks: [
      {
        i: "globe",
        t: "No extra setup",
        d: "Products, photos and prices come from your inventory.",
      },
      {
        i: "box",
        t: "One stock count",
        d: "No overselling between shop and website.",
      },
      {
        i: "cart",
        t: "One checkout system",
        d: "Online and in-store sales in the same reports.",
      },
      {
        i: "badge",
        t: "Your brand",
        d: "Your name, logo and colours on the shop.",
      },
    ],
  },
  {
    key: "certificates",
    icon: "badge",
    tone: "c-l",
    title: "Certificates and warranty",
    blurb: "Verified certificates and warranty records for every sale.",
    head: ["Proof of quality", "with every sale"],
    intro:
      "Give every device a verified certificate and a warranty record. Customers buy with confidence and you have a clear record if anything comes back.",
    steps: [
      {
        t: "Check the device",
        d: "Blacklist, lock and condition checks are recorded.",
      },
      {
        t: "Certificate issued",
        d: "A verifiable certificate is attached to the sale.",
      },
      {
        t: "Warranty recorded",
        d: "Start date and length are saved against the IMEI.",
      },
      {
        t: "Easy claims",
        d: "Look up any warranty in seconds by IMEI or invoice.",
      },
    ],
    perks: [
      {
        i: "badge",
        t: "Buyer confidence",
        d: "A certificate shows the device has been checked.",
      },
      {
        i: "shield",
        t: "Verifiable",
        d: "Anyone can confirm the certificate is genuine.",
      },
      {
        i: "clock",
        t: "Warranty tracking",
        d: "Know exactly what is still covered.",
      },
      {
        i: "doc",
        t: "On the invoice",
        d: "Warranty terms appear on the customer's invoice.",
      },
    ],
  },
  {
    key: "reports",
    icon: "rpt",
    tone: "c-v",
    title: "Automated reports",
    blurb:
      "A daily report emailed to you every day, plus a monthly deep dive with business insights and a health score.",
    head: ["Reports that", "arrive by themselves"],
    intro:
      "Wake up to yesterday's numbers in your inbox. Once a month you also get a deep dive with business insights and an overall health score.",
    steps: [
      {
        t: "Daily summary",
        d: "Sales, repairs, cash and staff from yesterday, by email.",
      },
      {
        t: "Monthly deep dive",
        d: "Trends, best sellers and what changed this month.",
      },
      {
        t: "Health score",
        d: "One number that shows how the business is doing.",
      },
      { t: "Clear next steps", d: "Suggestions on where to focus next month." },
    ],
    perks: [
      {
        i: "mail",
        t: "Straight to your inbox",
        d: "No need to log in to see how the day went.",
      },
      {
        i: "chart",
        t: "Health score",
        d: "Track how your business improves over time.",
      },
      {
        i: "store",
        t: "All stores",
        d: "Every location in one report, or one per store.",
      },
      {
        i: "rpt",
        t: "Export anytime",
        d: "Download reports for your accountant.",
      },
    ],
  },
];

const PERK_TONES = ["c1", "c2", "c3", "c4"];

export default function FeaturePage({
  feature,
  open,
  onClose,
  onDemo,
}: {
  feature: Feature | null;
  open: boolean;
  onClose: () => void;
  onDemo: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    panel?.scrollTo({ top: 0 });
    backRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // keep keyboard focus inside the page while it is open
      if (e.key === "Tab" && panel) {
        const f = panel.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])',
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div
      ref={panelRef}
      className={`fp${open ? " on" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fp-title"
      aria-hidden={!open}
      inert={!open}
    >
      {feature && (
        <div className="fpi">
          <button ref={backRef} type="button" className="fpb" onClick={onClose}>
            ← Back to all features
          </button>

          <header className="fph">
            <span className="fpi2">
              <Icon n={feature.icon} />
            </span>
            {feature.soon && (
              <div>
                <em className="zqb zqs" style={{ position: "static" }}>
                  COMING SOON
                </em>
              </div>
            )}
            <h1 id="fp-title">
              {feature.head[0]} <span className="gx">{feature.head[1]}</span>
            </h1>
            <p>{feature.intro}</p>
          </header>

          <h2 className="fph2">How it works</h2>
          <div className="fpg">
            {feature.steps.map((s, i) => (
              <div className="fpc" key={s.t}>
                <span className="n">{i + 1}</span>
                <b>{s.t}</b>
                <span>{s.d}</span>
              </div>
            ))}
          </div>

          <h2 className="fph2">Why shops use it</h2>
          <div className="fpg gdb2">
            {feature.perks.map((p, i) => (
              <div className={`fpc fx ${PERK_TONES[i % 4]}`} key={p.t}>
                <span className="fxi">
                  <Icon n={p.i} />
                </span>
                <b>{p.t}</b>
                <span>{p.d}</span>
              </div>
            ))}
          </div>

          <div className="fpcta">
            <button
              type="button"
              className="fpbtn"
              style={{
                border: 0,
                cursor: "pointer",
                font: "inherit",
                fontWeight: 800,
              }}
              onClick={onDemo}
            >
              Book a demo
            </button>
            <Link className="fpb2" href="/auth/sign-up">
              Get started
            </Link>
            <button type="button" className="fpb2" onClick={onClose}>
              See all features
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
