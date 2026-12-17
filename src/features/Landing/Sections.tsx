import Link from "next/link";
import type { CSSProperties as CSS } from "react";
import Icon from "./Icon";

const SHOPS = [
  "MKD",
  "MZ&Tech",
  "Mobilink",
  "Mobit Mobile",
  "Cell Exchange",
  "MK-Distributions",
  "ÉCLAT",
  "Ayat Mobile",
];
const MARQUEE = [
  "AI IMEI and serial checks",
  "Live trade-in prices",
  "Smart EPOS",
  "NFC staff attendance",
  "Automatic staff wages",
  "Repair tracking",
  "Smart invoices",
  "Multi-store dashboard",
  "Score+ Google review requests",
  "Preloaded product data",
  "E-commerce site (coming soon)",
];

export function Marquee() {
  return (
    <div className="mq">
      <div className="mt" id="mt">
        {[...MARQUEE, ...MARQUEE].map((x, i) => (
          <span key={i}>{x}</span>
        ))}
      </div>
    </div>
  );
}

export function HowItWorks() {
  return (
    <section className="zs" id="how">
      <div className="zh zv">
        <span className="eb">4 Steps to</span>
        <h2>
          Verify any <span className="gx">device</span>
        </h2>
      </div>
      <div className="zst">
        <div className="zv" style={{ "--d": "0s" } as CSS}>
          <span className="n">01</span>
          <div className="ic">
            <Icon n="search" />
          </div>
          <h3>Scan IMEI / Serial</h3>
          <p>
            Scan or type the device’s IMEI or serial number to start the check.
          </p>
        </div>
        <div className="zv" style={{ "--d": ".12s" } as CSS}>
          <span className="n">02</span>
          <div className="ic">
            <Icon n="info" />
          </div>
          <h3>View device info</h3>
          <p>Full details on the model, specification and warranty status.</p>
        </div>
        <div className="zv" style={{ "--d": ".24s" } as CSS}>
          <span className="n">03</span>
          <div className="ic">
            <Icon n="alert" />
          </div>
          <h3>Check blacklist status</h3>
          <p>
            See at once if it is reported lost, stolen, financed or blacklisted.
          </p>
        </div>
        <div className="zv" style={{ "--d": ".36s" } as CSS}>
          <span className="n">04</span>
          <div className="ic">
            <Icon n="dollar" />
          </div>
          <h3>See market value</h3>
          <p>Real-time market value, so you know exactly what it is worth.</p>
        </div>
      </div>
    </section>
  );
}

