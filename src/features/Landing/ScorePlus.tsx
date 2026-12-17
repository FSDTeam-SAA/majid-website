"use client";

import { useEffect, useRef, useState } from "react";
import { useTween } from "./useTween";

type Status = "idle" | "sending" | "sent" | "got";

const CUSTOMERS: Array<[string, string, number]> = [
  ["Sam T.", "INV-20261126-0630", 299],
  ["Priya K.", "INV-20261126-8355", 799],
  ["Daniel O.", "INV-20261124-1054", 35],
  ["Hannah W.", "INV-20261124-2811", 70],
];

export default function ScorePlus() {
  const [status, setStatus] = useState<Status[]>(CUSTOMERS.map(() => "idle"));
  const [requests, setRequests] = useState(0);
  const [reviews, setReviews] = useState(0);
  const [emailShown, setEmailShown] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  const send = (i: number) => {
    const set = (s: Status) =>
      setStatus((cur) => cur.map((x, k) => (k === i ? s : x)));
    set("sending");
    timers.current.push(
      window.setTimeout(() => {
        set("sent");
        setEmailShown(true);
        setRequests((n) => n + 1);
      }, 800),
      window.setTimeout(() => {
        set("got");
        setReviews((n) => n + 1);
      }, 3600),
    );
  };

  const n1 = Math.round(useTween(requests));
  const n2 = Math.round(useTween(reviews));

  return (
    <section className="sec sp" id="score">
      <div>
        <span className="lgc">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lg" src="/landing/scoreplus.png" alt="Score+" />
          <small>powered by imoscan</small>
        </span>
        <h2>
          Turn happy customers
          <br />
          <span className="gx">into Google reviews</span>
        </h2>
        <p>
          After a sale, you choose which customers to ask. Score+ sends them a
          branded email with a one-tap link to review your shop on Google, and
          shows you who has and hasn’t left a review.
        </p>
        <ul className="bl">
          <li>
            You decide who gets a request, so you only ask the customers you
            want to
          </li>
          <li>Every invoice shows its review status at a glance</li>
          <li>Your shop’s name and branding on every email</li>
        </ul>
        <div className="sts">
          <div>
            <b id="n1">{n1}</b>
            <small>Requests sent</small>
          </div>
          <div>
            <b id="n2">{n2}</b>
            <small>Reviews received</small>
          </div>
        </div>
      </div>
      <div>
        <div className="tx" id="tl">
          {CUSTOMERS.map(([name, inv, amt], i) => {
            const s = status[i];
            return (
              <div className="tr" key={inv}>
                <div>
                  <b>{name}</b>
                  <small>{inv} · Cash</small>
                </div>
                <div className="rt2">
                  <span className="amt">+£{amt}</span>
                  <span
                    className={
                      s === "idle"
                        ? "chip w st"
                        : s === "got"
                          ? "chip st got"
                          : "chip st sent"
                    }
                  >
                    {s === "idle"
                      ? "No review recorded"
                      : s === "sending"
                        ? "Sending…"
                        : s === "sent"
                          ? "Request sent"
                          : "★★★★★ Review received"}
                  </span>
                  <button
                    className="snd"
                    type="button"
                    disabled={s !== "idle"}
                    aria-label={`Send review request to ${name}`}
                    onClick={() => send(i)}
                  >
                    Send request ➤
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className={"em" + (emailShown ? " show" : "")} id="em">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lg" src="/landing/scoreplus.png" alt="Score+" />
          <small>powered by imoscan</small>
          <h3>Your experience matters.</h3>
          <p>
            Thank you for choosing us. How did we do? We’d appreciate an honest
            review on Google. Your feedback helps us improve and helps other
            customers decide where to shop.
          </p>
          <div className="gb">Share your experience on Google</div>
        </div>
        <p className="note" style={{ textAlign: "center" }}>
          Try it: press “Send request” on a customer. Demo with sample
          customers.
        </p>
      </div>
    </section>
  );
}
