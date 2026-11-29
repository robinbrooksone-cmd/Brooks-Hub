import * as local from "./localStore";
import * as remote from "./supabaseStore";
import type { Family } from "./roster";
import { BW_SLIP_PRICE } from "./types";
import type { BwGame, BwGameState, BwPayMethod, BwPaymentSettings, BwQuestion, BwSlip, Payment, PayfastSettings, PhotoPosition, RsvpMember, SeatingLayout, Store, StoryItem, Task } from "./types";
import { toWhatsappNumber, type WhatsappContact } from "./whatsapp";

function backend() {
  return remote.hasSupabase() ? remote : local;
}

export function usingSupabase() {
  return remote.hasSupabase();
}

export async function readStore(): Promise<Store> {
  return backend().readStore();
}

async function mutate<T>(fn: (s: Store) => T): Promise<T> {
  return backend().mutate(fn);
}

const uid = (prefix: string) => prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- RSVP / families ----------

export async function searchFamilies(query: string): Promise<Family[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const s = await readStore();
  return s.families.filter(
    (f) => f.members.some((m) => m.name.toLowerCase().includes(q)) || f.name.toLowerCase().includes(q)
  );
}

export async function getFamily(id: string): Promise<Family | undefined> {
  const s = await readStore();
  return s.families.find((f) => f.id === id);
}

export async function submitRsvp(input: {
  familyId: string;
  members: RsvpMember[];
  notAttending: RsvpMember[];
  accommodation: string;
  transport: string;
  song: string;
  allergies: string;
  message: string;
  email: string;
  phone: string;
}) {
  return mutate((s) => {
    const family = s.families.find((f) => f.id === input.familyId);
    if (!family) throw new Error("Family not found");
    const rsvp = {
      id: uid("rsvp"),
      familyId: family.id,
      family: family.name,
      side: family.side,
      members: input.members,
      notAttending: input.notAttending || [],
      accommodation: input.accommodation || "—",
      transport: input.transport || "—",
      song: input.song || "—",
      allergies: input.allergies || "—",
      message: input.message || "",
      email: input.email || "—",
      phone: input.phone || "—",
      createdAt: Date.now(),
    };
    s.rsvps = [rsvp, ...s.rsvps.filter((r) => r.familyId !== family.id)];
    return rsvp;
  });
}

export async function getRsvps() {
  const s = await readStore();
  return s.rsvps;
}

// ---------- Guest list (admin) ----------

export async function getFamilies() {
  const s = await readStore();
  return s.families;
}

export async function addFamily(name: string, side: "Bride" | "Groom") {
  return mutate((s) => {
    const family: Family = { id: uid("fam"), name, side, members: [] };
    s.families.push(family);
    return family;
  });
}

/**
 * Add one guest. Everything downstream (RSVP, counts, seating) works off
 * individual members, so a brand-new household is created WITH this person
 * already in it — a household with no members is a guest nobody can see.
 */
export async function addGuest(name: string, side: "Bride" | "Groom", familyId?: string, isBaby?: boolean) {
  return mutate((s) => {
    const member = isBaby ? { id: uid("g"), name, isBaby: true } : { id: uid("g"), name };
    if (familyId) {
      const f = s.families.find((x) => x.id === familyId);
      if (!f) throw new Error("Household not found");
      f.members.push(member);
      return f;
    }
    const family: Family = { id: uid("fam"), name, side, members: [member] };
    s.families.push(family);
    return family;
  });
}

/** Flip a person between "counts as a guest" and "is a baby". */
export async function setGuestIsBaby(familyId: string, memberId: string, isBaby: boolean) {
  return mutate((s) => {
    const f = s.families.find((x) => x.id === familyId);
    if (!f) throw new Error("Household not found");
    const m = f.members.find((x) => x.id === memberId);
    if (!m) throw new Error("Guest not found");
    if (isBaby) m.isBaby = true;
    else delete m.isBaby;
  });
}

export async function addMember(familyId: string, name: string) {
  return mutate((s) => {
    const f = s.families.find((x) => x.id === familyId);
    if (!f) throw new Error("Family not found");
    f.members.push({ id: uid("g"), name });
    return f;
  });
}

