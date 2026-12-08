/**
 * Read-only audit script: finds every DB field containing "dreampath-platform.com",
 * extracts filenames, and matches them (case-insensitive) against local files in
 * public/images (recursively).
 *
 * Usage: npx tsx scripts/audit-legacy-media.ts
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const NEEDLE = "dreampath-platform.com";
const SOURCE_DIR = path.join(process.cwd(), "public", "images");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

interface Hit {
  table: string;
  column: string;
  id: string;
  label?: string;
  url: string;
  filename: string;
}

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function extractUrls(value: string): string[] {
  const matches = value.match(/https?:\/\/[^\s"'<>)]*dreampath-platform\.com[^\s"'<>)]*/gi);
  if (matches && matches.length > 0) return matches;
  if (value.toLowerCase().includes(NEEDLE)) return [value.trim()];
  return [];
}

function extractFilename(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    return decodeURIComponent(path.basename(u.pathname));
  } catch {
    const cleaned = rawUrl.split("?")[0].split("#")[0];
    return decodeURIComponent(path.basename(cleaned));
  }
}

async function main() {
  const hits: Hit[] = [];

  // 1. Dynamic PostgreSQL scan across EVERY text/varchar/json/jsonb column in public schema
  const cols = await prisma.$queryRaw<
    Array<{ table_name: string; column_name: string; data_type: string }>
  >`
    SELECT table_name, column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND data_type IN ('text', 'character varying', 'json', 'jsonb')
    ORDER BY table_name, column_name
  `;

  for (const { table_name, column_name } of cols) {
    // Check if table has an "id" column for reporting
    const hasId = cols.some(
      (c) => c.table_name === table_name && c.column_name === "id"
    );
    const hasTitle = cols.some(
      (c) => c.table_name === table_name && c.column_name === "title"
    );
    const idExpr = hasId ? `"id"::text` : `ctid::text`;
    const labelExpr = hasTitle ? `"title"::text` : `NULL::text`;

    const query = `
      SELECT ${idExpr} AS row_id, ${labelExpr} AS row_label, "${column_name}"::text AS val
      FROM "${table_name}"
      WHERE "${column_name}"::text ILIKE '%${NEEDLE}%'
    `;
    const rows = await pool.query<{ row_id: string; row_label: string | null; val: string }>(query);
    for (const row of rows.rows) {
      for (const url of extractUrls(row.val)) {
        hits.push({
          table: table_name,
          column: column_name,
          id: row.row_id,
          label: row.row_label ?? undefined,
          url,
          filename: extractFilename(url),
        });
      }
    }
  }

  // 2. Scan local source folder (public/images)
  const localFiles = walkFiles(SOURCE_DIR);
  const localByLowerName = new Map<string, string[]>();
  for (const fullPath of localFiles) {
    const key = path.basename(fullPath).toLowerCase();
    const list = localByLowerName.get(key) ?? [];
    list.push(path.relative(process.cwd(), fullPath));
    localByLowerName.set(key, list);
  }

  // 3. Group hits by unique URL and match against local files
  const uniqueUrls = new Map<
    string,
    { url: string; filename: string; count: number; locations: string[]; sampleRows: string[] }
  >();
  for (const h of hits) {
    const existing = uniqueUrls.get(h.url) ?? {
      url: h.url,
      filename: h.filename,
      count: 0,
      locations: [],
      sampleRows: [],
    };
    existing.count += 1;
    const loc = `${h.table}.${h.column}`;
    if (!existing.locations.includes(loc)) existing.locations.push(loc);
    if (existing.sampleRows.length < 3) {
      existing.sampleRows.push(`${h.table}(${h.id}${h.label ? ` "${h.label}"` : ""})`);
    }
    uniqueUrls.set(h.url, existing);
  }

  const matched: Array<{
    url: string;
    filename: string;
    count: number;
    locations: string[];
    localMatches: string[];
  }> = [];
  const unmatched: Array<{
    url: string;
    filename: string;
    count: number;
    locations: string[];
    sampleRows: string[];
  }> = [];
  const usedLocalLower = new Set<string>();

  for (const entry of uniqueUrls.values()) {
    const localMatches = localByLowerName.get(entry.filename.toLowerCase());
    if (localMatches && localMatches.length > 0) {
      usedLocalLower.add(entry.filename.toLowerCase());
      matched.push({
        url: entry.url,
        filename: entry.filename,
        count: entry.count,
        locations: entry.locations,
        localMatches,
      });
    } else {
      unmatched.push(entry);
    }
  }

  const unusedLocal = localFiles
    .filter((f) => !usedLocalLower.has(path.basename(f).toLowerCase()))
    .map((f) => path.relative(process.cwd(), f));

  // 4. Print report
  console.log("=== LEGACY MEDIA AUDIT REPORT (dreampath-platform.com) ===");
  console.log(`Source folder: ${SOURCE_DIR}`);
  console.log(`Total DB field hits: ${hits.length}`);
  console.log(`Unique legacy URLs: ${uniqueUrls.size}`);
  console.log(`Matched unique URLs: ${matched.length} (${matched.reduce((s, m) => s + m.count, 0)} DB rows)`);
  console.log(`Unmatched unique URLs: ${unmatched.length} (${unmatched.reduce((s, u) => s + u.count, 0)} DB rows)`);
  console.log(`Unused local files in public/images: ${unusedLocal.length}`);

  console.log("\n--- BREAKDOWN BY TABLE.COLUMN ---");
  const byCol = new Map<string, number>();
  for (const h of hits) {
    const key = `${h.table}.${h.column}`;
    byCol.set(key, (byCol.get(key) ?? 0) + 1);
  }
  for (const [k, v] of byCol.entries()) {
    console.log(`  ${k}: ${v} row(s)`);
  }

  console.log("\n--- MATCHED URLs ---");
  if (matched.length === 0) console.log("  (none)");
  for (const m of matched) {
    console.log(
      `  [MATCH] ${m.filename} (${m.count} rows across ${m.locations.join(", ")})\n` +
        `          DB URL : ${m.url}\n` +
        `          Local  : ${m.localMatches.join(" | ")}`
    );
  }

  console.log("\n--- UNMATCHED URLs ---");
  if (unmatched.length === 0) console.log("  (none)");
  for (const u of unmatched) {
    console.log(
      `  [MISSING] ${u.filename} (${u.count} rows across ${u.locations.join(", ")})\n` +
        `            DB URL : ${u.url}\n` +
        `            Sample : ${u.sampleRows.join("; ")}`
    );
  }

  console.log("\n--- UNUSED LOCAL FILES (public/images) ---");
  if (unusedLocal.length === 0) console.log("  (none)");
  for (const f of unusedLocal) {
    console.log(`  [UNUSED] ${f}`);
  }

  console.log("\n--- ALSO CHECKING NON-LEGACY Course.imageUrl VALUES ---");
  const otherCourses = await prisma.course.findMany({
    select: { id: true, title: true, imageUrl: true, isPublished: true },
  });
  const hosts = new Map<string, number>();
  for (const c of otherCourses) {
    if (!c.imageUrl) {
      hosts.set("(null/empty)", (hosts.get("(null/empty)") ?? 0) + 1);
      continue;
    }
    try {
      const h = new URL(c.imageUrl).host;
      hosts.set(h, (hosts.get(h) ?? 0) + 1);
    } catch {
      hosts.set(`(relative: ${c.imageUrl})`, (hosts.get(`(relative: ${c.imageUrl})`) ?? 0) + 1);
    }
  }
  for (const [h, cnt] of hosts.entries()) {
    console.log(`  ${h}: ${cnt} course(s)`);
  }
}

main()
  .catch((err) => {
    console.error("Audit failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
