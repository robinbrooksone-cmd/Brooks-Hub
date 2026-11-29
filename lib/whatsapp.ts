/**
 * Turn a phone number as typed on the RSVP form into WhatsApp's international
 * digits-only form (e.g. "076 990 8732" -> "27769908732"). Local numbers are
 * assumed South African. Returns null when it doesn't look like a mobile number.
 */
export function toWhatsappNumber(raw: string): string | null {
  let digits = (raw || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "27" + digits.slice(1);
  digits = digits.replace(/\D/g, "");
  if (digits.startsWith("27") && digits.length !== 11) return null;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

export type WhatsappContact = {
  /** Digits-only international number, or null if the RSVP number can't be used. */
  number: string | null;
  phone: string; // as the guest typed it
  family: string;
  firstName: string;
  attending: string[];
  sent: boolean;
};
