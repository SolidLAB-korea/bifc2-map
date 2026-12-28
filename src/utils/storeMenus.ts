export type MenuItem = { name: string; nameEn?: string; priceKrw?: number };
export type MenuSummary = {
  scope: "brand" | "branch";
  sourceName: string; sourceUrl: string; items: MenuItem[];
  priceBasis?: string; priceBasisEn?: string;
};
export type StoreMenuRecord = {
  storeId: string; storeName: string; floor: string;
  verifiedAt: string; menuUrl: string; menuSourceName: string;
  summary?: MenuSummary;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max = 160): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max && !/[\u0000-\u001f]/.test(value);
const date = (value: unknown): value is string =>
  typeof value === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value + "T00:00:00Z")) &&
  new Date(value + "T00:00:00Z").toISOString().slice(0,10) === value;
function safeUrl(value: unknown): value is string {
  if (!text(value, 2048)) return false;
  try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname && !url.username && !url.password; }
  catch { return false; }
}
function parseSummary(value: unknown): MenuSummary | undefined {
  if (!isObject(value) || (value.scope !== "brand" && value.scope !== "branch") ||
      !text(value.sourceName) || !safeUrl(value.sourceUrl) || !Array.isArray(value.items)) return;
  const {scope, sourceName, sourceUrl} = value;
  const priceBasis = scope === "branch" && text(value.priceBasis) ? value.priceBasis : undefined;
  const priceBasisEn = priceBasis && text(value.priceBasisEn) ? value.priceBasisEn : undefined;
  const items: MenuItem[] = [];
  const names = new Set<string>();
  for (const raw of value.items) {
    if (!isObject(raw) || !text(raw.name,100) || names.has(raw.name.trim())) continue;
    names.add(raw.name.trim());
    const item: MenuItem = {name:raw.name.trim()};
    if (text(raw.nameEn,100)) item.nameEn = raw.nameEn.trim();
    if (priceBasis && typeof raw.priceKrw === "number" && Number.isInteger(raw.priceKrw) && raw.priceKrw > 0 && raw.priceKrw <= 1_000_000) item.priceKrw = raw.priceKrw;
    items.push(item);
    if (items.length === 5) break;
  }
  return items.length ? {scope,sourceName,sourceUrl,items,priceBasis,priceBasisEn} : undefined;
}
export function parseStoreMenus(raw: unknown): StoreMenuRecord[] {
  if (!isObject(raw) || !Array.isArray(raw.menus)) return [];
  const rows: StoreMenuRecord[] = [];
  const ids = new Set<string>();
  for (const value of raw.menus) {
    if (!isObject(value)) continue;
    const {storeId,storeName,floor,verifiedAt,menuUrl,menuSourceName} = value;
    if (!text(storeId,200) || ids.has(storeId) || !text(storeName) || !text(floor,3) ||
        !["1F","2F","3F"].includes(floor) || !date(verifiedAt) || !safeUrl(menuUrl) || !text(menuSourceName)) continue;
    ids.add(storeId);
    rows.push({storeId,storeName,floor,verifiedAt,menuUrl,menuSourceName,summary:parseSummary(value.summary)});
  }
  return rows;
}
export function findStoreMenu(rows: StoreMenuRecord[], store: {id:string; name:string; floor:string}): StoreMenuRecord | undefined {
  return rows.find(row=>row.storeId===store.id && row.storeName===store.name && row.floor===store.floor);
}
