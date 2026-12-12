/**
 * Meta's reason for a send that failed after it was accepted (a `failed` delivery status) can quote what the
 * message carried. wacrm keeps no copy of a redacted send's values (send-message.ts), so it can't take those
 * out by matching them; instead every web link and every run of 4 or more digits (codes, phone numbers, ids)
 * is shown as [redacted] before the reason is logged or stored (Bnerd). Meta's numeric code is kept apart.
 */
const LINK = /\b(?:https?:\/\/|www\.)\S+/gi;
const DIGITS = /\d{4,}/g;

export function maskFailureText(text: string): string;
export function maskFailureText(text: string | null): string | null;
export function maskFailureText(text: string | null): string | null {
  if (text === null) return null;
  return text.replace(LINK, '[redacted]').replace(DIGITS, '[redacted]');
}
