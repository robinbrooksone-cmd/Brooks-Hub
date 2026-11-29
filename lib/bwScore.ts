import type { BwSlip } from "./types";

/** How many of a slip's picks match the answers entered so far. */
export function scoreSlip(slip: BwSlip, results: Record<number, number>): number {
  let correct = 0;
  for (const [k, v] of Object.entries(results)) if (slip.answers[Number(k)] === v) correct++;
  return correct;
}

/** Paid, non-test slips with the best score (all of them on a tie). Empty until an answer is set. */
export function bwLeaders(slips: BwSlip[], results: Record<number, number>): { slips: BwSlip[]; score: number } {
  const eligible = slips.filter((s) => s.paid && !s.test);
  if (eligible.length === 0 || Object.keys(results).length === 0) return { slips: [], score: 0 };
  const score = Math.max(...eligible.map((s) => scoreSlip(s, results)));
  return { slips: eligible.filter((s) => scoreSlip(s, results) === score), score };
}
