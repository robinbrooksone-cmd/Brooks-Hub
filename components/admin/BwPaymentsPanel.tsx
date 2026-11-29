"use client";

import { useEffect, useState } from "react";
import { getBwPaymentSettingsAction, setBwPaymentSettingsAction } from "@/app/actions";
import type { BwPaymentSettings } from "@/lib/types";
import { btnGold, inputStyle, panelStyle } from "./AdminDashboard";

/** Where guests send PayShap payments. */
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
        Guests pay for all their slips in one go by PayShap, with their name as the reference, then tap <strong>Sorted</strong>, which marks their slips
        paid straight away (honesty system). Put your ShapID here exactly as your banking app shows it (e.g. 0761234567@yourbank).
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
