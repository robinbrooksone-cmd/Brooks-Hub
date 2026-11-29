"use client";

import { useEffect, useState } from "react";
import { getBwPaymentSettingsAction, markBwPaymentPaidAction, setBwPaymentSettingsAction } from "@/app/actions";
import { BW_SLIP_PRICE, type BwPaymentSettings, type BwSlip } from "@/lib/types";
import { btnGhost, btnGold, inputStyle, panelStyle } from "./AdminDashboard";

/** Where guests send PayShap payments, and whether "pay cash at the wedding" is offered. */
export function BwPaymentSettingsPanel() {
  const [settings, setSettings] = useState<BwPaymentSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getBwPaymentSettingsAction().then(setSettings);
  }, []);

  if (!settings) return null;

  const save = async () => {
    await setBwPaymentSettingsAction(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div style={panelStyle}>
      <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)", marginBottom: 6 }}>
        Payment settings
      </div>
      <p style={{ fontSize: 12, color: "var(--c-muted)", margin: "0 0 14px" }}>
        Guests pay for all their slips in one go, with a reference like <strong>BW7K2Q</strong>. Put your PayShap ShapID here exactly as your banking app
        shows it (e.g. 0761234567@yourbank). Leave it empty to hide the PayShap option.
      </p>
      <div className="flex flex-col gap-2.5">
        <input
          value={settings.shapId}
          onChange={(e) => setSettings({ ...settings, shapId: e.target.value })}
          placeholder="ShapID, e.g. 0761234567@yourbank"
          style={inputStyle}
        />
        <input
          value={settings.shapName}
          onChange={(e) => setSettings({ ...settings, shapName: e.target.value })}
          placeholder="Name guests will see, e.g. Robin Brooks"
          style={inputStyle}
        />
        <label className="flex items-center gap-2" style={{ fontSize: 13, color: "var(--c-ivory)", cursor: "pointer" }}>
          <input type="checkbox" checked={settings.cash} onChange={(e) => setSettings({ ...settings, cash: e.target.checked })} />
          Also offer &ldquo;pay cash at the wedding&rdquo;
        </label>
        <div className="flex items-center gap-3">
          <button style={btnGold} onClick={save}>
            Save
          </button>
          {saved && <span style={{ fontSize: 12, color: "#8fe3ad" }}>Saved — guests see it straight away.</span>}
        </div>
      </div>
    </div>
  );
}

type Group = { ref: string; slips: BwSlip[]; method?: BwSlip["payMethod"]; claimedAt?: number };

/** Unpaid slips grouped by payment reference, so one tap confirms a whole payment. */
export function BwPaymentsToCheck({ slips, onChange }: { slips: BwSlip[]; onChange: () => void }) {
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const groups = new Map<string, Group>();
  for (const s of slips) {
    if (s.paid || !s.payRef) continue;
    const g = groups.get(s.payRef) || { ref: s.payRef, slips: [] };
    g.slips.push(s);
    if (s.claimedAt) {
      g.method = s.payMethod;
      g.claimedAt = s.claimedAt;
    }
    groups.set(s.payRef, g);
  }
  // Payments guests say they've made come first, newest first; the rest only on request.
  const all = [...groups.values()].sort((a, b) => (b.claimedAt ?? 0) - (a.claimedAt ?? 0));
  const claimed = all.filter((g) => g.claimedAt);
  const shown = showAll ? all : claimed;

  const confirm = async (ref: string) => {
    setBusy(ref);
    await markBwPaymentPaidAction(ref, true);
    setBusy(null);
    onChange();
  };

  const label = (g: Group) => (g.method === "payshap" ? "Says paid by PayShap" : g.method === "cash" ? "Paying cash at the wedding" : "Not paid yet");

  return (
    <div style={panelStyle}>
      <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 6 }}>
        <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)" }}>
          Payments to check
        </div>
        <span style={{ fontSize: 12, color: claimed.length ? "#e0c07a" : "var(--c-muted)" }}>{claimed.length} waiting</span>
      </div>
      <p style={{ fontSize: 12, color: "var(--c-muted)", margin: "0 0 10px" }}>
        Find the payment in your banking app by its reference (or take the cash), then tap <strong>Received</strong>. That marks every slip on it as paid,
        for both rounds.
      </p>
      <label className="flex items-center gap-2" style={{ fontSize: 12, color: "var(--c-muted)", marginBottom: 6, cursor: "pointer" }}>
        <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
        Also show slips where the guest hasn&apos;t said they paid yet ({all.length - claimed.length})
      </label>
      {shown.map((g) => (
        <div key={g.ref} className="flex justify-between items-center flex-wrap gap-2" style={{ padding: "10px 0", borderTop: "1px solid var(--c-line)" }}>
          <div>
            <div style={{ fontSize: 14, color: "var(--c-ivory)" }}>
              <span style={{ color: "var(--c-gold)", fontWeight: 700, letterSpacing: "0.06em" }}>{g.ref}</span> · R{g.slips.length * BW_SLIP_PRICE} ·{" "}
              {[...new Set(g.slips.map((s) => s.name))].join(", ")}
              {g.slips.some((s) => s.test) && <span style={{ color: "#e0c07a", fontSize: 11, fontWeight: 700 }}> · TEST</span>}
            </div>
            <div style={{ fontSize: 11, color: g.claimedAt ? "#e0c07a" : "var(--c-muted)" }}>
              {label(g)} · {g.slips.length} slip{g.slips.length === 1 ? "" : "s"} ({g.slips.map((s) => `#${s.ticket}`).join(", ")})
              {g.claimedAt ? ` · ${new Date(g.claimedAt).toLocaleString()}` : ""}
            </div>
          </div>
          <button style={g.claimedAt ? btnGold : btnGhost} disabled={busy === g.ref} onClick={() => confirm(g.ref)}>
            {busy === g.ref ? "Saving…" : "Received ✓"}
          </button>
        </div>
      ))}
      {shown.length === 0 && (
        <div style={{ fontSize: 13, color: "var(--c-muted)", padding: "10px 0", borderTop: "1px solid var(--c-line)" }}>Nothing waiting right now.</div>
      )}
    </div>
  );
}
