"use client";

import { useEffect, useRef, type CSSProperties as CSS } from "react";

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  // scroll progress drives a few hero gradients (--p)
  useEffect(() => {
    const hx = heroRef.current;
    if (!hx) return;
    let ticking = false;
    const update = () => {
      const p = Math.min(
        1,
        Math.max(0, window.scrollY / (hx.offsetHeight || 800)),
      );
      hx.style.setProperty("--p", p.toFixed(3));
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="hx" ref={heroRef}>
      <div className="hxe"></div>
      <div className="lq" aria-hidden="true">
        <div className="hed"></div>
        <div className="hbl"></div>
        <div className="hfl"></div>
      </div>

      <h1 className="sr-only">
        Run your entire business from one smart account.
      </h1>
      <div className="axw2" id="ax">
        <div className="axa">
          <h2>Sell faster with us</h2>
          <p className="axs2">Our fastest chat room ever.</p>
          <svg viewBox="0 0 200 212" aria-hidden="true">
            <defs>
              <linearGradient id="axg1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#bfaafc"></stop>
                <stop offset=".2" stopColor="#b49cfb"></stop>
                <stop offset=".6" stopColor="#a98bfa"></stop>
                <stop offset="1" stopColor="#8b6cf0"></stop>
              </linearGradient>
              <linearGradient
                id="axgl"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2="0"
                y2="125"
              >
                <stop offset="0" stopColor="#fff" stopOpacity="0"></stop>
                <stop offset="1" stopColor="#fff" stopOpacity="0"></stop>
              </linearGradient>
            </defs>
            <path
              fill="url(#axg1)"
              d="M84 0H116V80C116 92 152 86 200 86V130C152 130 118 152 114 210H86C82 152 48 130 0 130V86C48 86 84 92 84 80Z"
            ></path>
            <path
              fill="url(#axgl)"
              d="M84 0H116V80C116 92 152 86 200 86V130C152 130 118 152 114 210H86C82 152 48 130 0 130V86C48 86 84 92 84 80Z"
            ></path>
            <path
              className="axed"
              fill="none"
              stroke="#fff"
              strokeOpacity="0"
              strokeWidth="2"
              d="M84 0H116V80C116 92 152 86 200 86V130C152 130 118 152 114 210H86C82 152 48 130 0 130V86C48 86 84 92 84 80Z"
            ></path>
          </svg>
        </div>
        <div className="axa r">
          <h2>The all-in-one solution for tech stores</h2>
          <p className="axs2">Everything your shop needs, in one place.</p>
          <svg viewBox="0 0 200 212" aria-hidden="true">
            <defs>
              <linearGradient id="axg2" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f7ffdc"></stop>
                <stop offset=".5" stopColor="#d8f98a"></stop>
                <stop offset="1" stopColor="#a6e85c"></stop>
              </linearGradient>
            </defs>
            <path
              fill="url(#axg2)"
              d="M84 0H116V80C116 92 152 86 200 86V130C152 130 118 152 114 210H86C82 152 48 130 0 130V86C48 86 84 92 84 80Z"
            ></path>
          </svg>
        </div>
      </div>
      <p
        className="sbt"
        style={
          { maxWidth: "780px", marginLeft: "auto", marginRight: "auto" } as CSS
        }
      >
        IMOSCAN is the AI-powered, <span className="axhl">all-in-one</span>{" "}
        platform for phone shops and repair centres. Inventory, EPOS, repairs,
        invoices, staff and every store, all run from one account.
      </p>
    </header>
  );
}
