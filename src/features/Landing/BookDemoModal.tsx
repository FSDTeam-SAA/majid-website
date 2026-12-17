"use client";

import { useEffect, useRef, useState } from "react";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default function BookDemoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(1);

  // reset when reopened
  useEffect(() => {
    if (!open) return;
    formRef.current?.reset();
    formRef.current
      ?.querySelectorAll(".bad")
      .forEach((i) => i.classList.remove("bad"));
    const t = window.setTimeout(() => {
      setStep(1);
      formRef.current?.querySelector("input")?.focus();
    }, 0);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const valid = (panel: number) => {
    let good = true;
    formRef.current
      ?.querySelectorAll<HTMLInputElement>(
        `.bkp[data-p="${panel}"] input[required]`,
      )
      .forEach((i) => {
        const v = i.value.trim();
        const bad = !v || (i.type === "email" && !EMAIL_RE.test(v));
        i.classList.toggle("bad", bad);
        if (bad) good = false;
      });
    return good;
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!valid(2) || !formRef.current) return;
    const d = Object.fromEntries(new FormData(formRef.current)) as Record<
      string,
      string
    >;
    const body =
      Object.keys(d)
        .map((k) => k.replace(/_/g, " ") + ": " + d[k])
        .join("\n") +
      "\nSent: " +
      new Date().toLocaleString("en-GB", { timeZone: "Europe/London" }) +
      " (UK time)";
    const to = ["reports", "imoscan.com"].join("@");
    window.location.href =
      "mailto:" +
      to +
      "?subject=" +
      encodeURIComponent("New demo request - " + (d.business_name || "")) +
      "&body=" +
      encodeURIComponent(body);
    setStep(3);
  };

  const panel = (n: number) => "bkp" + (step === n ? " on" : "");

  return (
    <div
      className={"bkm" + (open ? " o" : "")}
      id="bkm"
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bkd"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bkt"
      >
        <button
          className="bkx"
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          &times;
        </button>
        <span className="bke">Book a demo</span>
        <h3 id="bkt">See IMOSCAN running your shop</h3>
        <div className="bks">
          <span className={step >= 1 ? "on" : ""}>1 · Your details</span>
          <span className={step >= 2 ? "on" : ""}>2 · Business</span>
          <span className={step >= 3 ? "on" : ""}>3 · Done</span>
        </div>
        <form id="bkf" ref={formRef} noValidate onSubmit={submit}>
          <div className={panel(1)} data-p="1">
            <label>
              Full name
              <input
                name="full_name"
                required
                autoComplete="name"
                placeholder="e.g. Sam Taylor"
              />
            </label>
            <label>
              Business name
              <input
                name="business_name"
                required
                autoComplete="organization"
                placeholder="e.g. Romford Mobile Repairs"
              />
            </label>
            <div className="bk2">
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@shop.co.uk"
                />
              </label>
              <label>
                Phone number
                <input
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="07…"
                />
              </label>
            </div>
            <button
              type="button"
              className="bkn"
              onClick={() => valid(1) && setStep(2)}
            >
              Continue
            </button>
          </div>
          <div className={panel(2)} data-p="2">
            <label>
              Address line 1
              <input
                name="address_line1"
                required
                autoComplete="address-line1"
              />
            </label>
            <label>
              Address line 2 <i>(optional)</i>
              <input name="address_line2" autoComplete="address-line2" />
            </label>
            <div className="bk2">
              <label>
                Town / city
                <input name="city" required autoComplete="address-level2" />
              </label>
              <label>
                Postcode
                <input name="postcode" required autoComplete="postal-code" />
              </label>
            </div>
            <div className="bk2">
              <label>
                Number of stores
                <select name="stores" defaultValue="1">
                  <option>1</option>
                  <option>2</option>
                  <option>3–5</option>
                  <option>6+</option>
                </select>
              </label>
              <label>
                Preferred date and time
                <input name="preferred_time" type="datetime-local" />
              </label>
            </div>
            <div className="bkr">
              <button type="button" className="bkb" onClick={() => setStep(1)}>
                Back
              </button>
              <button type="submit" className="bkn">
                Request my demo
              </button>
            </div>
          </div>
          <div className={panel(3)} data-p="3">
            <div className="bko">&#10003;</div>
            <h4>One last step</h4>
            <p>
              Your email app will open with your details ready. Press send and
              our team will be in touch to confirm your demo.
            </p>
            <button type="button" className="bkn bkc" onClick={onClose}>
              Close
            </button>
          </div>
        </form>
        <p className="bkq">We only use your details to arrange your demo.</p>
      </div>
    </div>
  );
}
