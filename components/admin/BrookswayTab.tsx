"use client";

import { useEffect, useState } from "react";
import {
  addBwQuestionAction,
  deleteTestSlipsAction,
  getBwQuestionsAction,
  getBwSlipsAdminAction,
  getBwStateAction,
  getUnnotifiedCountAction,
  markSlipPaidAction,
  moveBwQuestionAction,
  notifyGuestsBwLaunchedAction,
  removeBwQuestionAction,
  setBwLaunchedAction,
  setBwPrizeAction,
  setBwResultAction,
  setBwRevealedAction,
  updateBwQuestionAction,
} from "@/app/actions";
import type { BwGame, BwGameState, BwQuestion, BwSlip } from "@/lib/types";
import { btnGhost, btnGold, inputStyle, panelStyle } from "./AdminDashboard";
import { WhatsappPanel } from "./WhatsappPanel";
import { bwLeaders, scoreSlip } from "@/lib/bwScore";
import { BwPaymentSettingsPanel } from "./BwPaymentsPanel";

type BwState = { ceremony: BwGameState; reception: BwGameState };
type BwQuestions = { ceremony: BwQuestion[]; reception: BwQuestion[] };

export function BrookswayTab() {
  const [game, setGame] = useState<BwGame>("ceremony");
  const [state, setState] = useState<BwState | null>(null);
  const [questions, setQuestions] = useState<BwQuestions | null>(null);
  const [slips, setSlips] = useState<BwSlip[]>([]);
  const [unnotified, setUnnotified] = useState(0);
  const [notifying, setNotifying] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const refresh = () => {
    getBwStateAction().then(setState);
    getBwQuestionsAction().then(setQuestions);
    getBwSlipsAdminAction().then(setSlips);
    getUnnotifiedCountAction().then(setUnnotified);
  };

  useEffect(() => {
    refresh();
  }, []);

  const gState = state?.[game];
  const results = gState?.results || {};
  // Highest score first once answers are being entered; newest first before that.
  const gameSlips = slips
    .filter((s) => s.game === game)
    .sort((a, b) => scoreSlip(b, results) - scoreSlip(a, results) || b.createdAt - a.createdAt);
  const leaders = bwLeaders(gameSlips, results);
  const leaderIds = new Set(leaders.slips.map((s) => s.id));
  const answersSet = Object.keys(results).length;
  const testSlips = slips.filter((s) => s.test).length;
  const gQuestions = questions?.[game] || [];

  const sendNotify = async () => {
    setNotifying(true);
    const res = await notifyGuestsBwLaunchedAction();
    if (res.error && res.sent === 0) {
      setNotifyMsg(res.error);
    } else {
      setNotifyMsg(`Sent to ${res.sent} guest${res.sent === 1 ? "" : "s"}${res.skipped ? `, ${res.skipped} failed` : ""}.`);
    }
    setNotifying(false);
    refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2.5">
        {(["ceremony", "reception"] as BwGame[]).map((g) => (
          <button
            key={g}
            onClick={() => setGame(g)}
            className="cursor-pointer capitalize"
            style={{ padding: "9px 18px", borderRadius: 30, fontSize: 12, border: `1px solid ${game === g ? "var(--c-gold)" : "var(--c-line)"}`, background: game === g ? "var(--c-gold)" : "transparent", color: game === g ? "#fff" : "var(--c-champ)" }}
          >
            {g}
          </button>
        ))}
      </div>

      <BwPaymentSettingsPanel />

      <div style={panelStyle}>
        <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)", marginBottom: 6 }}>
          Test before launching
        </div>
        <p style={{ fontSize: 12, color: "var(--c-muted)", margin: "0 0 12px" }}>
          Opens BrooksWay as a guest sees it, but with every round open, only for you on this device. Guests still see &ldquo;Coming soon&rdquo;. Slips you make in
          a round that isn&apos;t launched are marked <strong>TEST</strong>. On your phone, log in to this
          admin page on the phone first.
        </p>
        <div className="flex gap-2 flex-wrap items-center">
          <a href="/games?preview=1" target="_blank" rel="noopener noreferrer" style={{ ...btnGold, textDecoration: "none", display: "inline-block" }}>
            Open preview
          </a>
          <button
            style={btnGhost}
            disabled={testSlips === 0}
            onClick={async () => {
              if (!confirm(`Delete ${testSlips} test slip${testSlips === 1 ? "" : "s"}? Real guest slips are not touched.`)) return;
              await deleteTestSlipsAction();
              refresh();
            }}
          >
            Delete test slips ({testSlips})
          </button>
        </div>
      </div>

      <div style={panelStyle}>
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)" }}>
              {gState?.launched ? "Live for guests" : "Not launched yet"}
            </div>
            <div style={{ fontSize: 12, color: "var(--c-muted)", marginTop: 4 }}>
              {gState?.launched ? "Guests can build slips for this game right now." : "Guests see “Coming soon” until you launch it."}
            </div>
          </div>
          <button
            style={gState?.launched ? btnGhost : btnGold}
            onClick={async () => {
              await setBwLaunchedAction(game, !gState?.launched);
              refresh();
            }}
          >
            {gState?.launched ? "Un-launch" : "Launch this game"}
          </button>
        </div>
      </div>

      <div style={panelStyle}>
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)" }}>
            Bar tab prize
          </div>
          <div className="flex items-center gap-2">
            <span style={{ color: "var(--c-muted)" }}>R</span>
            <input
              type="number"
              defaultValue={gState?.prize ?? 500}
              key={game + (gState?.prize ?? 0)}
              onBlur={async (e) => {
                await setBwPrizeAction(game, Number(e.target.value));
                refresh();
              }}
              style={{ ...inputStyle, width: 90 }}
            />
            <button
              style={gState?.revealed ? btnGhost : btnGold}
              onClick={async () => {
                await setBwRevealedAction(game, !gState?.revealed);
                refresh();
              }}
            >
              {gState?.revealed ? "Hide winners" : "Reveal winners"}
            </button>
          </div>
        </div>
      </div>

      <div style={panelStyle}>
        <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 6 }}>
          <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)" }}>
            Notify RSVP&apos;d guests
          </div>
          <button style={btnGold} disabled={notifying || unnotified === 0} onClick={sendNotify}>
            {notifying ? "Sending…" : `Notify ${unnotified} guest${unnotified === 1 ? "" : "s"}`}
          </button>
        </div>
        <p style={{ fontSize: 12, color: "var(--c-muted)", margin: 0 }}>
          Sends a &ldquo;BrooksWay is open&rdquo; email to every RSVP&apos;d guest who hasn&apos;t already been
          notified. Launch the game(s) you want live first, then notify.
        </p>
        {notifyMsg && <p style={{ fontSize: 12, color: "#8fe3ad", marginTop: 8 }}>{notifyMsg}</p>}
      </div>

      <WhatsappPanel />

      <QuestionBank game={game} questions={gQuestions} onChange={refresh} />

      <div style={panelStyle}>
        <h3 className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)", margin: "0 0 14px" }}>
          Set actual answers
        </h3>
        <div className="flex flex-col gap-3">
          {gQuestions.map((q, i) => (
            <div key={i} className="flex justify-between items-center flex-wrap gap-2" style={{ padding: "10px 0", borderBottom: "1px solid var(--c-line)" }}>
              <div style={{ fontSize: 13, color: "var(--c-ivory)", flex: 1, minWidth: 200 }}>{q.q.en}</div>
              <select
                value={gState?.results[i] ?? ""}
                onChange={async (e) => {
                  await setBwResultAction(game, i, Number(e.target.value));
                  refresh();
                }}
                style={{ ...inputStyle, fontSize: 12 }}
              >
                <option value="">Not decided yet</option>
                {q.options.map((o, oi) => (
                  <option key={oi} value={oi}>
                    {o.en}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {gQuestions.length === 0 && <div style={{ color: "var(--c-muted)", fontSize: 13 }}>No questions yet — add some above.</div>}
        </div>
      </div>

      <div style={panelStyle}>
        <h3 className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)", margin: "0 0 14px" }}>
          Slips ({gameSlips.length})
        </h3>
        <p style={{ fontSize: 12, color: answersSet ? "#e0c07a" : "var(--c-muted)", margin: "-6px 0 12px" }}>
          {answersSet === 0
            ? "Set the actual answers above as things happen; slips then sort by score. Only paid slips can win."
            : leaders.slips.length
              ? `${answersSet}/${gQuestions.length} answers set · ${leaders.slips.length > 1 ? "Joint leaders" : "Leader"}: ${leaders.slips.map((s) => `${s.name} (#${s.ticket})`).join(", ")} with ${leaders.score} correct`
              : `${answersSet}/${gQuestions.length} answers set · no paid slips yet`}
        </p>
        <div className="flex flex-col gap-2">
          {gameSlips.map((s) => {
            const correct = scoreSlip(s, results);
            return (
              <div key={s.id} className="flex justify-between items-center flex-wrap gap-2" style={{ padding: "10px 0", borderBottom: "1px solid var(--c-line)" }}>
                <div>
                  <div style={{ fontSize: 13, color: "var(--c-ivory)" }}>
                    {leaderIds.has(s.id) && "🏆 "}
                    {s.name} · <span style={{ color: "var(--c-gold)" }}>#{s.ticket}</span>
                    {s.payRef && <span style={{ color: "var(--c-muted)", fontSize: 11 }}> · ref {s.payRef}</span>}
                    {s.test && <span style={{ color: "#e0c07a", fontSize: 11, fontWeight: 700 }}> · TEST</span>}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--c-muted)" }}>
                    {correct} correct · {new Date(s.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await markSlipPaidAction(s.id, !s.paid);
                    refresh();
                  }}
                  className="cursor-pointer"
                  style={{
                    padding: "6px 14px",
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 700,
                    border: "none",
                    background: s.paid ? "#0a2a14" : "#2a1e0a",
                    color: s.paid ? "#00E04A" : "#e0c07a",
                  }}
                >
                  {s.paid ? "Paid ✓" : "Mark paid"}
                </button>
              </div>
            );
          })}
          {gameSlips.length === 0 && <div style={{ color: "var(--c-muted)", fontSize: 13 }}>No slips yet for this game.</div>}
        </div>
      </div>
    </div>
  );
}

function optionsToText(options: BwQuestion["options"], lang: "en" | "af") {
  return options.map((o) => o[lang]).join(", ");
}

function QuestionBank({ game, questions, onChange }: { game: BwGame; questions: BwQuestion[]; onChange: () => void }) {
  const [drafts, setDrafts] = useState<BwQuestion[]>(questions);
  const [optTextEn, setOptTextEn] = useState<string[]>(questions.map((q) => optionsToText(q.options, "en")));
  const [optTextAf, setOptTextAf] = useState<string[]>(questions.map((q) => optionsToText(q.options, "af")));

  useEffect(() => {
    setDrafts(questions);
    setOptTextEn(questions.map((q) => optionsToText(q.options, "en")));
    setOptTextAf(questions.map((q) => optionsToText(q.options, "af")));
  }, [questions]);

  const save = async (i: number) => {
    const en = optTextEn[i].split(",").map((o) => o.trim()).filter(Boolean);
    const af = optTextAf[i].split(",").map((o) => o.trim()).filter(Boolean);
    const count = Math.max(en.length, af.length);
    const options = Array.from({ length: count }, (_, oi) => ({ en: en[oi] || af[oi] || "", af: af[oi] || en[oi] || "" }));
    await updateBwQuestionAction(game, i, { q: drafts[i].q, options });
    onChange();
  };

  return (
    <div style={panelStyle}>
      <h3 className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)", margin: "0 0 6px" }}>
        {game === "ceremony" ? "Ceremony" : "Reception"} questions
      </h3>
      <p style={{ fontSize: 12, color: "var(--c-muted)", margin: "0 0 16px" }}>
        Edit the question and its options in both languages (comma-separated, same order and count on each side),
        then Save. Adding or removing questions after slips have been sold will shift which question guests&apos;
        picks line up with — best done before launch.
      </p>
      <div className="flex flex-col gap-4">
        {drafts.map((q, i) => (
          <div key={i} className="flex flex-col gap-2" style={{ padding: "12px 0", borderBottom: "1px solid var(--c-line)" }}>
            <input
              value={q.q.en}
              onChange={(e) => setDrafts((d) => d.map((x, idx) => (idx === i ? { ...x, q: { ...x.q, en: e.target.value } } : x)))}
              placeholder="Question (English)"
              style={inputStyle}
            />
            <input
              value={q.q.af}
              onChange={(e) => setDrafts((d) => d.map((x, idx) => (idx === i ? { ...x, q: { ...x.q, af: e.target.value } } : x)))}
              placeholder="Question (Afrikaans)"
              style={inputStyle}
            />
            <input
              value={optTextEn[i] ?? ""}
              onChange={(e) => setOptTextEn((t) => t.map((x, idx) => (idx === i ? e.target.value : x)))}
              placeholder="Options in English: Option A, Option B, Option C"
              style={inputStyle}
            />
            <input
              value={optTextAf[i] ?? ""}
              onChange={(e) => setOptTextAf((t) => t.map((x, idx) => (idx === i ? e.target.value : x)))}
              placeholder="Options in Afrikaans: Opsie A, Opsie B, Opsie C"
              style={inputStyle}
            />
            <div className="flex items-center gap-2 flex-wrap">
              <button style={btnGold} onClick={() => save(i)}>
                Save
              </button>
              <span style={{ flex: 1 }} />
              <button
                style={{ ...btnGhost, padding: "8px 12px" }}
                disabled={i === 0}
                onClick={async () => {
                  await moveBwQuestionAction(game, i, "up");
                  onChange();
                }}
              >
                ↑
              </button>
              <button
                style={{ ...btnGhost, padding: "8px 12px" }}
                disabled={i === drafts.length - 1}
                onClick={async () => {
                  await moveBwQuestionAction(game, i, "down");
                  onChange();
                }}
              >
                ↓
              </button>
              <button
                style={{ ...btnGhost, padding: "8px 12px", color: "rgba(224,144,122,0.9)" }}
                onClick={async () => {
                  await removeBwQuestionAction(game, i);
                  onChange();
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        style={{ ...btnGold, marginTop: 14 }}
        onClick={async () => {
          await addBwQuestionAction(game);
          onChange();
        }}
      >
        + Add a Question
      </button>
    </div>
  );
}
