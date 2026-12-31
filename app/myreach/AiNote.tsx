import "./ai-note.css";

/* How EFF uses AI, in Shayna's approved words (31 Dec 2026). It stands before a student sends anything the AI assistant may
   read: the Emergency Grant (the proof step and the send step) and the early access form. The Balance Screening's permission
   carries the same sentence from the database (eff_bal_consent_terms), and MyEFF's privacy page has it too.
   What it promises is true in code: MyEFF's lib/ai.ts sends a student's words only through a door that keeps nothing and
   never trains on it, and only a person approves money (/approve). Change the words in all of those places together. */
export const AI_NOTE = "EFF uses an AI assistant to help read what you send us and answer you faster. The AI company isn\u2019t allowed to keep it or train on it. A person at EFF makes every decision about money.";

export default function AiNote() {
  return <p className="ai-note">{AI_NOTE}</p>;
}