export async function removeMember(familyId: string, memberId: string) {
  return mutate((s) => {
    s.families = s.families
      .map((f) => (f.id === familyId ? { ...f, members: f.members.filter((m) => m.id !== memberId) } : f))
      .filter((f) => f.members.length > 0);
  });
}

export async function toggleFamilySide(familyId: string) {
  return mutate((s) => {
    const f = s.families.find((x) => x.id === familyId);
    if (f) f.side = f.side === "Bride" ? "Groom" : "Bride";
  });
}

export async function removeFamily(familyId: string) {
  return mutate((s) => {
    s.families = s.families.filter((f) => f.id !== familyId);
  });
}

// ---------- Planner: tasks + payments ----------

export async function getPlanner() {
  const s = await readStore();
  return { tasks: s.tasks, payments: s.payments };
}

export async function addTask(title: string, date: string) {
  return mutate((s) => {
    const task: Task = { id: uid("task"), title, date, done: false };
    s.tasks.push(task);
    return task;
  });
}

export async function toggleTask(id: string) {
  return mutate((s) => {
    const t = s.tasks.find((x) => x.id === id);
    if (t) t.done = !t.done;
  });
}

export async function removeTask(id: string) {
  return mutate((s) => {
    s.tasks = s.tasks.filter((x) => x.id !== id);
  });
}

export async function addPayment(vendor: string, amount: string, date: string) {
  return mutate((s) => {
    const p: Payment = { id: uid("pay"), vendor, amount, date, paid: false };
    s.payments.push(p);
    return p;
  });
}

export async function togglePayment(id: string) {
  return mutate((s) => {
    const p = s.payments.find((x) => x.id === id);
    if (p) p.paid = !p.paid;
  });
}

export async function removePayment(id: string) {
  return mutate((s) => {
    s.payments = s.payments.filter((x) => x.id !== id);
  });
}

// ---------- Seating floor plan ----------

export async function getSeatingLayout(): Promise<SeatingLayout> {
  const s = await readStore();
  return s.seatingLayout;
}

/** Full-replace save — the floor-plan editor owns the whole layout client-side and autosaves it here. */
export async function saveSeatingLayout(layout: SeatingLayout) {
  return mutate((s) => {
    s.seatingLayout = layout;
  });
}

// ---------- BrooksWay ----------

export async function submitBwSlip(input: { game: BwGame; name: string; answers: Record<number, number> }, opts: { test?: boolean } = {}) {
  return mutate((s) => {
    const ticket = Math.floor(100000 + Math.random() * 900000).toString();
    const slip: BwSlip = { id: uid("slip"), ticket, game: input.game, name: input.name, answers: input.answers, paid: false, createdAt: Date.now() };
    if (opts.test) slip.test = true;
    s.bwSlips.push(slip);
    return slip;
  });
}

export async function markSlipPaid(id: string, paid = true) {
  return mutate((s) => {
    const slip = s.bwSlips.find((x) => x.id === id);
    if (slip) slip.paid = paid;
  });
}

export async function deleteTestSlips(): Promise<number> {
  return mutate((s) => {
    const before = s.bwSlips.length;
    s.bwSlips = s.bwSlips.filter((x) => !x.test);
    return before - s.bwSlips.length;
  });
}

export async function getBwSlips() {
  const s = await readStore();
  return s.bwSlips;
}

// One payment can cover several slips: they share a short reference like
// "BW7K2Q" that the guest uses on their PayShap / cash / PayFast payment.
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I lookalikes

function newPayRef(taken: Set<string>): string {
  for (;;) {
    let ref = "BW";
    for (let i = 0; i < 4; i++) ref += REF_ALPHABET[Math.floor(Math.random() * REF_ALPHABET.length)];
    if (!taken.has(ref)) return ref;
  }
}

/**
 * Group the given slips that still need paying (not paid, not already
 * claimed) under one reference — reusing their existing one if they already
 * share it. Returns null if there's nothing left to pay.
 */
