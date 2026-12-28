import menuData from "../data/storeMenus.json";
import { findStoreMenu, parseStoreMenus, type StoreMenuRecord } from "../utils/storeMenus";
import type { Store } from "../types/store";
import { useI18n, type Language } from "../i18n";

const records = parseStoreMenus(menuData);
export const getStoreMenu = (store: Store) => findStoreMenu(records,store);

export function StoreMenuContent({ menu, language }: { menu: StoreMenuRecord; language: Language }) {
  const en = language === "en";
  const summary = menu.summary;
  const hasPrice = Boolean(summary?.items.some(item=>item.priceKrw !== undefined));
  return (
    <section className="mt-4 min-w-0 rounded-lg border border-slate-200 bg-white p-3" aria-label={en ? "Store menu" : "매장 메뉴"}>
      <h3 className="text-sm font-black text-primary">{en ? "Menu" : "메뉴 안내"}</h3>
      {summary ? (
        <>
          <p className="mt-2 text-xs font-bold text-slate-600">
            {summary.scope === "brand"
              ? (en ? "Brand menu (branch availability varies)" : "본사 대표 메뉴 · 지점별 판매 여부 확인")
              : (en ? "Selected branch menu" : "해당 지점 대표 메뉴")}
          </p>
          <ul className="mt-2 divide-y divide-slate-100 rounded-lg bg-appbg px-3">
            {summary.items.map(item=>(
              <li key={item.name} className="flex min-w-0 items-center justify-between gap-3 py-2 text-sm text-slate-800">
                <span className="min-w-0 break-words">{en ? (item.nameEn || item.name) : item.name}</span>
                {item.priceKrw !== undefined && <strong className="shrink-0 whitespace-nowrap font-black">{en ? "₩"+item.priceKrw.toLocaleString("en-US") : item.priceKrw.toLocaleString("ko-KR")+"원"}</strong>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            {hasPrice
              ? (en ? `${summary.priceBasisEn || summary.priceBasis} · Counter prices may vary.` : `${summary.priceBasis} 기준이며 현장 가격과 다를 수 있습니다.`)
              : (en ? "Prices and availability: check the store or full menu." : "지점 가격과 판매 여부는 전체 메뉴 또는 매장에서 확인하세요.")}
          </p>
          <a href={summary.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block break-words text-xs font-semibold text-accent underline underline-offset-2">
            {en ? "Menu summary source" : "대표 메뉴 출처"}: {summary.sourceName}
          </a>
        </>
      ) : (
        <p className="mt-2 text-xs leading-5 text-slate-600">{en ? "Check the current menu and prices at the verified external listing." : "최신 메뉴와 가격은 확인된 외부 메뉴 링크에서 확인하세요."}</p>
      )}
      <a href={menu.menuUrl} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-primary hover:bg-slate-50">
        {en ? "View full menu ↗" : "전체 메뉴 보기 ↗"}
      </a>
      <p className="mt-2 break-words text-xs leading-5 text-slate-500">
        {en ? "Link" : "링크"}: {menu.menuSourceName} · {en ? "Checked" : "확인일"} {menu.verifiedAt}
      </p>
    </section>
  );
}
export default function StoreMenu({store}:{store:Store}) {
  const {language} = useI18n();
  const menu = getStoreMenu(store);
  return menu ? <StoreMenuContent menu={menu} language={language}/> : null;
}
