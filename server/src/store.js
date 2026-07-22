import { randomUUID } from "node:crypto";
import { getSql } from "./database.js";

export async function addLink({ originalUrl, code, baseUrl }) {
  const sql = getSql();
  const id = randomUUID();
  const rows = await sql`
    INSERT INTO links (id, code, original_url)
    VALUES (${id}, ${code}, ${originalUrl})
    RETURNING id, code, original_url, created_at
  `;

  return mapLinkRow(rows[0], baseUrl);
}

export async function findLinkByCode(code, baseUrl = null) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, code, original_url, created_at
    FROM links
    WHERE code = ${code}
    LIMIT 1
  `;

  return rows[0] ? mapLinkRow(rows[0], baseUrl) : null;
}

export async function deleteLinkByCode(code, baseUrl = null) {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM links
    WHERE code = ${code}
    RETURNING id, code, original_url, created_at
  `;

  return rows[0] ? mapLinkRow(rows[0], baseUrl) : null;
}

export async function getRecentLinks(limit = 20, baseUrl = null) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, code, original_url, created_at
    FROM links
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;

  return rows.map((row) => mapLinkRow(row, baseUrl));
}

export async function hasCode(code) {
  const sql = getSql();
  const rows = await sql`
    SELECT 1
    FROM links
    WHERE code = ${code}
    LIMIT 1
  `;

  return rows.length > 0;
}

export async function resetStore() {
  const sql = getSql({ preferTestUrl: true });
  await sql.query("TRUNCATE TABLE links");
}

function mapLinkRow(row, baseUrl) {
  const shortPath = `/${row.code}`;

  return {
    id: row.id,
    originalUrl: row.original_url,
    code: row.code,
    shortPath,
    shortUrl: baseUrl ? new URL(shortPath, baseUrl).toString() : null,
    createdAt: new Date(row.created_at).toISOString()
  };
}