export function RiskWarning() {
  return (
    <section className="zs zsr">
      <div className="zrk zv">
        <i className="zpu"></i>
        <i className="zpu"></i>
        <i className="zpu"></i>
        <i className="zwash"></i>
        <div>
          <span className="zw">
            <Icon n="warn" />
            Important warning
          </span>
          <p className="l">
            Every year, millions of stolen and blacklisted devices are sold to
            unsuspecting buyers. Don’t become a victim. A simple IMEI check can
            save you hundreds of pounds and protect you from legal trouble.
          </p>
          <ul className="zbl">
            <li>
              <Icon n="x" />
              Stolen devices can be seized by authorities
            </li>
            <li>
              <Icon n="x" />
              Blacklisted phones cannot connect to networks
            </li>
            <li>
              <Icon n="x" />
              Counterfeit devices have no warranty cover
            </li>
          </ul>
        </div>
        <div className="zrr" id="zrr">
          <h4>
            <Icon n="shield" />
            Risk report
          </h4>
          <div className="zri r">
            <Icon n="ban" />
            <b>Blacklist status</b>
            <span className="t">Blacklisted</span>
          </div>
          <div className="zri r">
            <Icon n="lock" />
            <b>iCloud lock</b>
            <span className="t">Locked</span>
          </div>
          <div className="zri g">
            <Icon n="check" />
            <b>Warranty</b>
            <span className="t">Active</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Platform() {
  return (
    <section className="zs" id="platform">
      <div className="zqh zv">
        <span className="zqe">Much more than a device check</span>
        <h2>
          The all-in-one platform that
          <br />
          <span className="gx">runs your business</span>
        </h2>
        <p>
          Device checks are where IMOSCAN started. Today it runs the whole shop:
          stock, sales, repairs, staff, invoices, customers and every store, all
          connected and all preloaded so nobody has to{" "}
          <b
            style={
              {
                fontWeight: "800",
                color: "#1c3a05",
                background: "#dcf7a3",
                padding: ".05em .35em",
                borderRadius: "6px",
              } as CSS
            }
          >
            type
          </b>
          .
        </p>
      </div>
      <div className="zqm">
        <div className="zqo zv">
          <div className="zqr r1"></div>
          <div className="zqr r2"></div>
          <div className="zqr r3"></div>
          <div className="zqhub">
            <span className="zqi" role="img" aria-label="IMOSCAN"></span>
          </div>
          <div className="zqorb">
            <div className="zqc" style={{ "--a": "0deg" } as CSS}>
              <span>
                <Icon n="box" />
                Inventory
              </span>
            </div>
            <div className="zqc" style={{ "--a": "45deg" } as CSS}>
              <span>
                <Icon n="wrench" />
                Repairs
              </span>
            </div>
            <div className="zqc" style={{ "--a": "90deg" } as CSS}>
              <span>
                <Icon n="cart" />
                EPOS
              </span>
            </div>
            <div className="zqc" style={{ "--a": "135deg" } as CSS}>
              <span>
                <Icon n="nfc" />
                Staff NFC
              </span>
            </div>
            <div className="zqc" style={{ "--a": "180deg" } as CSS}>
              <span>
                <Icon n="doc" />
                Invoices
              </span>
            </div>
            <div className="zqc" style={{ "--a": "225deg" } as CSS}>
              <span>
                <Icon n="store" />
                Multi-stores
              </span>
            </div>
            <div className="zqc" style={{ "--a": "270deg" } as CSS}>
              <span>
                <Icon n="chart" />
                Trade-in
              </span>
            </div>
            <div className="zqc" style={{ "--a": "315deg" } as CSS}>
              <span>
                <Icon n="star" />
                Score+
              </span>
            </div>
          </div>
        </div>
        <div className="zqs2 zv" style={{ "--d": ".15s" } as CSS}>
          <div className="zqk">
            <b data-n="8" data-s="+">
              0
            </b>
            <span>major business tools for gadget businesses</span>
          </div>
          <div className="zqk">
            <b data-n="1">0</b>
            <span>
              place for all your invoices: purchase, sales and delivery
            </span>
          </div>
          <div className="zqk">
            <b data-n="1">0</b>
            <span>login for all of your stores</span>
          </div>
          <div className="zqk">
            <b>Minimal</b>
            <span>
              typing to add stock, thanks to the built-in product catalogue
            </span>
          </div>
        </div>
      </div>
      <div className="zqg">
        <div className="zqt zv c-l" style={{ "--d": "0.0s" } as CSS}>
          <i>
            <Icon n="box" />
          </i>
          <h4>Inventory</h4>
          <p>
            Plugged into a world product catalogue: pick the model and specs,
            images and barcodes fill in.
          </p>
        </div>
        <div className="zqt zv c-b" style={{ "--d": "0.08s" } as CSS}>
          <i>
            <Icon n="wrench" />
          </i>
          <h4>Repairs</h4>
          <p>Book in, track live, notify customers by SMS and email.</p>
        </div>
        <div className="zqt zv c-v" style={{ "--d": "0.16s" } as CSS}>
          <i>
            <Icon n="cart" />
          </i>
          <h4>EPOS and checkout</h4>
          <p>Walk-in, repair, delivery, online and returns. Nothing to type.</p>
        </div>
        <div className="zqt zv c-t" style={{ "--d": "0.24s" } as CSS}>
          <i>
            <Icon n="nfc" />
          </i>
          <h4>NFC attendance</h4>
          <p>Staff tap in and out. See who is working right now.</p>
        </div>
        <div className="zqt zv c-a" style={{ "--d": "0.0s" } as CSS}>
          <i>
            <Icon n="star" />
          </i>
          <h4>Score+</h4>
          <p>
            Turn happy customers into local reviews. You choose who is asked.
          </p>
        </div>
        <div className="zqt zv c-l" style={{ "--d": "0.08s" } as CSS}>
          <i>
            <Icon n="doc" />
          </i>
          <h4>Smart invoices</h4>
          <p>Auto-filled, QR-verified, sent by email, SMS or print.</p>
        </div>
        <div className="zqt zv c-b" style={{ "--d": "0.16s" } as CSS}>
          <i>
            <Icon n="bolt" />
          </i>
          <h4>AI business insights</h4>
          <p>
            AI-powered insights on sales, stock and staff, so you know what to
            do next.
          </p>
        </div>
        <div className="zqt zv c-v" style={{ "--d": "0.24s" } as CSS}>
          <i>
            <Icon n="chart" />
          </i>
          <h4>Live trade-in prices</h4>
          <p>Type the model. See market value, offer and margin.</p>
        </div>
        <div className="zqt zv c-t" style={{ "--d": "0.0s" } as CSS}>
          <i>
            <Icon n="store" />
          </i>
          <h4>Multi-store control</h4>
          <p>All shops, sales, cash and staff live from one screen.</p>
        </div>
        <div className="zqt zv c-a" style={{ "--d": "0.08s" } as CSS}>
          <em className="zqb zqs">COMING SOON</em>
          <i>
            <Icon n="globe" />
          </i>
          <h4>E-commerce site</h4>
          <p>A ready-made online shop that syncs with your stock.</p>
        </div>
        <div className="zqt zv c-l" style={{ "--d": "0.16s" } as CSS}>
          <i>
            <Icon n="badge" />
          </i>
          <h4>Certificates and warranty</h4>
          <p>Verified certificates and warranty records for every sale.</p>
        </div>
        <div className="zqt zv c-v" style={{ "--d": "0.0s" } as CSS}>
          <i>
            <Icon n="rpt" />
          </i>
          <h4>Automated reports</h4>
          <p>
            A daily report emailed to you every day, plus a monthly deep dive
            with business insights and a health score.
          </p>
        </div>
      </div>
    </section>
  );
}

export function Audience() {
  return (
    <section className="zs twz" id="audience">
      <div className="twh">
        <span className="twe">
          <svg viewBox="0 0 24 24">
            <circle cx="9" cy="8" r="3"></circle>
            <path d="M3.5 19c.5-3.2 2.7-5 5.5-5s5 1.8 5.5 5"></path>
            <circle cx="17" cy="9" r="2.4"></circle>
            <path d="M16 14.2c2.6-.3 4.4 1.2 4.9 4.3"></path>
          </svg>
          Two ways to use IMOSCAN
        </span>
        <h2>
          One platform for <span className="gx">buyers and shops</span>
        </h2>
      </div>
      <div className="twg">
        <article className="twc">
          <div className="twt">
            <span className="twi">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="3.6"></circle>
                <path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"></path>
              </svg>
            </span>
            <em>For individuals</em>
          </div>
          <h3>Check before you buy</h3>
          <p>
            Know in seconds that a phone, laptop or tablet is not blacklisted,
            stolen or locked. No shop or subscription needed.
          </p>
          <ul>
            <li>
              <i>✓</i>
              <div>
                <b>Blacklist and stolen status</b>
                <span>Checked against global registries</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>iCloud and Find My lock</b>
                <span>Know if it can be activated</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>Carrier, finance and SIM lock</b>
                <span>No surprise payments owed</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>Market value and risk score</b>
                <span>Do not overpay for a risky device</span>
              </div>
            </li>
          </ul>
          <a className="twb" href="#top">
            Check a device<span>→</span>
          </a>
        </article>
        <article className="twc s">
          <div className="twt">
            <span className="twi">
              <svg viewBox="0 0 24 24">
                <path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3M10 20v-5h4v5"></path>
              </svg>
            </span>
            <em>For shops</em>
          </div>
          <h3>Run the whole shop from one screen</h3>
          <p>
            Safe buying, live trade-in prices, selling, repairs, staff and every
            store, all in one system.
          </p>
          <ul>
            <li>
              <i>✓</i>
              <div>
                <b>Check every device you buy</b>
                <span>
                  Bulk checks and AI risk scores{" "}
                  <em className="twtc">T&amp;Cs apply</em>
                </span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>EPOS, inventory and invoices</b>
                <span>Preloaded data, nothing to type</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>Repairs booked and tracked</b>
                <span>Customers get live SMS and email updates</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>Live trade-in prices</b>
                <span>Market value, offer and margin in seconds</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>NFC clock-in and automatic wages</b>
                <span>Hours and wages from real clock-ins</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>Smart invoices with certificates</b>
                <span>Issue a verified certificate before payment</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>Reports that arrive by themselves</b>
                <span>Daily, weekly and monthly, with a health score</span>
              </div>
            </li>
            <li>
              <i>✓</i>
              <div>
                <b>All stores live, plus Score+</b>
                <span>Sales, staff, cash and Google reviews</span>
              </div>
            </li>
          </ul>
          <a className="twb" href="#features">
            See every shop feature<span>→</span>
          </a>
        </article>
      </div>
    </section>
  );
}

export function Promote() {
  return (
    <section className="sec ct" style={{ paddingTop: "10px" } as CSS}>
      <span className="eb pbz">Promote your business</span>
      <h2>
        We help you get found,
        <br />
        <span className="gx">not just get paid</span>
      </h2>
      <p className="sub">
        Score+ is part of how IMOSCAN helps your shop grow, online and on the
        high street.
      </p>
      <div className="grid">
        <div className="card in">
          <i>
            <Icon n="star" />
          </i>
          <h3>More Google reviews</h3>
          <p>
            Ask at the right moment, straight from the sale, and watch your
            review count build over time.
          </p>
        </div>
        <div className="card in">
          <i>
            <Icon n="store" />
          </i>
          <h3>A stronger shop presence</h3>
          <p>
            We help promote how your physical store appears online, so customers
            see a professional business before they walk in.
          </p>
        </div>
        <div className="card in">
          <i>
            <Icon n="lock" />
          </i>
          <h3>You stay in control</h3>
          <p>
            Choose exactly who is asked for feedback. Nothing is sent without
            your say-so.
          </p>
        </div>
      </div>
    </section>
  );
}

export function Trust() {
  return (
    <section
      className="sec ct"
      id="trust"
      style={{ paddingTop: "10px" } as CSS}
    >
      <span className="eb">Our customers</span>
      <h2>
        Hear from the shops
        <br />
        <span className="gx">that use IMOSCAN</span>
      </h2>
      <p className="sub">Trusted by phone shops and repair centres.</p>
      <div className="tmq" aria-label="Shops that use IMOSCAN">
        <div className="tmt">
          {[...SHOPS, ...SHOPS].map((name, i) => (
            <div
              className="tmb"
              key={i}
              style={{ "--o": `${(i % SHOPS.length) * 0.6}s` } as CSS}
              aria-hidden={i >= SHOPS.length || undefined}
            >
              <b>{name}</b>
              <div className="tms">
                {[0, 1, 2, 3, 4].map((k) => (
                  <i key={k} style={{ "--k": k } as CSS} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section
      className="sec ct"
      id="pricing"
      style={{ paddingTop: "20px" } as CSS}
    >
      <span className="eb">Pricing</span>
      <h2>
        Flexible pricing
        <br />
        <span className="gx">that fits your needs</span>
      </h2>
      <p className="sub">
        Pay as you go, or run your whole shop on IMOSCAN EPOS.
      </p>
      <div className="pr">
        <div className="pc a">
          <span className="fl">MOST FLEXIBLE</span>
          <h3>Pay as you go</h3>
          <div className="pp">$3–$30 credits</div>
          <small>No monthly subscription</small>
          <ul>
            <li>Smart invoices</li>
            <li>AI-powered report checks</li>
            <li>View old reports</li>
            <li>Download certificates</li>
            <li>Buy credits anytime</li>
          </ul>
          <Link className="pcb" href="/auth/sign-up">
            Top up credits
          </Link>
          <em className="pcn">From $3, no subscription</em>
        </div>
        <div className="pc b">
          <span className="fl">POPULAR</span>
          <h3>IMOSCAN Business</h3>
          <div className="pp">£29.99 / month</div>
          <small>per location</small>
          <ul>
            <li>Complete EPOS and checkout</li>
            <li>Unlimited invoices</li>
            <li>Smart inventory, far faster than manual entry</li>
            <li>Repair booking and management</li>
            <li>Automatic daily reports, emailed to you every day</li>
            <li>Monthly business insights and health report</li>
            <li>Staff NFC attendance and automatic wages</li>
            <li>Customer records and SMS / email updates</li>
            <li>Live trade-in prices and margins</li>
            <li>Monitor all stores from one page</li>
          </ul>
          <Link className="pcb" href="/auth/sign-up">
            Start your 30 days free trial
          </Link>
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="cta">
      <h2>
        Every device verified.
        <br />
        <span className="gx">Every task automated.</span>
      </h2>
      <p>
        You run the business. We <mark className="mk">handle</mark> the backend.
      </p>
      <Link className="btn d" href="/auth/sign-up">
        Get started
      </Link>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer>
      <div>
        <span className="logo">
          <span className="lgi" role="img" aria-label="IMOSCAN"></span>
        </span>
        <p>
          The all-in-one platform for phone shops and repair centres: AI device
          checks, EPOS, repairs, invoices, staff and multi-store control.
        </p>
      </div>
      <div>
        <b>Company</b>
        <Link href="/about">About</Link>
        <Link href="/contact-us">Contact</Link>
      </div>
      <div>
        <b>Resources</b>
        <Link href="/faqs">FAQs</Link>
        <Link href="/terms-conditions">Terms &amp; Conditions</Link>
        <Link href="/privacy-policy">Privacy Policy</Link>
      </div>
      <div className="cp2">
        © {new Date().getFullYear()} IMOSCAN. All rights reserved.
      </div>
    </footer>
  );
}
