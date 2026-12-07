/** Outreach compliance gate (CAN-SPAM style). Drafts only until approved. */

export interface OutreachCheckInput {
  recipientEmail: string;
  suppressed: Set<string>; // lowercase emails/domains
  sentTodayCount: number;
  dailyLimit: number;
  isFirstContact: boolean;
  founderApproved: boolean;
  hasPhysicalAddress: boolean;
  hasUnsubscribeLink: boolean;
  identifiesAsAutomatedWhenAI: boolean;
  channel: "email" | "sms" | "call";
}

export function canSendOutreach(i: OutreachCheckInput): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const email = i.recipientEmail.trim().toLowerCase();
  const domain = email.split("@")[1] ?? "";
  if (i.channel !== "email") reasons.push(`${i.channel} outreach is disabled pending compliance review`);
  if (i.suppressed.has(email) || (domain && i.suppressed.has(`@${domain}`))) reasons.push("Recipient is on suppression list");
  if (i.sentTodayCount >= i.dailyLimit) reasons.push("Daily outreach limit reached");
  if (i.isFirstContact && !i.founderApproved) reasons.push("Initial outreach requires founder approval");
  if (!i.hasPhysicalAddress) reasons.push("Message missing valid physical postal address");
  if (!i.hasUnsubscribeLink) reasons.push("Message missing opt-out mechanism");
  if (!i.identifiesAsAutomatedWhenAI) reasons.push("AI-drafted message must not be misrepresented as personal human communication");
  return { ok: reasons.length === 0, reasons };
}
