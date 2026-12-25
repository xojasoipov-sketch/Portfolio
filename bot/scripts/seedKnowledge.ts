/**
 * Upserts the source facts into xbot_knowledge_items, which is what the AI
 * agent actually reads. Idempotent — safe to re-run after an edit; run via
 * `npm run seed:knowledge`.
 */
import { db } from "../src/db/client.js";
import { PROFILE, PROJECTS, CONTACT } from "../src/ai/knowledgeData.js";
import {
  DIFFERENTIATORS,
  DIRECTIONS,
  FAQ,
  PACKAGES,
  PROCESS,
  SERVICE_CATALOG,
  TECH_STACK,
  TERMS,
} from "../src/ai/knowledgeSeed.js";

const rows: { category: string; key: string; content: unknown }[] = [
  { category: "portfolio", key: "profile", content: PROFILE },
  { category: "portfolio", key: "differentiators", content: DIFFERENTIATORS },
  { category: "services", key: "directions", content: DIRECTIONS },
  { category: "experience", key: "process", content: PROCESS },
  { category: "skills", key: "tech_stack", content: TECH_STACK },
  { category: "pricing", key: "catalog", content: SERVICE_CATALOG },
  { category: "pricing", key: "packages", content: PACKAGES },
  { category: "faq", key: "terms", content: TERMS },
  { category: "faq", key: "questions", content: FAQ },
  { category: "contact", key: "main", content: CONTACT },
  ...PROJECTS.map((p) => ({ category: "projects", key: p.key, content: p })),
];

async function main() {
  for (const row of rows) {
    const { error } = await db.from("xbot_knowledge_items").upsert(
      { category: row.category, key: row.key, content: row.content, updated_at: new Date().toISOString() },
      // Prices are edited from the bot's admin panel; a re-seed must not undo that.
      { onConflict: "category,key", ignoreDuplicates: row.category === "pricing" },
    );
    if (error) {
      console.error(`FAILED ${row.category}/${row.key}:`, error.message);
      process.exitCode = 1;
    } else {
      console.log(`OK ${row.category}/${row.key}`);
    }
  }
}

main();
