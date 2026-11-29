import { createClient } from "@supabase/supabase-js";
import { buildFamiliesFromRoster } from "./roster";
import { BW_QUESTIONS, BW_QUESTIONS_VERSION, STORY } from "./content";
import { emptyStore, type Store } from "./types";
import { migrateAnswerMap, migrateBwQuestions, migrateSeatingLayout, migrateStoryItems, upgradeBwPrize, upgradeBwQuestions } from "./migrateLegacy";

// Supabase-backed persistence. The whole site's state lives as a single JSON
// blob in the `site_state` table (see supabase/schema.sql) — simple, and
// good enough for a low-traffic wedding site. Writes are read-modify-write,
// not row-locked; fine for the light, human-paced concurrency this site sees.

function client() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env vars missing");
  return createClient(url, key, { auth: { persistSession: false } });
}

export function hasSupabase() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function migrate(s: Store): void {
  if (!s.story) s.story = STORY;
  s.story = migrateStoryItems(s.story);
  if (!s.bwQuestions) s.bwQuestions = BW_QUESTIONS;
  s.bwQuestions = migrateBwQuestions(s.bwQuestions);
  if (s.bwState.ceremony.launched === undefined) s.bwState.ceremony.launched = false;
  if (s.bwState.reception.launched === undefined) s.bwState.reception.launched = false;
  upgradeBwQuestions(s, BW_QUESTIONS, BW_QUESTIONS_VERSION);
  upgradeBwPrize(s);
  s.bwState.ceremony.results = migrateAnswerMap(s.bwState.ceremony.results, s.bwQuestions.ceremony);
  s.bwState.reception.results = migrateAnswerMap(s.bwState.reception.results, s.bwQuestions.reception);
  s.bwSlips = (s.bwSlips || []).map((slip) => ({ ...slip, answers: migrateAnswerMap(slip.answers, s.bwQuestions[slip.game]) }));
  if (!s.photos) s.photos = {};
  if (!s.photoPositions) s.photoPositions = {};
  if (!s.notifiedEmails) s.notifiedEmails = [];
  if (!s.whatsappSent) s.whatsappSent = [];
  if (!s.bwPayment) s.bwPayment = { shapId: "", shapName: "" };
  if (!s.copy) s.copy = {};
  s.rsvps = (s.rsvps || []).map((r) => ({ ...r, notAttending: r.notAttending || [] }));
  s.seatingLayout = migrateSeatingLayout(s.seatingLayout, s.tables);
}

export async function readStore(): Promise<Store> {
  const sb = client();
  const { data, error } = await sb.from("site_state").select("data").eq("id", "main").maybeSingle();
  if (error) throw error;
  if (!data) {
    const initial = { ...emptyStore(buildFamiliesFromRoster(), STORY, BW_QUESTIONS), bwQuestionsVersion: BW_QUESTIONS_VERSION, bwPrizeR500: true };
    const { error: insertErr } = await sb.from("site_state").insert({ id: "main", data: initial });
    if (insertErr) {
      // Another concurrent request already created the row (first-ever
      // page load can fire several reads at once) — just read what's there.
      if (insertErr.code === "23505") {
        const { data: retry, error: retryErr } = await sb.from("site_state").select("data").eq("id", "main").maybeSingle();
        if (retryErr) throw retryErr;
        if (retry) {
          const store = retry.data as Store;
          migrate(store);
          return store;
        }
      }
      throw insertErr;
    }
    return initial;
  }
  const store = data.data as Store;
  migrate(store);
  return store;
}

const MAX_SAVE_ATTEMPTS = 10;

/**
 * Read-modify-write the whole site blob without losing concurrent changes:
 * every save bumps `rev`, and the update only applies if `rev` is still what
 * we read. If someone else saved in between (e.g. two guests tapping "Save
 * slip" at once), nothing is written and we re-read, re-apply and retry.
 * `fn` may therefore run more than once, so it must only change `s`.
 * If the conditional update itself ever errors or keeps missing, fall back to
 * a plain overwrite, which is how saving worked before.
 */
export async function mutate<T>(fn: (s: Store) => T): Promise<T> {
  const sb = client();
  for (let attempt = 1; ; attempt++) {
    const s = await readStore();
    const rev = s.rev;
    const result = fn(s);
    s.rev = (rev ?? 0) + 1;

    if (attempt > MAX_SAVE_ATTEMPTS) {
      const { error } = await sb.from("site_state").update({ data: s }).eq("id", "main");
      if (error) throw error;
      return result;
    }

    const base = sb.from("site_state").update({ data: s }).eq("id", "main");
    const guarded = rev === undefined ? base.is("data->>rev", null) : base.eq("data->>rev", String(rev));
    const { data, error } = await guarded.select("id");
    if (error) {
      console.error("Guarded save failed, saving without the concurrency check:", error.message);
      const { error: plainErr } = await sb.from("site_state").update({ data: s }).eq("id", "main");
      if (plainErr) throw plainErr;
      return result;
    }
    if (data && data.length > 0) return result;
    // Someone else saved first: back off briefly (with jitter) and redo the change on fresh data.
    await new Promise((r) => setTimeout(r, 40 * attempt + Math.random() * 60));
  }
}
