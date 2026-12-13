import type { ActivityRow } from "@/lib/admin-activity.functions";
import type { Prospect, ProspectStage } from "@/lib/crm.functions";
import type { AllAccessCustomer } from "@/lib/all-access-customers";

export type Contact = {
  key: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  stage: ProspectStage;
  source: string;
  notes: string;
  nextFollowUp: string | null;
  prospectId: string | null;
  purchases: number;
  downloads: number;
  spendCents: number;
  lastActivity: string | null;
  activity: ActivityRow[];
  allAccess: AllAccessCustomer | null;
};

const norm = (e?: string | null) => (e ? e.trim().toLowerCase() : "");

export function buildContacts(
  rows: ActivityRow[],
  prospects: Prospect[],
  allAccess: AllAccessCustomer[] = [],
): Contact[] {
  const map = new Map<string, Contact>();

  const ensure = (key: string, seed: Partial<Contact>): Contact => {
    let c = map.get(key);
    if (!c) {
      c = {
        key,
        email: null,
        name: null,
        phone: null,
        stage: "new_lead",
        source: "activity",
        notes: "",
        nextFollowUp: null,
        prospectId: null,
        purchases: 0,
        downloads: 0,
        spendCents: 0,
        lastActivity: null,
        activity: [],
        allAccess: null,
      };
      map.set(key, c);
    }
    Object.assign(c, { ...seed, ...{} });
    return c;
  };

  for (const r of rows) {
    const key = norm(r.email) || `row:${r.id}`;
    const c = ensure(key, {});
    if (!c.email && r.email) c.email = r.email;
    if (!c.name && r.name) c.name = r.name;
    c.activity.push(r);
    if (r.kind === "purchase") {
      if (r.paid) {
        c.purchases += 1;
        c.spendCents += r.amount_cents ?? 0;
      }
    } else {
      c.downloads += 1;
    }
    if (!c.lastActivity || r.created_at > c.lastActivity) c.lastActivity = r.created_at;
  }

  for (const p of prospects) {
    const key = norm(p.email) || `prospect:${p.id}`;
    const c = ensure(key, {});
    c.prospectId = p.id;
    c.email = c.email ?? p.email;
    c.name = p.name ?? c.name;
    c.phone = p.phone;
    c.stage = p.stage;
    c.source = p.source;
    c.notes = p.notes;
    c.nextFollowUp = p.next_follow_up_at;
  }

  for (const member of allAccess) {
    const key = norm(member.email);
    if (!key) continue;
    const c = ensure(key, {});
    c.email ??= member.email;
    c.name ??= member.name;
    c.phone ??= member.phone;
    c.allAccess = member;
    if (c.source === "activity") c.source = "All Access";
    if (!c.prospectId && member.payments.some((p) => p.amountCents > 0)) c.stage = "client";
    if (!c.lastActivity || member.updatedAt > c.lastActivity) c.lastActivity = member.updatedAt;
  }

  // Contacts with confirmed purchases and no manual stage are clients.
  for (const c of map.values()) {
    if (!c.prospectId && c.purchases > 0) c.stage = "client";
  }

  return [...map.values()].sort((a, b) =>
    (a.lastActivity ?? "") < (b.lastActivity ?? "") ? 1 : -1,
  );
}
