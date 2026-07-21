import { randomUUID } from "node:crypto";

const linksByCode = new Map();
const linksById = [];

export function addLink({ originalUrl, code, baseUrl }) {
  const shortPath = `/${code}`;
  const link = {
    id: randomUUID(),
    originalUrl,
    code,
    shortPath,
    shortUrl: new URL(shortPath, baseUrl).toString(),
    createdAt: new Date().toISOString()
  };

  linksByCode.set(code, link);
  linksById.unshift(link);

  return link;
}

export function findLinkByCode(code) {
  return linksByCode.get(code) ?? null;
}

export function deleteLinkByCode(code) {
  const link = findLinkByCode(code);

  if (!link) {
    return null;
  }

  linksByCode.delete(code);

  const index = linksById.findIndex((item) => item.code === code);
  if (index !== -1) {
    linksById.splice(index, 1);
  }

  return link;
}

export function getRecentLinks(limit = 20) {
  return linksById.slice(0, limit);
}

export function hasCode(code) {
  return linksByCode.has(code);
}

export function resetStore() {
  linksByCode.clear();
  linksById.length = 0;
}
