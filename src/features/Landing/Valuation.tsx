"use client";

import { useState } from "react";
import { useTween } from "./useTween";

const DEVICES: Array<[string, number]> = [
  ["iPhone 15 Pro 256GB", 624],
  ["iPhone 14 128GB", 344],
  ["Galaxy S24 128GB", 416],
  ["MacBook Air M2", 512],
  ["iPad 10th gen", 208],
];

const gbp = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");

export default function Valuation() {
  const [device, setDevice] = useState(0);
  const [cond, setCond] = useState("0.88");
  const [offer, setOffer] = useState("");

  const market = Math.round(DEVICES[device][1] * Number(cond));
  const suggested = Math.round(market * 0.7);
  const own = parseFloat(offer);
  const margin = market - own;

  const v1 = useTween(market);
  const v2 = useTween(suggested);

  return (
    <section className="sec" id="value">
      <div className="ct">
        <span className="eb">Live trade-in prices</span>
        <h2>
          Choose the model.
          <br />
          <span className="gx">We tell you what it’s worth.</span>
        </h2>
        <p className="sub">
          No searching around and no guessing. See today’s market value, then
          pay our suggested offer or set your own price before you buy.
        </p>
      </div>
      <div className="vw">
        <div className="vl">
          <label>
            Device
            <select
              id="vm"
              value={device}
              onChange={(e) => setDevice(Number(e.target.value))}
            >
              {DEVICES.map((d, i) => (
                <option key={d[0]} value={i}>
                  {d[0]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Condition
            <select
              id="vc"
              value={cond}
              onChange={(e) => setCond(e.target.value)}
            >
              <option value="1">Excellent</option>
              <option value="0.88">Good</option>
              <option value="0.72">Fair</option>
              <option value="0.45">Faulty</option>
            </select>
          </label>
          <label>
            Your own offer (£)
            <input
              id="vp"
              type="number"
              min="0"
              placeholder="Optional, e.g. 350"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
            />
          </label>
          <small style={{ color: "var(--mute)" }}>
            Sample values to show how it works.
          </small>
        </div>
        <div className="vr">
          <div>
            <small>Live market value</small>
            <b id="v1">{gbp(v1)}</b>
          </div>
          <div>
            <small>IMOSCAN suggested offer</small>
            <b id="v2">{gbp(v2)}</b>
          </div>
          <div>
            <small>Your margin at your offer</small>
            <b id="v3">
              {Number.isNaN(own)
                ? "Enter your offer"
                : (margin < 0 ? "-£" : "£") +
                  Math.abs(margin).toLocaleString("en-GB") +
                  (margin < 0 ? " (above market)" : "")}
            </b>
          </div>
        </div>
      </div>
    </section>
  );
}
