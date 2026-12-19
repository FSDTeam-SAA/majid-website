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
import FeaturePage, { FEATURES } from "./FeaturePages";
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

  // feature detail pages: opened from the platform grid, closed with the back
  // button, Esc or the browser's Back (each page gets its own history entry)
  const [featureKey, setFeatureKey] = useState<string | null>(null);
  const [shownKey, setShownKey] = useState<string | null>(null);
  const lastTile = useRef<HTMLElement | null>(null);
  const feature = FEATURES.find((f) => f.key === shownKey) ?? null;

  const openFeature = useCallback((key: string) => {
    lastTile.current = document.activeElement as HTMLElement | null;
    setShownKey(key);
    setFeatureKey(key);
    if (history.state?.lpFeature !== key) {
      history.pushState(
        { ...history.state, lpFeature: key },
        "",
        `#feature-${key}`,
      );
    }
  }, []);

  const closeFeature = useCallback(() => {
    if (history.state?.lpFeature) history.back();
    else {
      // opened from a shared link: there is no entry of ours to go back to
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      setFeatureKey(null);
    }
  }, []);

  const demoFromFeature = useCallback(() => {
    closeFeature();
    setDemoOpen(true);
  }, [closeFeature]);

  useEffect(() => {
    const sync = () => {
      const m = location.hash.match(/^#feature-([\w-]+)$/);
      const key = m && FEATURES.some((f) => f.key === m[1]) ? m[1] : null;
      if (key) setShownKey(key);
      setFeatureKey(key);
    };
    sync(); // open straight away when the page is loaded with a feature link
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  // hand focus back to the tile that opened the page
  useEffect(() => {
    if (featureKey === null && lastTile.current) {
      lastTile.current.focus({ preventScroll: true });
      lastTile.current = null;
    }
  }, [featureKey]);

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
      <Platform onOpen={openFeature} />
      <Audience />
      <Features />
      <Valuation />
      <ScorePlus />
      <Promote />
      <Trust />
      <Pricing />
      <FinalCta />
      <LandingFooter />
      <FeaturePage
        feature={feature}
        open={featureKey !== null}
        onClose={closeFeature}
        onDemo={demoFromFeature}
      />
      <BookDemoModal open={demoOpen} onClose={closeDemo} />
    </div>
  );
}
