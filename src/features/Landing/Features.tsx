"use client";

import { useEffect, type CSSProperties as CSS } from "react";
import Icon from "./Icon";

export default function Features() {
  useEffect(() => {
    const $ = (id: string) => document.getElementById(id) as HTMLElement;
    const intervals: number[] = [];
    const observers: IntersectionObserver[] = [];
    const cleanups: Array<() => void> = [];

    const cnt = (el: HTMLElement | null, to: number, pre = "£", dp = 0) => {
      if (!el) return;
      const from = Number(el.dataset.v) || 0;
      el.dataset.v = String(to);
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - t0) / 800));
        const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
        el.textContent =
          pre +
          v.toLocaleString("en-GB", {
            minimumFractionDigits: dp,
            maximumFractionDigits: dp,
          });
        if (p < 1) requestAnimationFrame(step);
      };
      step(t0);
    };

    const typeTo = (el: HTMLElement, txt: string, ms = 70) => {
      el.textContent = "";
      let i = 0;
      const t = window.setInterval(() => {
        el.textContent = txt.slice(0, ++i);
        if (i >= txt.length) clearInterval(t);
      }, ms);
      intervals.push(t);
    };

    // per-card step handlers, keyed by the card's position in the bento grid
    const H: Record<number, (s: number) => void> = {
      0: (s) => {
        if (s === 1) typeTo($("dty"), "356782084912443");
        if (s === 3) cnt($("dsc"), 88, "");
      },
      1: (s) => {
        if (s === 1) cnt($("tv"), 330);
      },
      2: (s) => {
        if (s === 3) cnt($("pt"), 359.78, "£", 2);
        if (s === 4) $("pb").textContent = "Paid ✓";
        if (s === 1) {
          $("pt").textContent = "£0.00";
          $("pb").textContent = "Take payment";
          delete $("pt").dataset.v;
        }
      },
      5: (s) => {
        if (s === 2) cnt($("it"), 343, "£", 2);
        if (s === 1) {
          $("it").textContent = "£0.00";
          delete $("it").dataset.v;
        }
      },
      4: (s) => {
        $("rst").textContent = [
          "",
          "Booked in",
          "Diagnosing",
          "Repairing",
          "Ready",
        ][s];
      },
    };

    const cards = Array.from(
      document.querySelectorAll<HTMLElement>(".bc[data-loop]"),
    );
    cards.forEach((c, idx) => {
      const n = Number(c.dataset.loop);
      const hold = Number(c.dataset.hold) || 2300;
      let s = 0;
      let tm = 0;
      let live = false;
      const go = (v: number) => {
        s = v;
        c.dataset.s = String(v);
        H[idx]?.(v);
      };
      const run = () => {
        clearTimeout(tm);
        if (!live) return;
        tm = window.setTimeout(
          () => {
            go((s % n) + 1);
            run();
          },
          s === 0 ? 600 : s === n ? 3800 : hold,
        );
      };
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              c.classList.add("in");
              live = true;
              if (!s) go(0);
              run();
            } else {
              live = false;
              clearTimeout(tm);
            }
          }),
        { threshold: 0.3 },
      );
      io.observe(c);
      observers.push(io);
      const onMove = (e: MouseEvent) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--mx", e.clientX - r.left + "px");
        c.style.setProperty("--my", e.clientY - r.top + "px");
      };
      c.addEventListener("mousemove", onMove);
      cleanups.push(() => {
        clearTimeout(tm);
        c.removeEventListener("mousemove", onMove);
      });
    });

    // live multi-store ticker
    const MS = [2568, 2032, 1723];
    const HB = [
      [40, 55, 48, 70, 62, 85],
      [50, 42, 60, 52, 70, 64],
      [30, 48, 40, 58, 52, 66],
    ];
    HB.forEach((a, i) => {
      $("s" + i).innerHTML = a.map((h) => `<i style="--h:${h}%"></i>`).join("");
    });
    const mtick = () => {
      const i = Math.floor(Math.random() * 3);
      MS[i] += [23, 39, 71, 159, 279][Math.floor(Math.random() * 5)];
      MS.forEach((v, k) => cnt($("m" + k), v));
      const bars = $("s" + i).children;
      HB[i].push(30 + Math.random() * 65);
      HB[i].shift();
      Array.from(bars).forEach((b, k) =>
        (b as HTMLElement).style.setProperty("--h", HB[i][k] + "%"),
      );
    };
    mtick();
    intervals.push(
      window.setInterval(() => {
        const st = $("stores");
        if (st.classList.contains("in")) {
          const r = st.getBoundingClientRect();
          if (r.top < innerHeight && r.bottom > 0) mtick();
        }
      }, 2300),
    );

    return () => {
      intervals.forEach(clearInterval);
      observers.forEach((o) => o.disconnect());
      cleanups.forEach((f) => f());
    };
  }, []);

  return (
    <>
      <div className="zbz zv">
        <div className="zh" style={{ margin: "0" } as CSS}>
          <span className="eb">For shops and businesses</span>
          <h2>
            Everything your shop does,
            <br />
            <span className="gx">in one platform</span>
          </h2>
          <p>
            From the moment a device comes in to the moment the customer leaves
            a review. Watch each part work.
          </p>
        </div>
      </div>
      <section className="bs" id="features">
        <div className="bg">
          <article className="bc c7" data-loop="4">
            <div className="bt">
              <span className="chp">
                <Icon n="shield" />
                AI device check
              </span>
              <h3>Know the device before you buy it</h3>
              <p>
                Scan or type an IMEI or serial number. In seconds you see
                blacklist, iCloud, carrier and financing status in plain
                language.
              </p>
            </div>
            <div className="mu">
              <div className="inp">
                <Icon n="scan" />
                <span className="ty" id="dty"></span>
                <u></u>
              </div>
              <div className="dvb">
                <div>
                  <div
                    className="dvr ax t2"
                    style={{ transitionDelay: "0s" } as CSS}
                  >
                    <Icon n="shield" className="ok" />
                    <div>
                      <b>Blacklist status</b>
                      <small>Global registries</small>
                    </div>
                    <span className="stt ok">Clear</span>
                  </div>
                  <div
                    className="dvr ax t2"
                    style={{ transitionDelay: ".15s" } as CSS}
                  >
                    <Icon n="lock" className="ok" />
                    <div>
                      <b>Find My / iCloud lock</b>
                      <small>Activation status</small>
                    </div>
                    <span className="stt ok">Off</span>
                  </div>
                  <div
                    className="dvr ax t2"
                    style={{ transitionDelay: ".3s" } as CSS}
                  >
                    <Icon n="warn" className="wn" />
                    <div>
                      <b>Carrier financing</b>
                      <small>Payment plan check</small>
                    </div>
                    <span className="stt wn">Active</span>
                  </div>
                  <div
                    className="dvr ax t2"
                    style={{ transitionDelay: ".45s", margin: "0" } as CSS}
                  >
                    <Icon n="signal" className="ok" />
                    <div>
                      <b>SIM lock</b>
                      <small>Network status</small>
                    </div>
                    <span className="stt ok">Unlocked</span>
                  </div>
                </div>
                <div className="rgw ax t3">
                  <svg viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke="var(--line)"
                      strokeWidth="12"
                    ></circle>
                    <circle
                      className="rg"
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke="url(#gr)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      pathLength="1"
                    ></circle>
                    <defs>
                      <linearGradient id="gr">
                        <stop offset="0" stopColor="#92cc41"></stop>
                        <stop offset="1" stopColor="#c3f55a"></stop>
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="tn">
                    <span id="dsc">0</span>
                    <small>Low risk</small>
                  </div>
                </div>
              </div>
              <div className="vd ax t4">
                <Icon n="check" />
                Safe to buy, but ask for proof the finance is settled
              </div>
            </div>
          </article>

          <article className="bc c5" data-loop="3">
            <div className="bt">
              <span className="chp">
                <Icon n="chart" />
                Live trade-in prices
              </span>
              <h3>Type the model. See what it’s worth.</h3>
              <p>
                Today’s market value, your suggested offer and your margin,
                before you commit.
              </p>
            </div>
            <div className="mu">
              <div className="sel">
                <span>iPhone 13 · 128GB</span>
                <small>Good condition ▾</small>
              </div>
              <div className="val ax t1">
                <small>Live market value</small>
                <b id="tv">£0</b>
                <em>+2.4% this week</em>
              </div>
              <svg
                className="chart"
                viewBox="0 0 300 110"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="ar" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0"
                      stopColor="#92cc41"
                      stopOpacity=".45"
                    ></stop>
                    <stop offset="1" stopColor="#92cc41" stopOpacity="0"></stop>
                  </linearGradient>
                </defs>
                <path
                  className="ax t2"
                  d="M0 92C40 88 60 62 100 66S160 34 200 40S260 16 300 8V110H0Z"
                  fill="url(#ar)"
                ></path>
                <path
                  className="dw t2"
                  pathLength="1"
                  d="M0 92C40 88 60 62 100 66S160 34 200 40S260 16 300 8"
                  fill="none"
                  stroke="#5f9a12"
                  strokeWidth="3"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                ></path>
              </svg>
              <div className="pl ax t3">
                <div>
                  Suggested offer<b>£230</b>
                </div>
                <div>
                  Margin at £240<b style={{ color: "#2f8a2f" } as CSS}>£90</b>
                </div>
              </div>
            </div>
          </article>

          <article className="bc c4" data-loop="4">
            <div className="bt">
              <span className="chp">
                <Icon n="cart" />
                Smart EPOS
              </span>
              <h3>Checkout with nothing to type</h3>
              <p>Products and customers are preloaded. Tap, scan, pay.</p>
            </div>
            <div className="mu">
              <div className="tiles">
                <div className="tile">
                  <Icon n="phone" />
                  Phones
                  <div className="tile hl ax t1">
                    <Icon n="phone" />
                    Phones
                  </div>
                </div>
                <div className="tile">
                  <Icon n="audio" />
                  Audio
                </div>
                <div className="tile">
                  <Icon n="case" />
                  Cases
                </div>
                <div className="tile">
                  <Icon n="wrench" />
                  Repairs
                </div>
                <div className="tile">
                  <Icon n="swap" />
                  Trade-in
                </div>
                <div className="tile">
                  <Icon n="user" />
                  Customer
                </div>
              </div>
              <div className="cr2 ax t2">
                <div className="ci">
                  <span>iPhone 14 · 128GB</span>
                  <b>£343.00</b>
                </div>
                <div className="ci">
                  <span>Case</span>
                  <b>£10.39</b>
                </div>
                <div className="ci">
                  <span>Screen protector</span>
                  <b>£6.39</b>
                </div>
              </div>

              <div className="pay ax t3">
                <div>
                  Total
                  <br />
                  <b id="pt">£0.00</b>
                </div>
                <span>
                  <em style={{ fontStyle: "normal" } as CSS} id="pb">
                    Take payment
                  </em>
                </span>
              </div>
            </div>
          </article>

          <article className="bc c4" data-loop="4">
            <div className="bt">
              <span className="chp">
                <Icon n="box" />
                Fast inventory
              </span>
              <h3>Add stock in seconds</h3>
              <p>Pick the model. The catalogue fills in everything else.</p>
            </div>
            <div className="mu">
              <div className="fr">
                <small>Model</small>
                <div className="vv">
                  <span className="skl t1"></span>
                  <b className="ax t1">Galaxy S24 · 256GB</b>
                </div>
              </div>
              <div className="fr">
                <small>Barcode</small>
                <div className="vv">
                  <span className="skl t2"></span>
                  <b className="ax t2">8806095 123456</b>
                </div>
              </div>
              <div className="fr">
                <small>Specs</small>
                <div className="vv">
                  <span className="skl t3"></span>
                  <b className="ax t3">6.2″ · 5G · Onyx</b>
                </div>
              </div>
              <div className="fr">
                <small>Photos</small>
                <div className="vv">
                  <span className="skl t3"></span>
                  <b className="ax t3">4 images added</b>
                </div>
              </div>
              <div className="ok2 ax t4">
                <Icon n="check" />
                Ready to sell · added in 12s
              </div>
            </div>
          </article>

          <article className="bc c4" data-loop="4" data-hold="2600">
            <div className="bt">
              <span className="chp">
                <Icon n="wrench" />
                Repairs
              </span>
              <h3>Repairs customers can follow</h3>
              <p>
                Live status, parts from stock and an instant message when it’s
                ready.
              </p>
            </div>
            <div className="mu">
              <div className="jb">
                <div>
                  <b>Repair #1042 · iPhone 12</b>
                  <small>Screen replacement</small>
                </div>
                <span className="stt bll" id="rst">
                  Booked in
                </span>
              </div>
              <div className="stp">
                <div>
                  <i>
                    <Icon n="doc" />
                  </i>
                  Booked
                </div>
                <div>
                  <i>
                    <Icon n="search" />
                  </i>
                  Diagnose
                </div>
                <div>
                  <i>
                    <Icon n="wrench" />
                  </i>
                  Repair
                </div>
                <div>
                  <i>
                    <Icon n="check" />
                  </i>
                  Ready
                </div>
              </div>
              <div className="bub ax t4">
                <Icon n="chat" />
                SMS sent: your phone is ready to collect
              </div>
            </div>
          </article>

          <article
            className="bc c6"
            style={
              {
                background:
                  "linear-gradient(135deg,#eaf9c9,#dcf0ef 55%,#cfe0fb)",
                borderColor: "#d7e8c0",
              } as CSS
            }
            data-loop="4"
          >
            <div className="bt">
              <span className="chp" style={{ background: "#ffffffaa" } as CSS}>
                <Icon n="doc" />
                Smart invoices
              </span>
              <h3>Invoices that fill themselves in</h3>
              <p style={{ color: "#445066" } as CSS}>
                Customer, device, IMEI, warranty and payment details appear
                automatically. Send in one tap.
              </p>
            </div>
            <div className="doc">
              <div className="dh">
                Invoice INV-10482<small>Today</small>
              </div>
              <div className="ln2">
                <Icon n="user" />
                <span className="vv">
                  <span className="skl t1"></span>
                  <b className="ax t1" style={{ fontWeight: "600" } as CSS}>
                    Maria Santos
                  </b>
                </span>
                <span></span>
              </div>
              <div className="ln2">
                <Icon n="phone" />
                <span className="vv">
                  <span className="skl t1"></span>
                  <b className="ax t1" style={{ fontWeight: "600" } as CSS}>
                    iPhone 14 · IMEI 3567…2443
                  </b>
                </span>
                <b className="ax t1">£343</b>
              </div>
              <div className="ln2">
                <Icon n="shield" />
                <span className="vv">
                  <span className="skl t2"></span>
                  <b className="ax t2" style={{ fontWeight: "600" } as CSS}>
                    12-month warranty
                  </b>
                </span>
                <b className="ax t2">Incl.</b>
              </div>
              <div className="tot ax t2">
                <span>Total</span>
                <span id="it">£0.00</span>
              </div>
              <div className="stamp ax t3">PAID</div>
              <div className="snx">
                <span
                  className="ax t4"
                  style={{ transitionDelay: "0s" } as CSS}
                >
                  <Icon n="mail" />
                  Email
                </span>
                <span
                  className="ax t4"
                  style={{ transitionDelay: ".12s" } as CSS}
                >
                  <Icon n="chat" />
                  SMS
                </span>
                <span
                  className="ax t4"
                  style={{ transitionDelay: ".24s" } as CSS}
                >
                  <Icon n="print" />
                  Print
                </span>
              </div>
            </div>
          </article>

          <article className="bc c6 dk2" data-loop="4">
            <div className="aur">
              <i></i>
              <i></i>
              <i></i>
            </div>
            <div className="bt">
              <span className="chp">
                <Icon n="nfc" />
                Staff attendance
              </span>
              <h3>NFC attendance and automatic wages</h3>
              <p>
                Staff tap in, you see who is working, and wages come from real
                hours.
              </p>
            </div>
            <div className="mu">
              <div className="nfc">
                <i></i>
                <i></i>
                <i></i>
                <b>
                  <Icon n="nfc" />
                </b>
              </div>
              <div className="sf ax t1">
                <em style={{ background: "#c3f55a" } as CSS}>S</em>Sam Turner
                <span>Clocked in 09:02</span>
              </div>
              <div className="sf ax t2">
                <em style={{ background: "#6c9cf6" } as CSS}>P</em>Priya Kaur
                <span>Clocked in 09:05</span>
              </div>
              <div className="sf ax t3">
                <em style={{ background: "#b9a8f5" } as CSS}>D</em>Dan Okafor
                <span>Clocked in 09:11</span>
              </div>
              <div className="rt ax t4">
                <i className="g"></i>
                <i className="b"></i>
                <i className="g"></i>
                <i></i>
                <i className="b"></i>
                <i className="g"></i>
                <i></i>
                <i className="b"></i>
                <i></i>
                <i className="g"></i>
                <i className="g"></i>
                <i className="b"></i>
                <i></i>
                <i className="g"></i>
              </div>
            </div>
          </article>

          <article className="bc c12 dk2" id="stores" data-loop="3">
            <div className="aur">
              <i></i>
              <i></i>
              <i></i>
            </div>
            <div className="bw">
              <div className="bt">
                <span className="chp">
                  <Icon n="store" />
                  Multi-store control
                </span>
                <h3 style={{ fontSize: "clamp(28px,3.4vw,46px)" } as CSS}>
                  Every store, live, from one click.
                </h3>
                <p>
                  Sales, staff and cash for every location on one screen. No
                  phone calls and no waiting for end-of-day reports.
                </p>
              </div>
              <div className="sgr">
                <div className="sgt">
                  <small>
                    Central London<u>LIVE</u>
                  </small>
                  <b id="m0">£0</b>
                  <div className="spk" id="s0"></div>
                </div>
                <div className="sgt">
                  <small>
                    Birmingham<u>LIVE</u>
                  </small>
                  <b id="m1">£0</b>
                  <div className="spk" id="s1"></div>
                </div>
                <div className="sgt">
                  <small>
                    Manchester<u>LIVE</u>
                  </small>
                  <b id="m2">£0</b>
                  <div className="spk" id="s2"></div>
                </div>
              </div>
            </div>
            <p
              className="note"
              style={
                { color: "#7b8aa0", margin: "0", position: "relative" } as CSS
              }
            >
              Sample data for illustration.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