export async function prepareBwPayment(slipIds: string[]): Promise<{ ref: string; amount: number; tickets: string[] } | null> {
  return mutate((s) => {
    const ids = new Set(slipIds);
    const due = s.bwSlips.filter((x) => ids.has(x.id) && !x.paid && !x.claimedAt);
    if (due.length === 0) return null;
    const shared = due[0].payRef && due.every((x) => x.payRef === due[0].payRef) ? due[0].payRef : undefined;
    // Never reuse a reference that also covers slips outside this payment.
    const clean = shared && s.bwSlips.every((x) => x.payRef !== shared || due.includes(x));
    const ref = clean ? shared! : newPayRef(new Set(s.bwSlips.map((x) => x.payRef).filter((r): r is string => !!r)));
    due.forEach((x) => (x.payRef = ref));
    return { ref, amount: due.length * BW_SLIP_PRICE, tickets: due.map((x) => x.ticket) };
  });
}

/** Guest says they've paid (PayShap) or will pay cash — the couple still confirms it. */
export async function claimBwPayment(ref: string, method: BwPayMethod) {
  return mutate((s) => {
    const now = Date.now();
    s.bwSlips.forEach((x) => {
      if (x.payRef === ref && !x.paid) {
        x.payMethod = method;
        x.claimedAt = now;
      }
    });
  });
}

export async function markBwPaymentPaid(ref: string, paid = true) {
  return mutate((s) => {
    s.bwSlips.forEach((x) => {
      if (x.payRef === ref) x.paid = paid;
    });
  });
}

/**
 * PayFast ITN: m_payment_id is a payment reference (or, for slips paid
 * before references existed, a single slip id). Only marks paid if PayFast
 * received at least the full amount for every slip under it.
 */
export async function markBwPaidFromPayfast(paymentId: string, amountGross: number): Promise<boolean> {
  return mutate((s) => {
    const slips = s.bwSlips.filter((x) => x.payRef === paymentId || x.id === paymentId);
    if (slips.length === 0 || amountGross + 0.001 < slips.length * BW_SLIP_PRICE) return false;
    slips.forEach((x) => {
      x.paid = true;
      x.payMethod = "payfast";
    });
    return true;
  });
}

export async function getBwPaymentSettings(): Promise<BwPaymentSettings> {
  const s = await readStore();
  return s.bwPayment;
}

export async function setBwPaymentSettings(settings: BwPaymentSettings) {
  return mutate((s) => {
    s.bwPayment = settings;
  });
}

export async function getBwState() {
  const s = await readStore();
  return s.bwState;
}

export async function setBwResult(game: BwGame, questionIndex: number, answer: number) {
  return mutate((s) => {
    s.bwState[game].results[questionIndex] = answer;
  });
}

export async function setBwRevealed(game: BwGame, revealed: boolean) {
  return mutate((s) => {
    s.bwState[game].revealed = revealed;
  });
}

export async function setBwLaunched(game: BwGame, launched: boolean) {
  return mutate((s) => {
    s.bwState[game].launched = launched;
  });
}

export async function setBwPrize(game: BwGame, prize: number) {
  return mutate((s) => {
    s.bwState[game].prize = prize;
  });
}

// ---------- BrooksWay question bank ----------

export async function getBwQuestions() {
  const s = await readStore();
  return s.bwQuestions;
}

export async function addBwQuestion(game: BwGame) {
  return mutate((s) => {
    s.bwQuestions[game].push({
      q: { en: "New question", af: "Nuwe vraag" },
      options: [
        { en: "Option A", af: "Opsie A" },
        { en: "Option B", af: "Opsie B" },
      ],
    });
  });
}

export async function updateBwQuestion(game: BwGame, index: number, item: BwQuestion) {
  return mutate((s) => {
    if (!s.bwQuestions[game][index]) throw new Error("Question not found");
    s.bwQuestions[game][index] = item;
  });
}

export async function removeBwQuestion(game: BwGame, index: number) {
  return mutate((s) => {
    s.bwQuestions[game] = s.bwQuestions[game].filter((_, i) => i !== index);
  });
}

export async function moveBwQuestion(game: BwGame, index: number, direction: "up" | "down") {
  return mutate((s) => {
    const list = s.bwQuestions[game];
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    s.bwQuestions[game] = copy;
  });
}

// ---------- Site photo overrides ----------

export async function getPhotos() {
  const s = await readStore();
  return s.photos;
}

