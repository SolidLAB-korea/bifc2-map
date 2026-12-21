import { Component, lazy, Suspense, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CategoryFilter from "../components/CategoryFilter";
import CorridorManager from "../components/CorridorManager";
import FavoriteButton from "../components/FavoriteButton";
import FloorSelector from "../components/FloorSelector";
import MapView from "../components/MapView";
import MobileMapExplorer from "../components/MobileMapExplorer";
import SearchBar from "../components/SearchBar";
import SiteGuide from "../components/SiteGuide";
import StoreBottomSheet, { StoreFacts } from "../components/StoreBottomSheet";
import StoreList from "../components/StoreList";
import StoreManager from "../components/StoreManager";
import { categories, floors, stores as defaultStores } from "../data/stores";
import { useI18n } from "../i18n";
import type { Floor, Store } from "../types/store";
import type { RoutePoint } from "../utils/indoorRoute";
import { createIndoorRoute, createIndoorRouteToPoint } from "../utils/indoorRoute";
import { subscribeRouteSettingsRealtime, syncRouteSettingsFromDatabase } from "../utils/routeSettingsSync";
import { getAdminSessionState, subscribeAdminSession } from "../utils/adminAuth";
import { createStore, deleteStore, getStoreDataSource, loadStores, resetStores, updateStore } from "../utils/storeRepository";
import { subscribeStoresRealtime } from "../utils/storeSync";

const StoreJourneyGuide = lazy(() => import("../components/StoreJourneyGuide"));

class JourneyBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function HomePage() {
  const { categoryLabel, language, storeText, t } = useI18n();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("전체");
  const [selectedFloor, setSelectedFloor] = useState<Floor>("1F");
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [showJourney, setShowJourney] = useState(false);
  useEffect(() => {
    setShowJourney(searchParams.get("guide") === "1");
  }, [searchParams]);
  const [showCorridors, setShowCorridors] = useState(false);
  const [pickedCorridorPoint, setPickedCorridorPoint] = useState<RoutePoint | null>(null);
  const [pickedRoutePoint, setPickedRoutePoint] = useState<RoutePoint | null>(null);
  const [routeGraphVersion, setRouteGraphVersion] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [storeItems, setStoreItems] = useState<Store[]>([]);
  const [isStoresLoading, setIsStoresLoading] = useState(true);
  const [storeError, setStoreError] = useState("");
  const [storeNotice, setStoreNotice] = useState("");

  useEffect(() => {
    const syncStores = () => {
      setIsStoresLoading(true);
      loadStores(defaultStores)
        .then((nextStores) => {
          setStoreItems(nextStores);
          setStoreNotice(getStoreDataSource() === "local-fallback" ? t("offlineData") : "");
        })
        .catch((error: Error) => {
          setStoreItems([]);
          setStoreError(error.message);
        })
        .finally(() => {
          setIsStoresLoading(false);
        });
    };

    syncStores();
    const unsubscribeStores = subscribeStoresRealtime(syncStores, (error) => setStoreError(error.message));
    window.addEventListener("stores-updated", syncStores);
    return () => {
      unsubscribeStores();
      window.removeEventListener("stores-updated", syncStores);
    };
  }, [t]);

  useEffect(() => {
    if (!selectedStore) return;

    const refreshedStore = storeItems.find((store) => store.id === selectedStore.id);
    if (!refreshedStore) {
      setSelectedStore(null);
      setIsSheetOpen(false);
      return;
    }

    if (refreshedStore !== selectedStore) {
      setSelectedStore(refreshedStore);
    }
  }, [selectedStore, storeItems]);

  useEffect(() => {
    let isMounted = true;
    const syncAdminState = () => {
      getAdminSessionState().then((nextIsAdmin) => {
        if (isMounted) setIsAdmin(nextIsAdmin);
      });
    };
    const syncRouteGraph = () => setRouteGraphVersion((version) => version + 1);
    syncRouteSettingsFromDatabase().catch((error: Error) => setStoreError(error.message));
    const unsubscribeRouteSettings = subscribeRouteSettingsRealtime((error) => setStoreError(error.message));
    const unsubscribeAdminSession = subscribeAdminSession(syncAdminState);
    syncAdminState();
    window.addEventListener("route-graph-updated", syncRouteGraph);
    window.addEventListener("route-mask-updated", syncRouteGraph);
    return () => {
      isMounted = false;
      unsubscribeRouteSettings();
      unsubscribeAdminSession();
      window.removeEventListener("route-graph-updated", syncRouteGraph);
      window.removeEventListener("route-mask-updated", syncRouteGraph);
    };
  }, []);

  useEffect(() => {
    const floorParam = searchParams.get("floor");
    const storeParam = searchParams.get("store");
    const store = storeItems.find((item) => item.id === storeParam);

    if (store) {
      setSelectedFloor(store.floor as Floor);
      setSelectedStore(store);
      setIsSheetOpen(searchParams.get("guide") !== "1");
      return;
    }

    if (floors.includes(floorParam as Floor)) {
      setSelectedFloor(floorParam as Floor);
    }
  }, [searchParams, storeItems]);

  const filteredStores = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const visibleStores = storeItems.filter((store) => floors.includes(store.floor as Floor));

    return visibleStores.filter((store) => {
      const categoryMatched = selectedCategory === "전체" || store.category === selectedCategory;
      const floorMatched = normalizedQuery.length > 0 || store.floor === selectedFloor;
      const searchTarget = [
        store.name,
        store.translations?.en?.name,
        store.category,
        categoryLabel(store.category),
        store.floor,
        store.location,
        store.translations?.en?.location,
        ...store.keywords,
        ...(store.translations?.en?.keywords ?? [])
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const queryMatched = normalizedQuery.length === 0 || searchTarget.includes(normalizedQuery);

      return categoryMatched && floorMatched && queryMatched;
    });
  }, [query, selectedCategory, selectedFloor, storeItems]);

  const visibleStoreItems = storeItems.filter((store) => floors.includes(store.floor as Floor));
  const floorStores = visibleStoreItems.filter((store) => store.floor === selectedFloor);
  const selectedRoute = selectedStore
    ? createIndoorRoute(selectedStore, visibleStoreItems)
    : pickedRoutePoint
      ? createIndoorRouteToPoint(selectedFloor, pickedRoutePoint, visibleStoreItems)
      : null;
  const routePoints = selectedRoute?.floor === selectedFloor ? selectedRoute.points : undefined;
  const routeStartLabel =
    selectedRoute?.floor === selectedFloor ? (language === "en" ? selectedRoute.startLabelEn : selectedRoute.startLabelKo) : undefined;

  const handleStoreSelect = (store: Store) => {
    setShowJourney(false);
    setSelectedFloor(store.floor as Floor);
    setSelectedStore(store);
    setPickedRoutePoint(null);
    setIsSheetOpen(true);
  };

  const handleMobileStoreSelect = (store: Store) => {
    setShowJourney(false);
    setSelectedFloor(store.floor as Floor);
    setSelectedStore(store);
    setPickedRoutePoint(null);
    setIsSheetOpen(false);
  };

  const handleFloorSelect = (floor: Floor) => {
    setShowJourney(false);
    setSelectedFloor(floor);
    setSelectedStore(null);
    setPickedRoutePoint(null);
    setIsSheetOpen(false);
  };

  const handleRoutePointPick = (point: RoutePoint) => {
    setShowJourney(false);
    setSelectedStore(null);
    setIsSheetOpen(false);
    setPickedRoutePoint(point);
  };

  const handleCreateStore = async (store: Store) => {
    try {
      const nextStores = await createStore(store, storeItems);
      setStoreItems(nextStores);
      setStoreError("");
    } catch (error) {
      setStoreError(error instanceof Error ? error.message : "매장 추가에 실패했습니다.");
    }
  };

  const handleUpdateStore = async (store: Store) => {
    try {
      const nextStores = await updateStore(store, storeItems);
      setStoreItems(nextStores);
      if (selectedStore?.id === store.id) {
        setSelectedStore(store);
      }
      setStoreError("");
    } catch (error) {
      setStoreError(error instanceof Error ? error.message : "매장 수정에 실패했습니다.");
    }
  };

  const handleDeleteStore = async (storeId: string) => {
    try {
      const nextStores = await deleteStore(storeId, storeItems);
      setStoreItems(nextStores);
      if (selectedStore?.id === storeId) {
        setSelectedStore(null);
        setIsSheetOpen(false);
      }
      setStoreError("");
    } catch (error) {
      setStoreError(error instanceof Error ? error.message : "매장 삭제에 실패했습니다.");
    }
  };

  const handleResetStores = async () => {
    try {
      const nextStores = await resetStores(defaultStores);
      setStoreItems(nextStores);
      setSelectedStore(null);
      setIsSheetOpen(false);
      setStoreError("");
    } catch (error) {
      setStoreError(error instanceof Error ? error.message : "기본 데이터 복원에 실패했습니다.");
    }
  };

  return (
    <>
      {selectedStore && selectedRoute && !(isAdmin && showCorridors) && (
        <div className="app-container min-w-0 py-2">
          {showJourney ? (
            <JourneyBoundary key={selectedStore.id} fallback={<p role="status">{language === "en" ? "The 3D guide could not load. Use the original map below." : "입체 경로를 불러오지 못했습니다. 아래의 기존 지도를 이용하세요."}</p>}>
              <Suspense fallback={<p role="status">{language === "en" ? "Loading route view…" : "입체 경로를 불러오는 중입니다…"}</p>}>
                <StoreJourneyGuide store={selectedStore} stores={visibleStoreItems} route={selectedRoute} onClose={() => setShowJourney(false)} />
              </Suspense>
            </JourneyBoundary>
          ) : (
            <button type="button" className="min-h-11 rounded-lg border border-slate-200 bg-white px-4 text-sm font-black text-primary" onClick={() => { setIsSheetOpen(false); setShowJourney(true); }}>
              {language === "en" ? "Show the full 3D route" : "전체 경로 3D로 보기"}
            </button>
          )}
        </div>
      )}
      <div className="sm:hidden">
        <MobileMapExplorer
          floor={selectedFloor}
          stores={floorStores}
          results={filteredStores}
          selectedStore={selectedStore}
          query={query}
          selectedCategory={selectedCategory}
          routePoints={routePoints}
          routeInstruction={selectedRoute ? (language === "en" ? selectedRoute.instructionEn : selectedRoute.instructionKo) : undefined}
          isLoading={isStoresLoading}
          onQueryChange={setQuery}
          onCategoryChange={setSelectedCategory}
          onFloorChange={handleFloorSelect}
          onStoreSelect={handleMobileStoreSelect}
          onStoreClear={() => {
            setShowJourney(false);
            setSelectedStore(null);
            setPickedRoutePoint(null);
            setIsSheetOpen(false);
          }}
        />
      </div>

      <main className="app-container hidden min-w-0 gap-2 py-2 sm:grid sm:gap-4 sm:py-4">
      <section
        className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-2.5 shadow-panel sm:p-4"
        aria-label={t("searchAria")}
      >
        <SearchBar value={query} onChange={setQuery} />
        <div className="mt-2 sm:mt-4">
          <CategoryFilter categories={categories} selectedCategory={selectedCategory} onSelect={setSelectedCategory} />
        </div>
        <div className="mt-2 sm:mt-4">
          <FloorSelector floors={floors} selectedFloor={selectedFloor} onSelect={handleFloorSelect} />
        </div>
      </section>

      <div className="grid min-w-0 gap-2 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section className="grid min-w-0 gap-2 sm:gap-4">
          {isAdmin && (
            <>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-panel">
                <div>
                  <p className="text-sm font-black text-primary">통로 설정</p>
                  <p className="text-xs font-bold text-slate-500">관리자 전용 통로망 편집 모드입니다.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCorridors((previous) => !previous)}
                  className={`min-h-10 rounded-lg px-4 text-sm font-black ${
                    showCorridors ? "bg-primary text-white" : "border border-slate-200 bg-white text-primary"
                  }`}
                  aria-pressed={showCorridors}
                >
                  {showCorridors ? "끄기" : "보기"}
                </button>
              </div>

              {showCorridors && (
                <CorridorManager
                  floor={selectedFloor}
                  pickedPoint={pickedCorridorPoint}
                  onSaved={() => setRouteGraphVersion((version) => version + 1)}
                />
              )}
            </>
          )}

          <MapView
            key={`${selectedFloor}-${routeGraphVersion}`}
            floor={selectedFloor}
            stores={floorStores}
            selectedStoreId={selectedStore?.id}
            highlightedStoreIds={filteredStores.map((store) => store.id)}
            routePoints={routePoints}
            routeStartLabel={routeStartLabel}
            showCorridors={isAdmin && showCorridors}
            onCorridorPointPick={setPickedCorridorPoint}
            onRoutePointPick={handleRoutePointPick}
            onStoreSelect={handleStoreSelect}
          />

          {selectedStore && (
            <aside className="hidden rounded-lg border border-slate-200 bg-white p-5 shadow-panel lg:block" aria-label={t("selectedStore")}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-black text-accent">{categoryLabel(selectedStore.category)}</p>
                  <h2 className="break-keep text-2xl font-black text-primary">{storeText(selectedStore, "name")}</h2>
                </div>
                <FavoriteButton storeId={selectedStore.id} compact />
              </div>
              <StoreFacts store={selectedStore} />
              {selectedRoute && (
                <p className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm font-bold leading-6 text-primary">
                  {language === "en" ? selectedRoute.instructionEn : selectedRoute.instructionKo}
                </p>
              )}
              <p className="mt-4 rounded-lg bg-appbg p-4 text-sm leading-6 text-slate-700">{storeText(selectedStore, "description")}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFloor(selectedStore.floor as Floor)}
                  className="min-h-12 rounded-lg bg-primary px-4 text-sm font-black text-white"
                  aria-label={t("viewOnMap")}
                >
                  {t("viewOnMap")}
                </button>
                <Link
                  to={`/stores/${selectedStore.id}`}
                  className="flex min-h-12 items-center justify-center rounded-lg bg-accent px-4 text-sm font-black text-white"
                  aria-label={`${storeText(selectedStore, "name")} ${t("storeInfo")}`}
                >
                  {t("storeInfo")}
                </Link>
              </div>
            </aside>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-panel sm:p-4 lg:sticky lg:top-24" aria-label={t("searchResults")}>
          <div className="mb-2 flex items-center justify-between gap-3 sm:mb-3">
            <h2 className="text-base font-black text-primary sm:text-lg">{t("searchResults")}</h2>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-accent sm:px-3 sm:text-sm">
              {isStoresLoading ? "..." : `${filteredStores.length} ${t("placesCount")}`}
            </span>
          </div>
          {isStoresLoading ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm font-bold text-slate-500">
              {t("loadingStore")}
            </p>
          ) : (
            <StoreList stores={filteredStores} selectedStoreId={selectedStore?.id} onStoreSelect={handleStoreSelect} />
          )}
        </section>
      </div>

      <SiteGuide />

      <section className="grid gap-3 border-t border-slate-200 pt-3 sm:pt-4">
        {storeError && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
            {storeError}
          </p>
        )}
        {storeNotice && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
            {storeNotice}
          </p>
        )}
        <StoreManager
          stores={visibleStoreItems}
          onCreate={handleCreateStore}
          onUpdate={handleUpdateStore}
          onDelete={handleDeleteStore}
          onReset={handleResetStores}
          onSelectStore={handleStoreSelect}
          readOnly={getStoreDataSource() === "local-fallback"}
        />
      </section>

      <StoreBottomSheet
        store={isSheetOpen ? selectedStore : null}
        onClose={() => setIsSheetOpen(false)}
      />
      </main>
    </>
  );
}
