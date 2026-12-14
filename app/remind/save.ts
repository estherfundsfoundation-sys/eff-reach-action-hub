/* Saving reminders from another tool (Break it down, Leave on time). Signed in, they go to her My REACH account;
   signed out, or if her sign-in has run out, they are kept in this browser and move to her account when she signs in. */
import { call, SignedOut, writePass, type Pass } from "../myreach/pass";
import { readLocal, writeLocal, localId, type Item } from "./lib";
import type { Kind } from "./parse";

export type NewReminder = { title: string; note?: string | null; kind: Kind; due_at: string; all_day: boolean; nudge_keys: string[]; remind_at: string[]; group_id?: string | null; step_no?: number | null; est_minutes?: number | null };

export async function saveMany(list: NewReminder[], pass: Pass | null): Promise<{ where: "account" | "phone"; n: number }> {
  const rows = list.slice(0, 12);
  if (pass) {
    try { await call("eff_reach_remind_save", { p_token: pass.token, p: rows.map((r) => ({ ...r, email_on: true })) }); return { where: "account", n: rows.length }; }
    catch (x) { if (x instanceof SignedOut) writePass(null); else throw x; }
  }
  const now = new Date().toISOString();
  const add: Item[] = rows.map((r) => ({ id: localId(), title: r.title, note: r.note || null, kind: r.kind, due_at: r.due_at, all_day: r.all_day, nudge_keys: r.nudge_keys, email_on: true, group_id: r.group_id || null, step_no: r.step_no ?? null, est_minutes: r.est_minutes ?? null, done_at: null, created_at: now, remind_at: r.remind_at }));
  writeLocal([...readLocal(), ...add]);
  return { where: "phone", n: rows.length };
}
export const newGroup = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));
