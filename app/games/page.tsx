"use client";

import { useEffect, useState } from "react";
import {
  claimBwPaymentAction,
  getBwPaymentOptionsAction,
  getBwPreviewAction,
  getBwQuestionsAction,
  getBwStateAction,
  getMySlipsAction,
  prepareBwPaymentAction,
  startPayfastCheckoutAction,
  submitBwSlipAction,
} from "@/app/actions";
import { useLang } from "@/components/LangProvider";
import type { DictKey } from "@/lib/dict";
import type { BwGame, BwGameState, BwPayMethod, BwQuestion, BwSlip } from "@/lib/types";

type View = "home" | "play" | "pay" | "confirm" | "myslips" | "slipdetail" | "winners";
type PayOptions = { shapId: string; shapName: string; cash: boolean; payfast: boolean; price: number };
type Payment = { ref: string; amount: number; tickets: string[] };
type BwState = { ceremony: BwGameState; reception: BwGameState };
type BwQuestions = { ceremony: BwQuestion[]; reception: BwQuestion[] };

const MY_SLIPS_KEY = "ra-bw-slips";

function readMySlipIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(MY_SLIPS_KEY) || "[]");
  } catch {
    return [];
  }
}
function addMySlipId(id: string) {
  const ids = readMySlipIds();
  window.localStorage.setItem(MY_SLIPS_KEY, JSON.stringify([...ids, id]));
}

