import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { categories, floors } from "../data/stores";
import { useI18n } from "../i18n";
import type { Floor, Store } from "../types/store";
import type { RoutePoint } from "../utils/indoorRoute";
import { floorAspectRatioMap, floorImageMap } from "./MapView";
import RouteOverlay from "./RouteOverlay";
import StoreMarker from "./StoreMarker";

type MobileMapExplorerProps = {
  floor: Floor;
  stores: Store[];
  results: Store[];
  selectedStore: Store | null;
  query: string;
  selectedCategory: string;
  routePoints?: RoutePoint[];
  routeInstruction?: string;
  isLoading: boolean;
  onQueryChange: (query: string) => void;
  onCategoryChange: (category: string) => void;
  onFloorChange: (floor: Floor) => void;
  onStoreSelect: (store: Store) => void;
  onStoreClear: () => void;
};

type SheetState = "peek" | "list";

export default function MobileMapExplorer({
  floor,
  stores,
  results,
  selectedStore,
  query,
  selectedCategory,
  routePoints,
  routeInstruction,
  isLoading,
  onQueryChange,
  onCategoryChange,
  onFloorChange,
  onStoreSelect,
  onStoreClear
}: MobileMapExplorerProps) {
  const { categoryLabel, language, storeText, t } = useI18n();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [sheetState, setSheetState] = useState<SheetState>("peek");
  const [imageFailed, setImageFailed] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    setImageFailed(false);
  }, [floor]);

  useEffect(() => {
    if (selectedStore?.id && window.matchMedia("(max-width: 639px)").matches) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [selectedStore?.id]);

  const selectStore = (store: Store) => {
    onStoreSelect(store);
    setIsSearchOpen(false);
    setSheetState("peek");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleSheetPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleSheetPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    const startY = dragStartY.current;
    dragStartY.current = null;
    if (startY === null) return;

    const distance = event.clientY - startY;
    if (Math.abs(distance) > 36) {
      dragged.current = true;
      setSheetState(distance < 0 ? "list" : "peek");
    }
  };

  const toggleSheet = () => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    setSheetState((state) => (state === "peek" ? "list" : "peek"));
  };

  return (
    <section className={`relative flex min-h-0 flex-1 flex-col bg-slate-100 sm:hidden ${selectedStore ? "overflow-visible" : "overflow-hidden"}`} aria-label={`${floor} ${t("map")}`}>
      <div className="relative z-20 shrink-0 px-3 pb-1 pt-3">
        <div className="flex gap-2">
          {isSearchOpen ? (
            <div className="flex-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="flex items-center gap-2">
                <label className="flex min-h-10 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3">
                  <span className="text-base font-black text-accent" aria-hidden="true">⌕</span>
                  <input
                    autoFocus
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    placeholder={t("searchPlaceholder")}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    type="search"
                    aria-label={t("searchAria")}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-lg font-black text-slate-700"
                  aria-label={t("close")}
                >
                  ×
                </button>
              </div>
              <select
                value={selectedCategory}
                onChange={(event) => onCategoryChange(event.target.value)}
                className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800"
                aria-label={t("categorySelect")}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {categoryLabel(category)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-left text-sm font-bold text-slate-500 shadow-xl"
              aria-label={t("searchAria")}
            >
              <span className="text-lg text-accent" aria-hidden="true">⌕</span>
              {t("searchPlaceholder")}
            </button>
          )}
        </div>
      </div>

      <div
        className="relative z-20 mx-3 mb-2 flex shrink-0 gap-1 self-start rounded-xl border border-slate-200 bg-white p-1 shadow-panel"
        aria-label={t("floorSelect")}
      >
        {floors.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onFloorChange(item)}
            className={`h-10 min-w-12 rounded-lg px-2 text-xs font-black ${item === floor ? "bg-primary text-white" : "text-primary"}`}
            aria-label={`${item} ${t("floorMap")}`}
            aria-pressed={item === floor}
          >
            {item}
          </button>
        ))}
      </div>

      <div data-mobile-map-viewport="true" className={`relative flex items-center justify-center overflow-hidden bg-white ${selectedStore ? "shrink-0" : "min-h-0 flex-1 [container-type:size]"}`}>
        <div data-mobile-map-canvas="true" className="relative w-full shrink-0" style={{ width: selectedStore ? "100%" : `min(100%, calc(100cqh * ${floorAspectRatioMap[floor]}))`, aspectRatio: floorAspectRatioMap[floor] }}>
          {!imageFailed ? (
            <img
              src={floorImageMap[floor]}
              alt={`${floor} ${t("floorMap")}`}
              className="absolute inset-0 h-full w-full object-contain"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-slate-50 text-sm font-bold text-slate-500">{floor} map</div>
          )}
          {routePoints && <RouteOverlay points={routePoints} />}
          {stores.map((store) => (
            <StoreMarker
              key={store.id}
              store={store}
              isSelected={store.id === selectedStore?.id}
              isDimmed={results.length > 0 && !results.some((result) => result.id === store.id)}
              onSelect={selectStore}
            />
          ))}
        </div>
      </div>

      <section
        data-mobile-map-sheet="true"
        className={`relative z-30 flex shrink-0 flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-sheet ${sheetState === "list" ? (selectedStore ? "max-h-[58dvh]" : "h-[58%]") : "h-auto"}`}
        aria-label={t("searchResults")}
      >
        <button
          type="button"
          onPointerDown={handleSheetPointerDown}
          onPointerUp={handleSheetPointerUp}
          onClick={toggleSheet}
          className="flex w-full shrink-0 touch-none flex-col items-center px-4 pb-2 pt-2"
          aria-expanded={sheetState === "list"}
        >
          <span className="h-1 w-10 rounded-full bg-slate-300" />
          <span className="mt-2 flex w-full items-center justify-between gap-2 text-left">
            <strong className="min-w-0 break-keep text-sm font-black text-primary">{selectedStore ? storeText(selectedStore, "name") : `${floor} ${t("searchResults")}`}</strong>
            <span className="shrink-0 text-xs font-bold text-accent">{isLoading ? "..." : `${results.length} ${t("placesCount")}`}</span>
          </span>
        </button>

        {sheetState === "peek" && selectedStore && (
          <div data-mobile-route-panel="true" className="border-t border-slate-100 px-4 pb-4 pt-3">
            <p className="text-xs font-black text-accent">{categoryLabel(selectedStore.category)} · {selectedStore.floor}</p>
            <p className="mt-1 text-sm font-bold text-slate-700">{storeText(selectedStore, "location")}</p>
            {routeInstruction && <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold leading-5 text-primary">{routeInstruction}</p>}
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
              <button type="button" onClick={() => { onStoreClear(); setSheetState("peek"); }} className="min-h-11 rounded-lg border border-slate-200 text-sm font-black text-slate-700" aria-label={language === "en" ? "Close route" : "경로 닫기"}>
                {t("close")}
              </button>
              <Link
                to={`/stores/${selectedStore.id}`}
                className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-black text-white"
              >
                {t("storeInfo")}
              </Link>
            </div>
          </div>
        )}

        {sheetState === "list" && (
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-slate-100 px-3 pb-4 pt-2">
            {results.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm font-bold text-slate-500">{language === "en" ? "No results found." : "검색 결과가 없습니다."}</p>
            ) : (
              <div className="grid gap-2">
                {results.map((store) => (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => selectStore(store)}
                    className={`rounded-lg border p-3 text-left ${
                      selectedStore?.id === store.id ? "border-accent bg-blue-50" : "border-slate-200"
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <strong className="min-w-0 break-keep text-sm leading-snug text-slate-900">{storeText(store, "name")}</strong>
                      <span className="shrink-0 rounded-full bg-primary px-2 py-1 text-[11px] font-black text-white">{store.floor}</span>
                    </span>
                    <span className="mt-1 block text-xs font-bold text-accent">{categoryLabel(store.category)}</span>
                    <span className="mt-1 block text-xs text-slate-600">{storeText(store, "location")}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </section>
  );
}
