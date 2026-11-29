"use client";

import { useEffect, useState } from "react";
import { getWhatsappContactsAction, setWhatsappSentAction } from "@/app/actions";
import type { WhatsappContact } from "@/lib/whatsapp";
import { btnGhost, btnGold, inputStyle, panelStyle } from "./AdminDashboard";

const DEFAULT_MESSAGE = `Hallo {name}! 🎉 BrooksWay is oop! Maak jou voorspellings vir Robin & Annami se troue en wen die kroegrekening: {link}

Hi {name}! BrooksWay is open: make your predictions for Robin & Annami's wedding and win the bar tab: {link}`;

const DRAFT_KEY = "bw-whatsapp-message";

function readDraft(): string {
  try {
    return localStorage.getItem(DRAFT_KEY) || DEFAULT_MESSAGE;
  } catch {
    return DEFAULT_MESSAGE;
  }
}

/**
 * WhatsApp can't be sent automatically without a WhatsApp Business account, so
 * this lists every attending household with a "WhatsApp" button that opens a
 * chat with the message already typed in — tap Send, come back, next. The
 * "sent" ticks are shared (saved on the server), so two people can split it.
 */
export function WhatsappPanel() {
  const [contacts, setContacts] = useState<WhatsappContact[] | null>(null);
  // The admin dashboard only renders client-side (after the PIN gate), so reading localStorage here is safe.
  const [message, setMessage] = useState(readDraft);
  const [showSent, setShowSent] = useState(false);

  useEffect(() => {
    getWhatsappContactsAction().then(setContacts);
  }, []);

  const saveDraft = (text: string) => {
    setMessage(text);
    try {
      localStorage.setItem(DRAFT_KEY, text);
    } catch {
      // private mode / blocked storage: the draft just won't be remembered
    }
  };

  const markSent = (number: string, sent: boolean) => {
    setContacts((cs) => cs && cs.map((c) => (c.number === number ? { ...c, sent } : c)));
    setWhatsappSentAction(number, sent);
  };

  const link = typeof window !== "undefined" ? `${window.location.origin}/games` : "/games";
  const textFor = (c: WhatsappContact) => message.replaceAll("{name}", c.firstName).replaceAll("{link}", link);

  const usable = (contacts || []).filter((c) => c.number);
  const unusable = (contacts || []).filter((c) => !c.number);
  const sentCount = usable.filter((c) => c.sent).length;
  const shown = showSent ? usable : usable.filter((c) => !c.sent);

  return (
    <div style={panelStyle}>
      <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 6 }}>
        <div className="font-display" style={{ fontSize: 20, color: "var(--c-ivory)" }}>
          WhatsApp guests
        </div>
        <span style={{ fontSize: 12, color: sentCount === usable.length && usable.length > 0 ? "#8fe3ad" : "var(--c-muted)" }}>
          {contacts ? `${sentCount} of ${usable.length} sent` : "Loading…"}
        </span>
      </div>
      <p style={{ fontSize: 12, color: "var(--c-muted)", margin: "0 0 12px" }}>
        One row per household that RSVP&apos;d yes. Tap <strong>WhatsApp</strong>, press Send in WhatsApp, then come back for the next one. It&apos;s marked
        as sent for both of you. <code>{"{name}"}</code> becomes each guest&apos;s first name and <code>{"{link}"}</code> the BrooksWay page.
      </p>

      <textarea
        value={message}
        onChange={(e) => saveDraft(e.target.value)}
        rows={6}
        style={{ ...inputStyle, width: "100%", resize: "vertical", fontSize: 13, lineHeight: 1.5 }}
      />
      {message !== DEFAULT_MESSAGE && (
        <button style={{ ...btnGhost, marginTop: 8 }} onClick={() => saveDraft(DEFAULT_MESSAGE)}>
          Reset message
        </button>
      )}

      <label className="flex items-center gap-2" style={{ fontSize: 12, color: "var(--c-muted)", margin: "14px 0 8px", cursor: "pointer" }}>
        <input type="checkbox" checked={showSent} onChange={(e) => setShowSent(e.target.checked)} />
        Show guests already messaged
      </label>

      <div className="flex flex-col">
        {shown.map((c) => (
          <div
            key={c.number}
            className="flex items-center justify-between gap-3 flex-wrap"
            style={{ padding: "10px 0", borderTop: "1px solid var(--c-line)", opacity: c.sent ? 0.55 : 1 }}
          >
            <div style={{ minWidth: 0, flex: "1 1 220px" }}>
              <div style={{ fontSize: 14, color: "var(--c-ivory)" }}>
                {c.family} {c.sent && <span style={{ color: "#8fe3ad", fontSize: 12 }}>✓ sent</span>}
              </div>
              <div style={{ fontSize: 12, color: "var(--c-muted)" }}>
                {c.phone} · {c.attending.join(", ")}
              </div>
            </div>
            <div className="flex gap-2">
              <a
                href={`https://wa.me/${c.number}?text=${encodeURIComponent(textFor(c))}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markSent(c.number!, true)}
                style={{ ...btnGold, background: "#25d366", textDecoration: "none", display: "inline-block" }}
              >
                WhatsApp
              </a>
              {c.sent && (
                <button style={btnGhost} onClick={() => markSent(c.number!, false)}>
                  Undo
                </button>
              )}
            </div>
          </div>
        ))}
        {contacts && shown.length === 0 && (
          <div style={{ fontSize: 13, color: "var(--c-muted)", padding: "10px 0", borderTop: "1px solid var(--c-line)" }}>
            {usable.length === 0 ? "No attending guests with a phone number yet." : "Everyone's been messaged 🎉"}
          </div>
        )}
      </div>

      {unusable.length > 0 && (
        <div style={{ marginTop: 14, fontSize: 12, color: "#ffb4a3" }}>
          Couldn&apos;t read these numbers, so message them yourself:{" "}
          {unusable.map((c) => `${c.family} (${c.phone})`).join(" · ")}
        </div>
      )}
    </div>
  );
}
