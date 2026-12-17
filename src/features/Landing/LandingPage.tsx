"use client";

import "./landing.css";
import "./landing-dark.css";
import { useCallback, useEffect, useRef, useState } from "react";
import LandingNav from "./LandingNav";
import Hero from "./Hero";
import Features from "./Features";
import Valuation from "./Valuation";
import ScorePlus from "./ScorePlus";
import BookDemoModal from "./BookDemoModal";
import {
  Marquee,
  HowItWorks,
  RiskWarning,
  Platform,
  Audience,
  Promote,
  Trust,
  Pricing,
  FinalCta,
  LandingFooter,
} from "./Sections";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Archivo:wdth,wght@125,800;125,900&display=swap";

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const openDemo = useCallback(() => setDemoOpen(true), []);
  const closeDemo = useCallback(() => setDemoOpen(false), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observers: IntersectionObserver[] = [];
    const intervals: number[] = [];
    const timeouts: number[] = [];

    // scroll reveal
    const reveal = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            reveal.unobserve(e.target);
          }
        }),
      { threshold: 0.15 },
    );
    root.querySelectorAll(".zv").forEach((el) => reveal.observe(el));
    observers.push(reveal);

    // risk report: replay the staggered rows while it is on screen
    const zrr = root.querySelector<HTMLElement>("#zrr");
    if (zrr) {
      let t = 0;
      const replay = () => {
        zrr.classList.remove("go");
        void zrr.offsetWidth;
        timeouts.push(window.setTimeout(() => zrr.classList.add("go"), 50));
      };
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              replay();
              t = window.setInterval(replay, 6000);
              intervals.push(t);
            } else clearInterval(t);
          }),
        { threshold: 0.35 },
      );
      io.observe(zrr);
      observers.push(io);
    }

    // platform stats count up once
    root.querySelectorAll<HTMLElement>(".zqk b[data-n]").forEach((b) => {
      const io = new IntersectionObserver(
        (es, o) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            o.disconnect();
            const to = Number(b.dataset.n);
            const suffix = b.dataset.s || "";
            const t0 = performance.now();
            const f = (t: number) => {
              const p = Math.min(1, Math.max(0, (t - t0) / 1400));
              b.textContent =
                Math.round(to * (1 - Math.pow(1 - p, 3))) + suffix;
              if (p < 1) requestAnimationFrame(f);
            };
            f(t0);
          }),
        { threshold: 0.6 },
      );
      io.observe(b);
      observers.push(io);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
      intervals.forEach(clearInterval);
      timeouts.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className="lp" id="top" ref={rootRef}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <LandingNav onDemo={openDemo} />
      <Hero />
      <Marquee />
      <HowItWorks />
      <RiskWarning />
      <Platform />
      <Audience />
      <Features />
      <Valuation />
      <ScorePlus />
      <Promote />
      <Trust />
      <Pricing />
      <FinalCta />
      <LandingFooter />
      <BookDemoModal open={demoOpen} onClose={closeDemo} />
    </div>
  );
}