export async function setPhoto(slot: string, url: string) {
  return mutate((s) => {
    if (url) s.photos[slot] = url;
    else delete s.photos[slot];
  });
}

export async function getPhotoPositions() {
  const s = await readStore();
  return s.photoPositions;
}

export async function setPhotoPosition(slot: string, position: PhotoPosition) {
  return mutate((s) => {
    s.photoPositions[slot] = position;
  });
}

// ---------- Site copy (English / Afrikaans text overrides) ----------

export async function getCopy() {
  const s = await readStore();
  return s.copy;
}

export async function setCopyEntry(key: string, en: string, af: string) {
  return mutate((s) => {
    s.copy[key] = { en, af };
  });
}

// ---------- PayFast settings (BrooksWay payments) ----------

export async function getPayfastSettings() {
  const s = await readStore();
  return s.payfast;
}

export async function setPayfastSettings(settings: PayfastSettings) {
  return mutate((s) => {
    s.payfast = settings;
  });
}

// ---------- Guest notifications ----------

export async function getUnnotifiedRsvpEmails(): Promise<string[]> {
  const s = await readStore();
  const notified = new Set(s.notifiedEmails);
  const emails = new Set<string>();
  s.rsvps.forEach((r) => {
    if (r.email && r.email !== "—" && !notified.has(r.email)) emails.add(r.email);
  });
  return [...emails];
}

export async function markEmailsNotified(emails: string[]) {
  return mutate((s) => {
    const set = new Set(s.notifiedEmails);
    emails.forEach((e) => set.add(e));
    s.notifiedEmails = [...set];
  });
}

/** One row per attending household with a phone number, deduplicated by number. */
export async function getWhatsappContacts(): Promise<WhatsappContact[]> {
  const s = await readStore();
  const sent = new Set(s.whatsappSent);
  const byKey = new Map<string, WhatsappContact>();
  const contacts: WhatsappContact[] = [];
  for (const r of [...s.rsvps].sort((a, b) => a.family.localeCompare(b.family))) {
    if (r.members.length === 0 || !r.phone || r.phone === "—") continue;
    const number = toWhatsappNumber(r.phone);
    const key = number || r.phone;
    const existing = byKey.get(key);
    if (existing) {
      // Same phone on two RSVPs: one message, both households named.
      existing.family += ` & ${r.family}`;
      existing.attending.push(...r.members.map((m) => m.name));
      continue;
    }
    const contact: WhatsappContact = {
      number,
      phone: r.phone,
      family: r.family,
      firstName: (r.members[0]?.name || r.family).trim().split(/\s+/)[0],
      attending: r.members.map((m) => m.name),
      sent: !!number && sent.has(number),
    };
    byKey.set(key, contact);
    contacts.push(contact);
  }
  return contacts;
}

export async function setWhatsappSent(number: string, sent: boolean) {
  return mutate((s) => {
    const set = new Set(s.whatsappSent);
    if (sent) set.add(number);
    else set.delete(number);
    s.whatsappSent = [...set];
  });
}

// ---------- Story timeline ----------

export async function getStory(): Promise<StoryItem[]> {
  const s = await readStore();
  return s.story;
}

export async function updateStoryItem(index: number, item: StoryItem) {
  return mutate((s) => {
    if (!s.story[index]) throw new Error("Story item not found");
    s.story[index] = item;
  });
}

export async function setStoryItemImage(index: number, image: string) {
  return mutate((s) => {
    if (!s.story[index]) throw new Error("Story item not found");
    s.story[index].image = image;
  });
}

export async function setStoryItemPosition(index: number, position: PhotoPosition) {
  return mutate((s) => {
    if (!s.story[index]) throw new Error("Story item not found");
    s.story[index].position = position;
  });
}

export async function addStoryItem() {
  return mutate((s) => {
    s.story.push({ year: "", title: { en: "New moment", af: "Nuwe oomblik" }, image: "" });
  });
}

export async function removeStoryItem(index: number) {
  return mutate((s) => {
    s.story = s.story.filter((_, i) => i !== index);
  });
}

export async function moveStoryItem(index: number, direction: "up" | "down") {
  return mutate((s) => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= s.story.length) return;
    const copy = [...s.story];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    s.story = copy;
  });
}

export type { BwGameState };
