"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

export default function LandingNav({ onDemo }: { onDemo: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30);
      setMenuOpen(false);
    };
    const close = () => setMenuOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", close);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", close);
    };
  }, []);

  return (
    <nav className={scrolled ? "s" : ""}>
      <a className="logo" href="#top" aria-label="IMOSCAN home">
        <span className="lgi" role="img" aria-label="IMOSCAN"></span>
      </a>
      <div
        className={"mn2" + (menuOpen ? " o" : "")}
        id="mn2"
        onClick={() => setMenuOpen(false)}
      >
        <a href="#how">How it works</a>
        <a href="#platform">Features</a>
        <a href="#value">Price check</a>
        <a href="#audience">Buyers &amp; shops</a>
        <a href="#pricing">Pricing</a>
      </div>
      <div className="nr">
        <a
          className="demo"
          href="#demo"
          title="Book a demo"
          onClick={(e) => {
            e.preventDefault();
            onDemo();
          }}
        >
          Book a demo
        </a>
        <button
          className="tg"
          id="tg"
          type="button"
          aria-label="Switch light or dark theme"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <svg className="tsn" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4"></circle>
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"></path>
          </svg>
          <svg className="tmn" viewBox="0 0 24 24">
            <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path>
          </svg>
        </button>
        <Link
          className="acc"
          href="/auth/login"
          aria-label="Go to my account"
          title="Home / My account"
        >
          <svg viewBox="0 0 24 24">
            <path d="M3.5 11L12 3.5 20.5 11"></path>
            <path d="M5.5 9.5V20h13V9.5"></path>
            <path d="M10 20v-6h4v6"></path>
          </svg>
        </Link>
        <button
          className="bgr"
          id="bgr"
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((o) => !o);
          }}
        >
          <svg viewBox="0 0 24 24">
            <path d="M4 7h16M4 12h16M4 17h16"></path>
          </svg>
        </button>
      </div>
    </nav>
  );
}