/** Builds a real HTML form and submits it — the standard way to redirect a browser to PayFast's hosted checkout. */
function redirectToPayfast(processUrl: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = processUrl;
  for (const [k, v] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = k;
    input.value = v;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export default function GamesPage() {
  const { tEn } = useLang();
  const [view, setView] = useState<View>("home");
  const [game, setGame] = useState<BwGame>("ceremony");
  const [bwState, setBwState] = useState<BwState | null>(null);
  const [bwQuestions, setBwQuestions] = useState<BwQuestions | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [name, setName] = useState("");
  const [returnTickets, setReturnTickets] = useState<string[]>([]);
  const [returnStatus, setReturnStatus] = useState<"cancelled" | "pending" | "paid" | null>(null);
  const [paying, setPaying] = useState(false);
  const [mySlips, setMySlips] = useState<BwSlip[]>([]);
  const [detailSlip, setDetailSlip] = useState<BwSlip | null>(null);
  const [payOptions, setPayOptions] = useState<PayOptions | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [claimed, setClaimed] = useState<BwPayMethod | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  // /games?preview=1 while logged in as admin: rounds open for the couple only, slips are marked TEST.
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    getBwStateAction().then(setBwState);
    getBwQuestionsAction().then(setBwQuestions);
    getBwPaymentOptionsAction().then(setPayOptions);
    if (new URLSearchParams(window.location.search).get("preview") === "1") getBwPreviewAction().then(setPreview);

    // Handle the redirect back from PayFast (return_url / cancel_url).
    const params = new URLSearchParams(window.location.search);
    // paid / cancelled carry the payment reference (older links: a single slip id).
    const paidRef = params.get("paid");
    const cancelledId = params.get("cancelled");
    if (paidRef) {
      setReturnStatus("pending");
      setView("confirm");
      let attempts = 0;
      const poll = async () => {
        const slips = (await getMySlipsAction(readMySlipIds())).filter((x) => x.payRef === paidRef || x.id === paidRef);
        if (slips.length > 0) {
          setReturnTickets(slips.map((x) => x.ticket));
          if (slips.every((x) => x.paid)) {
            setReturnStatus("paid");
            return;
          }
        }
        attempts++;
        if (attempts < 6) setTimeout(poll, 2000);
      };
      poll();
    } else if (cancelledId) {
      setReturnStatus("cancelled");
      setView("confirm");
    }
  }, []);

  const questions = bwQuestions?.[game] || [];
  const answered = Object.keys(answers).length;

  const refreshMySlips = async () => {
    const ids = readMySlipIds();
    const slips = await getMySlipsAction(ids);
    setMySlips(slips.sort((a, b) => b.createdAt - a.createdAt));
  };

  async function saveSlip() {
    setPaying(true);
    const slip = await submitBwSlipAction({ game, name: name || "Guest", answers });
    addMySlipId(slip.id);
    await openPay();
    setPaying(false);
  }

  /** Gather every unpaid slip on this device under one payment reference. */
  async function openPay() {
    const ids = readMySlipIds();
    const prepared = await prepareBwPaymentAction(ids);
    const slips = await getMySlipsAction(ids); // after prepare, so the new reference is on them
    setMySlips(slips.sort((a, b) => b.createdAt - a.createdAt));
    setPayment(prepared);
    setClaimed(null);
    setView("pay");
  }

  async function claim(method: BwPayMethod) {
    if (!payment) return;
    await claimBwPaymentAction(payment.ref, method);
    setClaimed(method);
  }

  async function payWithPayfast() {
    if (!payment) return;
    setPaying(true);
    const checkout = await startPayfastCheckoutAction(payment.ref);
    redirectToPayfast(checkout.processUrl, checkout.fields);
    // Browser navigates away here; paying stays true until the page unloads.
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
    } catch {
      // Clipboard blocked (old browser / insecure context): the text is still on screen to type.
    }
  }

  function openMySlips() {
    refreshMySlips();
    setView("myslips");
  }

  function openWinners(g: BwGame) {
    setGame(g);
    setView("winners");
  }

  const gameMeta: Record<BwGame, { title: string; kicker: string }> = {
    ceremony: { title: tEn("bw_ceremony_title"), kicker: tEn("bw_ceremony_kicker") },
    reception: { title: tEn("bw_reception_title"), kicker: tEn("bw_reception_kicker") },
  };

  return (
    <section style={{ minHeight: "100vh", padding: "clamp(80px,10vw,120px) clamp(14px,4vw,30px) 80px", background: "#000", fontFamily: "Arial,Helvetica,sans-serif" }} className="fade-up">
      <div className="mx-auto" style={{ maxWidth: 620 }}>
        <div className="flex items-center justify-between" style={{ background: "#000", padding: "6px 4px 18px", marginBottom: 10, borderBottom: "1px solid #1f1f1f" }}>
          <div style={{ fontSize: "clamp(28px,7vw,40px)", fontWeight: 800, letterSpacing: "-0.02em", color: "#fff" }}>
            brooks<span style={{ color: "#00B83F" }}>way</span>
          </div>
          {(() => {
            const anyLaunched = preview || !!(bwState?.ceremony?.launched || bwState?.reception?.launched);
            return (
              <div
                className="inline-flex items-center gap-1.5"
                style={{ padding: "7px 14px", background: "#111", borderRadius: 6, color: "#fff", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: anyLaunched ? "#00E04A" : "#e0c07a",
                    boxShadow: anyLaunched ? "0 0 8px #00E04A" : "0 0 8px #e0c07a",
                  }}
                />
                {anyLaunched ? tEn("bw_live") : tEn("bw_coming_soon")}
              </div>
            );
          })()}
        </div>
        <div className="text-center" style={{ marginBottom: 22 }}>
          <div style={{ color: "#9a9a9a", fontSize: 13, fontWeight: 600, letterSpacing: "0.04em" }}>{tEn("bw_tagline")}</div>
        </div>
        {preview && (
          <div style={{ background: "#2a1e0a", border: "1px solid #e0c07a", borderRadius: 8, padding: "12px 14px", marginBottom: 16, color: "#e0c07a", fontSize: 13, lineHeight: 1.6 }}>
            <strong>Preview: only you can see this.</strong> Guests still see &ldquo;Coming soon&rdquo; for any round you haven&apos;t launched. Slips you make in a
            round that isn&apos;t launched are marked TEST. Delete them in the admin page when you&apos;re done.
          </div>
        )}

        {view === "home" && (
          <>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: "#bdbdbd", margin: "0 0 18px", textAlign: "center" }}>{tEn("bw_intro")}</p>
            {(["ceremony", "reception"] as BwGame[]).map((g) => {
              const s = bwState?.[g];
              return (
                <div key={g} style={{ background: "#121212", border: "1px solid #262626", borderRadius: 8, padding: 20, marginBottom: 12, color: "#fff" }}>
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#00E04A", textTransform: "uppercase" }}>{gameMeta[g].kicker}</div>
                      <h3 style={{ fontSize: 22, margin: "6px 0 0", fontWeight: 800, color: "#fff" }}>{gameMeta[g].title}</h3>
                    </div>
                    {s?.revealed && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 20, background: "#00B83F", color: "#000" }}>{tEn("bw_revealed")}</span>
                    )}
                    {!s?.revealed && !s?.launched && !preview && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 20, background: "#2a1e0a", color: "#e0c07a" }}>{tEn("bw_coming_soon_badge")}</span>
                    )}
                  </div>
                  <div className="flex gap-2" style={{ margin: "16px 0 18px" }}>
                    <div style={{ flex: 1, background: "#0a0a0a", borderRadius: 6, padding: "11px 8px", textAlign: "center" }}>
                      <div style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>{bwQuestions?.[g]?.length ?? 0}</div>
                      <div style={{ fontSize: 10, color: "#8a8a8a", textTransform: "uppercase", letterSpacing: "0.04em", marginTop: 2 }}>{tEn("bw_predictions_stat")}</div>
                    </div>
                    <div style={{ flex: 1, background: "#0a0a0a", borderRadius: 6, padding: "11px 8px", textAlign: "center" }}>
                      <div style={{ fontSize: 17, fontWeight: 800, color: "#00E04A" }}>R{s?.prize ?? 1000}</div>
                      <div style={{ fontSize: 10, color: "#8a8a8a", textTransform: "uppercase", letterSpacing: "0.04em", marginTop: 2 }}>{tEn("bw_bartab_stat")}</div>
                    </div>
                  </div>
                  {s?.launched || preview ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setGame(g);
                          setAnswers({});
                          setView("play");
                        }}
                        className="cursor-pointer"
                        style={{ flex: 2, padding: 13, background: "#00B83F", border: "none", borderRadius: 6, color: "#000", fontSize: 13, fontWeight: 800 }}
                      >
                        {tEn("bw_build_slip")}
                      </button>
                      <button onClick={openMySlips} className="cursor-pointer" style={{ flex: 1, padding: 13, background: "#1e1e1e", border: "none", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700 }}>
                        {tEn("bw_my_slips")}
                      </button>
                    </div>
                  ) : (
                    <p style={{ fontSize: 12, color: "#6a6a6a", margin: 0, textAlign: "center" }}>{tEn("bw_not_open_yet")}</p>
                  )}
                  {s?.revealed && (
                    <button onClick={() => openWinners(g)} className="w-full cursor-pointer" style={{ marginTop: 8, padding: 12, background: "#00B83F", border: "none", borderRadius: 6, color: "#000", fontSize: 13, fontWeight: 800 }}>
                      {tEn("bw_winners_view")}
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}

        {view === "play" && (
          <div style={{ background: "#121212", border: "1px solid #262626", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ padding: "16px 18px", background: "#0a0a0a", borderBottom: "1px solid #1f1f1f" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#00E04A", textTransform: "uppercase" }}>{gameMeta[game].kicker}</div>
              <div className="flex justify-between items-center" style={{ marginTop: 4 }}>
                <h3 style={{ fontSize: 20, margin: 0, fontWeight: 800, color: "#fff" }}>{gameMeta[game].title}</h3>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#00E04A" }}>
                  {answered} / {questions.length}
                </span>
              </div>
              <div style={{ height: 5, background: "#222", borderRadius: 3, marginTop: 10, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(answered / questions.length) * 100}%`, background: "#00B83F", transition: "width .3s" }} />
              </div>
            </div>
            <div style={{ padding: "14px 16px 6px" }}>
              {questions.map((q, i) => (
                <div key={i} style={{ marginBottom: 16, background: "#0c0c0c", border: "1px solid #1f1f1f", borderRadius: 6, padding: 14 }}>
                  <div style={{ fontSize: 14, color: "#fff", fontWeight: 600, marginBottom: 11, lineHeight: 1.45 }}>
                    <span style={{ display: "inline-block", minWidth: 22, height: 22, lineHeight: "22px", textAlign: "center", background: "#1e1e1e", borderRadius: 4, color: "#9a9a9a", fontSize: 12, fontWeight: 700, marginRight: 9 }}>
                      {i + 1}
                    </span>
                    {q.q.en}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {q.options.map((opt, oi) => {
                      const active = answers[i] === oi;
                      return (
                        <button
                          key={oi}
                          onClick={() => setAnswers((s) => ({ ...s, [i]: oi }))}
                          className="cursor-pointer"
                          style={{ padding: "10px 14px", borderRadius: 6, fontSize: 13, fontWeight: 700, background: active ? "#00B83F" : "#1a1a1a", color: active ? "#000" : "#fff", border: `1px solid ${active ? "#00B83F" : "#2a2a2a"}` }}
                        >
                          {opt.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding: "16px 18px", background: "#0a0a0a", borderTop: "1px solid #1f1f1f" }}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tEn("bw_name_placeholder")}
                style={{ width: "100%", padding: "13px 15px", marginBottom: 14, background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 6, color: "#fff", fontSize: 15, outline: "none" }}
              />
              <div className="flex justify-between items-center" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#8a8a8a", fontWeight: 600, textTransform: "uppercase" }}>{tEn("bw_slip_stake")}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "#fff" }}>R50.00</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: "#8a8a8a", fontWeight: 600, textTransform: "uppercase" }}>{tEn("bw_winner_takes")}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "#00E04A" }}>R{bwState?.[game]?.prize ?? 1000}</div>
                </div>
              </div>
              <button
                onClick={saveSlip}
                disabled={answered < questions.length || paying}
                className="w-full cursor-pointer"
                style={{ padding: 16, background: "#00B83F", border: "none", borderRadius: 6, color: "#000", fontSize: 15, fontWeight: 800, opacity: answered < questions.length || paying ? 0.5 : 1 }}
              >
                {paying ? tEn("bw_saving") : tEn("bw_save_slip")}
              </button>
              <button onClick={() => setView("home")} className="w-full cursor-pointer" style={{ marginTop: 10, padding: 11, background: "transparent", border: "none", color: "#8a8a8a", fontSize: 12, fontWeight: 600 }}>
                {tEn("bw_back_to_games")}
              </button>
            </div>
          </div>
        )}

        {view === "pay" && (
          <PayView
            tEn={tEn}
            options={payOptions}
            payment={payment}
            slips={mySlips.filter((x) => payment && x.payRef === payment.ref)}
            gameTitle={(g) => gameMeta[g].title}
            claimed={claimed}
            paying={paying}
            copied={copied}
            onCopy={copy}
            onClaim={claim}
            onPayfast={payWithPayfast}
            onAnother={() => {
              setAnswers({});
              setView("home");
            }}
            onMySlips={openMySlips}
          />
        )}

        {view === "confirm" && (
          <div style={{ background: "#121212", border: "1px solid #262626", borderRadius: 8, padding: "30px 26px", color: "#fff", textAlign: "center" }}>
            {returnStatus === "cancelled" && (
              <>
                <div style={{ fontSize: 40 }}>✕</div>
                <h3 style={{ fontSize: 22, margin: "8px 0 4px", fontWeight: 800 }}>{tEn("bw_cancelled_title")}</h3>
                <p style={{ color: "#8a8a8a", fontSize: 13, margin: "0 0 24px" }}>{tEn("bw_cancelled_sub")}</p>
              </>
            )}
            {returnStatus === "pending" && (
              <>
                <div style={{ width: 40, height: 40, margin: "0 auto 16px", border: "3px solid #262626", borderTopColor: "#00E04A", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
                <h3 style={{ fontSize: 22, margin: "0 0 4px", fontWeight: 800 }}>{tEn("bw_confirming_title")}</h3>
                <p style={{ color: "#8a8a8a", fontSize: 13, margin: "0 0 24px" }}>{tEn("bw_confirming_sub")}</p>
              </>
            )}
            {returnStatus === "paid" && returnTickets.length > 0 && (
              <>
                <div style={{ width: 66, height: 66, margin: "0 auto 18px", borderRadius: "50%", background: "#00B83F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, color: "#000", fontWeight: 800 }}>✓</div>
                <h3 style={{ fontSize: 26, margin: "0 0 8px", fontWeight: 800 }}>{tEn("bw_confirmed_title")}</h3>
                <p style={{ color: "#bdbdbd", fontSize: 15, lineHeight: 1.7, margin: "0 0 8px" }}>{tEn("bw_confirmed_sub")}</p>
                <div style={{ display: "inline-block", fontFamily: "Arial,Helvetica,sans-serif", fontSize: 13, fontWeight: 700, color: "#00E04A", letterSpacing: "0.1em", background: "#0a0a0a", padding: "6px 14px", borderRadius: 5, marginBottom: 24 }}>
                  SLIP #{returnTickets.join(" · #")}
                </div>
              </>
            )}
            <div className="flex gap-2">
              <button onClick={openMySlips} className="flex-1 cursor-pointer" style={{ padding: 14, background: "#1e1e1e", border: "none", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700 }}>
                {tEn("bw_view_my_slips")}
              </button>
              <button
                onClick={() => {
                  setAnswers({});
                  setView("home");
                }}
                className="flex-1 cursor-pointer"
                style={{ padding: 14, background: "#00B83F", border: "none", borderRadius: 6, color: "#000", fontSize: 13, fontWeight: 800 }}
              >
                {tEn("bw_back_to_games_btn")}
              </button>
            </div>
          </div>
        )}

        {view === "myslips" && (
          <div style={{ background: "#121212", border: "1px solid #262626", borderRadius: 8, padding: 22, color: "#fff" }}>
            <div className="flex justify-between items-center" style={{ marginBottom: 6 }}>
              <h3 style={{ fontSize: 22, margin: 0, fontWeight: 800 }}>{tEn("bw_my_slips")}</h3>
              <span style={{ fontSize: 12, color: "#8a8a8a" }}>{mySlips.length}</span>
            </div>
            <p style={{ fontSize: 12, color: "#8a8a8a", margin: "0 0 18px" }}>{tEn("bw_myslips_intro")}</p>
            {mySlips.some((x) => !x.paid && !x.claimedAt) && (
              <button onClick={openPay} className="w-full cursor-pointer" style={{ marginBottom: 14, padding: 14, background: "#00B83F", border: "none", borderRadius: 6, color: "#000", fontSize: 14, fontWeight: 800 }}>
                {tEn("bw_pay_now")}
              </button>
            )}
            {mySlips.map((s) => {
              const results = bwState?.[s.game]?.results || {};
              let correct = 0,
                wrong = 0,
                pending = 0;
              Object.keys(s.answers).forEach((k) => {
                const idx = Number(k);
                if (results[idx] === undefined) pending++;
                else if (results[idx] === s.answers[idx]) correct++;
                else wrong++;
              });
              return (
                <div
                  key={s.id}
                  onClick={() => {
                    setDetailSlip(s);
                    setView("slipdetail");
                  }}
                  className="cursor-pointer"
                  style={{ background: "#0a0a0a", border: "1px solid #222", borderRadius: 6, padding: "15px 16px", marginBottom: 10 }}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#00E04A" }}>SLIP #{s.ticket}</div>
                      <div style={{ fontSize: 12, color: "#8a8a8a", marginTop: 3 }}>
                        {gameMeta[s.game].title} · {new Date(s.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 20, background: s.paid ? "#0a2a14" : "#2a1e0a", color: s.paid ? "#00E04A" : "#e0c07a" }}>
                      {s.paid
                        ? tEn("bw_paid")
                        : s.claimedAt
                          ? s.payMethod === "cash"
                            ? tEn("bw_cash_due")
                            : tEn("bw_checking_payment")
                          : tEn("bw_awaiting_payment")}
                    </span>
                  </div>
                  <div className="flex gap-3.5" style={{ marginTop: 12, fontSize: 13, fontWeight: 600 }}>
                    <span style={{ color: "#00E04A" }}>✔ {correct}</span>
                    <span style={{ color: "#ff5b5b" }}>✖ {wrong}</span>
                    <span style={{ color: "#8a8a8a" }}>⏳ {pending}</span>
                    <span style={{ marginLeft: "auto", color: "#fff" }}>{tEn("bw_view_arrow")}</span>
                  </div>
                </div>
              );
            })}
            {mySlips.length === 0 && <div className="text-center" style={{ padding: "30px 10px", color: "#8a8a8a", fontSize: 14 }}>{tEn("bw_no_slips")}</div>}
            <button onClick={() => setView("home")} className="w-full cursor-pointer" style={{ marginTop: 8, padding: 13, background: "#1e1e1e", border: "none", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700 }}>
              {tEn("bw_back_to_games")}
            </button>
          </div>
        )}

        {view === "slipdetail" && detailSlip && (
          <div style={{ background: "#121212", border: "1px solid #262626", borderRadius: 8, padding: 22, color: "#fff" }}>
            <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#00E04A" }}>SLIP #{detailSlip.ticket}</div>
                <div style={{ fontSize: 13, color: "#8a8a8a", marginTop: 3 }}>
                  {gameMeta[detailSlip.game].title} · {detailSlip.name}
                </div>
              </div>
            </div>
            {(bwQuestions?.[detailSlip.game] || []).map((q, i) => {
              const results = bwState?.[detailSlip.game]?.results || {};
              const actual = results[i];
              const pick = detailSlip.answers[i];
              const mark = actual === undefined ? "⏳" : actual === pick ? "✔" : "✖";
              return (
                <div key={i} className="flex justify-between items-center gap-3" style={{ padding: "12px 0", borderBottom: "1px solid #1f1f1f" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: "#9a9a9a", lineHeight: 1.4 }}>{q.q.en}</div>
                    <div style={{ fontSize: 14, color: "#fff", marginTop: 4 }}>
                      {tEn("bw_your_call")} <strong>{q.options[pick]?.en}</strong>
                    </div>
                    {actual !== undefined && (
                      <div style={{ fontSize: 12, color: "#00E04A", marginTop: 2 }}>
                        {tEn("bw_actual")} {q.options[actual]?.en}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 22 }}>{mark}</span>
                </div>
              );
            })}
            <button onClick={() => setView("myslips")} className="w-full cursor-pointer" style={{ marginTop: 16, padding: 13, background: "#1e1e1e", border: "none", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700 }}>
              {tEn("bw_all_my_slips")}
            </button>
          </div>
        )}

        {view === "winners" && (
          <div style={{ background: "#121212", border: "1px solid #262626", borderRadius: 8, padding: "30px 26px", color: "#fff", textAlign: "center" }}>
            <div style={{ fontSize: 40 }}>🎉</div>
            <h3 style={{ fontSize: 24, margin: "8px 0 2px", fontWeight: 800 }}>
              {gameMeta[game].title} — {tEn("bw_winners_suffix")}
            </h3>
            <p style={{ fontSize: 13, color: "#8a8a8a", margin: "0 0 22px" }}>{tEn("bw_winners_sub")}</p>
            <button onClick={() => setView("home")} className="w-full cursor-pointer" style={{ marginTop: 10, padding: 13, background: "#1e1e1e", border: "none", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700 }}>
              {tEn("bw_back_to_games")}
            </button>
          </div>
        )}

        <div className="text-center" style={{ marginTop: 20, fontSize: 11, color: "#6a6a6a", letterSpacing: "0.06em" }}>{tEn("bw_footer")}</div>
      </div>
    </section>
  );
}

const card: React.CSSProperties = { background: "#0a0a0a", border: "1px solid #222", borderRadius: 8, padding: 16, marginBottom: 12 };
const greenBtn: React.CSSProperties = { padding: 14, background: "#00B83F", border: "none", borderRadius: 6, color: "#000", fontSize: 14, fontWeight: 800 };
const greyBtn: React.CSSProperties = { padding: 13, background: "#1e1e1e", border: "none", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700 };

function CopyRow({ label, value, copyKey, copied, onCopy, copyText, copiedText }: { label: string; value: string; copyKey: string; copied: string | null; onCopy: (text: string, key: string) => void; copyText: string; copiedText: string }) {
  return (
    <div className="flex items-center justify-between gap-3" style={{ padding: "10px 0", borderTop: "1px solid #1f1f1f" }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 11, color: "#8a8a8a", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", wordBreak: "break-all" }}>{value}</div>
      </div>
      <button onClick={() => onCopy(value, copyKey)} className="cursor-pointer" style={{ ...greyBtn, padding: "9px 14px", flexShrink: 0, color: copied === copyKey ? "#00E04A" : "#fff" }}>
        {copied === copyKey ? copiedText : copyText}
      </button>
    </div>
  );
}

/** One payment for all of this device's unpaid slips: PayShap, cash at the wedding, and PayFast once live. */
function PayView({
  tEn,
  options,
  payment,
  slips,
  gameTitle,
  claimed,
  paying,
  copied,
  onCopy,
  onClaim,
  onPayfast,
  onAnother,
  onMySlips,
}: {
  tEn: (key: DictKey) => string;
  options: PayOptions | null;
  payment: Payment | null;
  slips: BwSlip[];
  gameTitle: (g: BwGame) => string;
  claimed: BwPayMethod | null;
  paying: boolean;
  copied: string | null;
  onCopy: (text: string, key: string) => void;
  onClaim: (method: BwPayMethod) => void;
  onPayfast: () => void;
  onAnother: () => void;
  onMySlips: () => void;
}) {
  const box: React.CSSProperties = { background: "#121212", border: "1px solid #262626", borderRadius: 8, padding: 22, color: "#fff" };

  if (claimed) {
    return (
      <div style={{ ...box, textAlign: "center", padding: "30px 26px" }}>
        <div style={{ width: 66, height: 66, margin: "0 auto 18px", borderRadius: "50%", background: "#00B83F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, color: "#000", fontWeight: 800 }}>✓</div>
        <h3 style={{ fontSize: 24, margin: "0 0 8px", fontWeight: 800 }}>{tEn("bw_claimed_title")}</h3>
        <p style={{ color: "#bdbdbd", fontSize: 14, lineHeight: 1.7, margin: "0 0 14px" }}>{tEn(claimed === "cash" ? "bw_claimed_cash" : "bw_claimed_payshap")}</p>
        {payment && (
          <div style={{ display: "inline-block", fontSize: 13, fontWeight: 700, color: "#00E04A", letterSpacing: "0.1em", background: "#0a0a0a", padding: "6px 14px", borderRadius: 5, marginBottom: 22 }}>
            {tEn("bw_reference")}: {payment.ref}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={onMySlips} className="flex-1 cursor-pointer" style={greyBtn}>
            {tEn("bw_view_my_slips")}
          </button>
          <button onClick={onAnother} className="flex-1 cursor-pointer" style={greenBtn}>
            {tEn("bw_back_to_games_btn")}
          </button>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div style={{ ...box, textAlign: "center" }}>
        <p style={{ color: "#bdbdbd", fontSize: 14, margin: "0 0 18px" }}>{tEn("bw_no_slips")}</p>
        <button onClick={onMySlips} className="w-full cursor-pointer" style={greyBtn}>
          {tEn("bw_view_my_slips")}
        </button>
      </div>
    );
  }

  const hasShap = !!options?.shapId;
  const nothing = options && !hasShap && !options.cash && !options.payfast;

  return (
    <div style={box}>
      <h3 style={{ fontSize: 22, margin: "0 0 4px", fontWeight: 800 }}>{tEn("bw_pay_title")}</h3>
      <p style={{ fontSize: 12, color: "#8a8a8a", margin: "0 0 14px", lineHeight: 1.6 }}>{tEn("bw_pay_sub")}</p>

      <div style={card}>
        {slips.map((x) => (
          <div key={x.id} className="flex justify-between" style={{ fontSize: 13, padding: "4px 0" }}>
            <span>
              <span style={{ color: "#00E04A", fontWeight: 700 }}>#{x.ticket}</span> <span style={{ color: "#8a8a8a" }}>· {gameTitle(x.game)}</span>
            </span>
            <span style={{ color: "#bdbdbd" }}>R{options?.price ?? 50}</span>
          </div>
        ))}
        <div className="flex justify-between items-end" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #1f1f1f" }}>
          <div>
            <div style={{ fontSize: 11, color: "#8a8a8a", fontWeight: 600, textTransform: "uppercase" }}>{tEn("bw_reference")}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#00E04A", letterSpacing: "0.08em" }}>{payment.ref}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#8a8a8a", fontWeight: 600, textTransform: "uppercase" }}>{tEn("bw_total")}</div>
            <div style={{ fontSize: 26, fontWeight: 800 }}>R{payment.amount}</div>
          </div>
        </div>
      </div>

      {hasShap && (
        <div style={card}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>{tEn("bw_pay_payshap_title")}</div>
          <p style={{ fontSize: 13, color: "#bdbdbd", margin: "0 0 6px", lineHeight: 1.6 }}>{tEn("bw_pay_payshap_steps")}</p>
          <CopyRow label={`${tEn("bw_pay_to")}${options!.shapName ? ` · ${options!.shapName}` : ""}`} value={options!.shapId} copyKey="to" copied={copied} onCopy={onCopy} copyText={tEn("bw_copy")} copiedText={tEn("bw_copied")} />
          <CopyRow label={tEn("bw_amount")} value={`${payment.amount}`} copyKey="amount" copied={copied} onCopy={onCopy} copyText={tEn("bw_copy")} copiedText={tEn("bw_copied")} />
          <CopyRow label={tEn("bw_reference")} value={payment.ref} copyKey="ref" copied={copied} onCopy={onCopy} copyText={tEn("bw_copy")} copiedText={tEn("bw_copied")} />
          <button onClick={() => onClaim("payshap")} className="w-full cursor-pointer" style={{ ...greenBtn, marginTop: 10 }}>
            {tEn("bw_ive_paid")}
          </button>
        </div>
      )}

      {options?.payfast && (
        <div style={card}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 10 }}>{tEn("bw_pay_card_title")}</div>
          <button onClick={onPayfast} disabled={paying} className="w-full cursor-pointer" style={{ ...(hasShap ? greyBtn : greenBtn), opacity: paying ? 0.5 : 1 }}>
            {paying ? tEn("bw_redirecting") : `${tEn("bw_pay_card_btn")} · R${payment.amount}`}
          </button>
        </div>
      )}

      {options?.cash && (
        <div style={card}>
          <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>{tEn("bw_pay_cash_title")}</div>
          <p style={{ fontSize: 13, color: "#bdbdbd", margin: "0 0 12px", lineHeight: 1.6 }}>{tEn("bw_pay_cash_sub")}</p>
          <button onClick={() => onClaim("cash")} className="w-full cursor-pointer" style={greyBtn}>
            {tEn("bw_ill_pay_cash")}
          </button>
        </div>
      )}

      {nothing && <p style={{ fontSize: 13, color: "#e0c07a", lineHeight: 1.6 }}>{tEn("bw_no_pay_options")}</p>}

      <button onClick={onAnother} className="w-full cursor-pointer" style={{ ...greyBtn, marginTop: 4 }}>
        {tEn("bw_another_slip")}
      </button>
    </div>
  );
}
