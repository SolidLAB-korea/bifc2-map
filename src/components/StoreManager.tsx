import { useEffect, useMemo, useState, type FormEvent } from "react";
import { categories, floors } from "../data/stores";
import { useI18n } from "../i18n";
import BuildInfo from "./BuildInfo";
import { floorAspectRatioMap, floorImageMap } from "./MapView";
import { supabaseClient } from "../utils/supabaseClient";
import type { Floor, Store } from "../types/store";
import { getRouteNodeOptions } from "../utils/indoorRoute";
import { getAdminSessionState, signInAdmin, signOutAdmin, subscribeAdminSession } from "../utils/adminAuth";
import { isSupabaseConfigured } from "../utils/storeRepository";

type StoreManagerProps = {
  stores: Store[];
  onCreate: (store: Store) => void;
  onUpdate: (store: Store) => void;
  onDelete: (storeId: string) => void;
  onReset: () => void;
  onSelectStore: (store: Store) => void;
  readOnly?: boolean;
};

type StoreForm = Omit<Store, "keywords" | "links" | "translations"> & {
  keywordsText: string;
  nameEn: string;
  locationEn: string;
  hoursEn: string;
  descriptionEn: string;
  keywordsEnText: string;
  naverPlace: string;
  naverReservation: string;
  website: string;
  instagram: string;
  blogSearch: string;
  menu: string;
};

const emptyForm: StoreForm = {
  id: "",
  name: "",
  category: "카페",
  floor: "1F",
  location: "",
  hours: "",
  phone: "",
  description: "",
  keywordsText: "",
  nameEn: "",
  locationEn: "",
  hoursEn: "",
  descriptionEn: "",
  keywordsEnText: "",
  x: 50,
  y: 50,
  image: "",
  routeAnchorId: "",
  naverPlace: "",
  naverReservation: "",
  website: "",
  instagram: "",
  blogSearch: "",
  menu: ""
};

export default function StoreManager({
  stores,
  onCreate,
  onUpdate,
  onDelete,
  onReset,
  onSelectStore,
  readOnly = false
}: StoreManagerProps) {
  const { t } = useI18n();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [editingId, setEditingId] = useState("");
  const [isResetConfirming, setIsResetConfirming] = useState(false);
  const [form, setForm] = useState<StoreForm>(emptyForm);

  const editableCategories = useMemo(() => categories.filter((category) => category !== "전체"), []);
  const isEditing = editingId.length > 0;
  const routeNodeOptions = useMemo(() => getRouteNodeOptions(form.floor as Floor), [form.floor]);

  useEffect(() => {
    if (!editingId) {
      setForm(emptyForm);
      return;
    }

    const store = stores.find((item) => item.id === editingId);
    if (!store) {
      setEditingId("");
      setForm(emptyForm);
      return;
    }

    setForm({
      ...store,
      keywordsText: store.keywords.join(", "),
      nameEn: store.translations?.en?.name ?? "",
      locationEn: store.translations?.en?.location ?? "",
      hoursEn: store.translations?.en?.hours ?? "",
      descriptionEn: store.translations?.en?.description ?? "",
      keywordsEnText: store.translations?.en?.keywords?.join(", ") ?? "",
      image: store.image ?? "",
      routeAnchorId: store.routeAnchorId ?? "",
      naverPlace: store.links?.naverPlace ?? "",
      naverReservation: store.links?.naverReservation ?? "",
      website: store.links?.website ?? "",
      instagram: store.links?.instagram ?? "",
      blogSearch: store.links?.blogSearch ?? "",
      menu: store.links?.menu ?? ""
    });
  }, [editingId, stores]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModalOpen(false);
      }
    };

    if (isModalOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  useEffect(() => {
    let isMounted = true;
    const syncSession = () => {
      getAdminSessionState().then((nextIsSignedIn) => {
        if (isMounted) setIsSignedIn(nextIsSignedIn);
      });
    };
    const unsubscribe = subscribeAdminSession(syncSession);
    syncSession();
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;

    const scrollY = window.scrollY;
    const previousOverflow = document.body.style.overflow;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousWidth = document.body.style.width;
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.width = previousWidth;
      window.scrollTo(0, scrollY);
    };
  }, [isModalOpen]);

  const updateField = (field: keyof StoreForm, value: string | number) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) return;
    const {
      keywordsText,
      nameEn,
      locationEn,
      hoursEn,
      descriptionEn,
      keywordsEnText,
      naverPlace,
      naverReservation,
      website,
      instagram,
      blogSearch,
      menu,
      ...storeForm
    } = form;
    const links = compactLinks({
      naverPlace,
      naverReservation,
      website,
      instagram,
      blogSearch,
      menu
    });
    const translations = compactTranslations({
      name: nameEn,
      location: locationEn,
      hours: hoursEn,
      description: descriptionEn,
      keywords: keywordsEnText
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean)
    });
    const store: Store = {
      ...storeForm,
      id: isEditing ? storeForm.id : createStoreId(storeForm.name),
      floor: storeForm.floor as Floor,
      x: clampPercent(form.x),
      y: clampPercent(form.y),
      keywords: keywordsText
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean),
      image: storeForm.image?.trim() || undefined,
      routeAnchorId: storeForm.routeAnchorId?.trim() || undefined,
      links,
      translations
    };

    if (isEditing) {
      onUpdate(store);
    } else {
      onCreate(store);
      setEditingId(store.id);
    }

    onSelectStore(store);
  };

  const handleNew = () => {
    setEditingId("");
    setIsResetConfirming(false);
    setForm(emptyForm);
  };

  const selectedStore = stores.find((store) => store.id === editingId);

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await signInAdmin(email, password);
      setIsSignedIn(true);
      setPassword("");
      setLoginError("");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "관리자 로그인에 실패했습니다.");
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setIsSignedIn(false);
    setIsModalOpen(false);
    setIsResetConfirming(false);
    handleNew();
  };

  return (
    <section aria-label="매장 데이터 관리">
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className="flex min-h-12 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-black text-primary shadow-panel transition hover:border-accent hover:text-accent"
        aria-haspopup="dialog"
        aria-expanded={isModalOpen}
      >
        {t("adminMenu")}
      </button>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 px-3 py-4 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="관리자 메뉴"
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={() => setIsModalOpen(false)}
            aria-label="관리자 메뉴 닫기"
          />

          <div className="relative grid max-h-[88dvh] w-full max-w-3xl grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-500">{isSignedIn ? "관리자 모드" : "관리자 전용"}</p>
                <h2 className="text-lg font-black text-primary sm:text-xl">
                  {isSignedIn ? "매장 추가/수정/삭제" : "매장 데이터 관리"}
                </h2>
                <BuildInfo />
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl font-black text-slate-600"
                aria-label="관리자 메뉴 닫기"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto overscroll-contain p-4 touch-pan-y sm:p-5">
              {!isSignedIn ? (
                <form className="grid gap-3" onSubmit={handleSignIn}>
                  <label className="grid gap-1 text-sm font-bold text-slate-700">
                    관리자 이메일
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900 outline-none focus:border-accent"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-bold text-slate-700">
                    관리자 비밀번호
                    <input
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900 outline-none focus:border-accent"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  {loginError && <p className="text-sm font-bold text-rose-600">{loginError}</p>}
                  <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-sm font-black text-white">
                    관리자 로그인
                  </button>
                </form>
              ) : (
                <>
                  {readOnly && (
                    <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold leading-5 text-amber-800">
                      데이터 연결이 복구될 때까지 매장 정보를 읽기 전용으로 표시합니다.
                    </p>
                  )}
                  <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-blue-50 px-3 py-2">
                    <span className="text-sm font-bold text-primary">관리자 로그인 상태입니다.</span>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-lg bg-white px-3 py-2 text-sm font-black text-primary"
                    >
                      로그아웃
                    </button>
                  </div>

                  {isModalOpen && <PendingMapStores readOnly={readOnly} />}

                  <label className="block text-sm font-bold text-slate-700" htmlFor="manager-store-select">
                    수정할 매장 선택
                  </label>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
                    <select
                      id="manager-store-select"
                      value={editingId}
                      onChange={(event) => setEditingId(event.target.value)}
                      className="min-h-12 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800"
                    >
                      <option value="">새 매장 추가</option>
                      {stores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.floor} · {store.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleNew}
                      className="min-h-12 rounded-lg border border-slate-200 bg-white px-4 text-sm font-black text-primary"
                    >
                      새로 입력
                    </button>
                  </div>

                  <form className="mt-4 grid gap-3" onSubmit={handleSubmit}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField label="매장명" value={form.name} onChange={(value) => updateField("name", value)} required />
                      <label className="grid gap-1 text-sm font-bold text-slate-700">
                        카테고리
                        <select
                          value={form.category}
                          onChange={(event) => updateField("category", event.target.value)}
                          className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900"
                        >
                          {editableCategories.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="grid gap-1 text-sm font-bold text-slate-700">
                        층
                        <select
                          value={form.floor}
                          onChange={(event) => updateField("floor", event.target.value)}
                          className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900"
                        >
                          {floors.map((floor) => (
                            <option key={floor} value={floor}>
                              {floor}
                            </option>
                          ))}
                        </select>
                      </label>
                      <NumberField label="X 좌표 (%)" value={form.x} onChange={(value) => updateField("x", value)} />
                      <NumberField label="Y 좌표 (%)" value={form.y} onChange={(value) => updateField("y", value)} />
                    </div>

                    <label className="grid gap-1 text-sm font-bold text-slate-700">
                      경로 연결 지점
                      <select
                        value={form.routeAnchorId ?? ""}
                        onChange={(event) => updateField("routeAnchorId", event.target.value)}
                        className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900"
                      >
                        <option value="">자동 선택</option>
                        {routeNodeOptions.map((routeNode) => (
                          <option key={routeNode.id} value={routeNode.id}>
                            {routeNode.labelKo}
                          </option>
                        ))}
                      </select>
                    </label>

                    <TextField label="위치 설명" value={form.location} onChange={(value) => updateField("location", value)} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextField label="영업시간" value={form.hours} onChange={(value) => updateField("hours", value)} />
                      <TextField label="전화번호" value={form.phone} onChange={(value) => updateField("phone", value)} />
                    </div>
                    <TextField
                      label="키워드"
                      value={form.keywordsText}
                      onChange={(value) => updateField("keywordsText", value)}
                      placeholder="쉼표로 구분"
                    />
                    <TextField label="대표 이미지 URL" value={form.image ?? ""} onChange={(value) => updateField("image", value)} />
                    <fieldset className="grid gap-3 rounded-lg border border-slate-200 p-3">
                      <legend className="px-1 text-sm font-black text-primary">영문 정보</legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <TextField label="영문 매장명" value={form.nameEn} onChange={(value) => updateField("nameEn", value)} />
                        <TextField label="영문 위치 설명" value={form.locationEn} onChange={(value) => updateField("locationEn", value)} />
                        <TextField label="영문 영업시간" value={form.hoursEn} onChange={(value) => updateField("hoursEn", value)} />
                        <TextField
                          label="영문 키워드"
                          value={form.keywordsEnText}
                          onChange={(value) => updateField("keywordsEnText", value)}
                          placeholder="쉼표로 구분"
                        />
                      </div>
                      <label className="grid gap-1 text-sm font-bold text-slate-700">
                        영문 소개글
                        <textarea
                          value={form.descriptionEn}
                          onChange={(event) => updateField("descriptionEn", event.target.value)}
                          className="min-h-24 rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-accent"
                        />
                      </label>
                    </fieldset>
                    <fieldset className="grid gap-3 rounded-lg border border-slate-200 p-3">
                      <legend className="px-1 text-sm font-black text-primary">외부 링크</legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <TextField
                          label="네이버 플레이스 URL"
                          value={form.naverPlace}
                          onChange={(value) => updateField("naverPlace", value)}
                        />
                        <TextField
                          label="네이버 예약 URL"
                          value={form.naverReservation}
                          onChange={(value) => updateField("naverReservation", value)}
                        />
                        <TextField label="공식 홈페이지 URL" value={form.website} onChange={(value) => updateField("website", value)} />
                        <TextField label="인스타그램 URL" value={form.instagram} onChange={(value) => updateField("instagram", value)} />
                        <TextField
                          label="블로그/리뷰 검색 URL"
                          value={form.blogSearch}
                          onChange={(value) => updateField("blogSearch", value)}
                        />
                        <TextField label="메뉴/가격표 URL" value={form.menu} onChange={(value) => updateField("menu", value)} />
                      </div>
                    </fieldset>
                    <label className="grid gap-1 text-sm font-bold text-slate-700">
                      소개글
                      <textarea
                        value={form.description}
                        onChange={(event) => updateField("description", event.target.value)}
                        className="min-h-24 rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-accent"
                      />
                    </label>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <button
                        type="submit"
                        disabled={readOnly}
                        className="min-h-12 rounded-lg bg-accent px-4 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {isEditing ? "수정 저장" : "매장 추가"}
                      </button>
                      <button
                        type="button"
                        onClick={() => selectedStore && onSelectStore(selectedStore)}
                        disabled={!selectedStore}
                        className="min-h-12 rounded-lg border border-slate-200 bg-white px-4 text-sm font-black text-primary disabled:opacity-40"
                      >
                        지도에서 보기
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingId) return;
                          onDelete(editingId);
                          handleNew();
                        }}
                        disabled={!editingId || readOnly}
                        className="min-h-12 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-black text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        삭제
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (readOnly) return;
                        setIsResetConfirming(true);
                      }}
                      disabled={readOnly}
                      className="min-h-11 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {isSupabaseConfigured ? "DB 매장 전체 삭제" : "기본 데이터로 되돌리기"}
                    </button>
                    {isResetConfirming && (
                      <div className="grid gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3">
                        <p className="text-sm font-bold leading-5 text-rose-800">
                          {isSupabaseConfigured
                            ? "DB의 모든 매장 정보가 삭제됩니다. 이 작업은 되돌릴 수 없습니다."
                            : "저장된 매장 정보를 기본 데이터로 되돌립니다."}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setIsResetConfirming(false)}
                            className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-slate-700"
                          >
                            취소
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (readOnly) return;
                              onReset();
                              setIsResetConfirming(false);
                              handleNew();
                            }}
                            disabled={readOnly}
                            className="min-h-10 rounded-lg bg-rose-600 px-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            계속 진행
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  required = false,
  placeholder
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-1 text-sm font-bold text-slate-700">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        placeholder={placeholder}
        className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900 outline-none focus:border-accent"
      />
    </label>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="grid gap-1 text-sm font-bold text-slate-700">
      {label}
      <input
        type="number"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 rounded-lg border border-slate-200 px-3 text-slate-900 outline-none focus:border-accent"
      />
    </label>
  );
}

function createStoreId(name: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${slug || "store"}-${Date.now()}`;
}

function compactLinks(links: Store["links"]) {
  if (!links) return {};

  return Object.fromEntries(
    Object.entries(links)
      .map(([key, value]) => [key, typeof value === "string" ? value.trim() : ""])
      .filter(([, value]) => value)
  ) as Store["links"];
}

function compactTranslations(translation: NonNullable<Store["translations"]>["en"]) {
  if (!translation) return {};

  const en = {
    name: translation.name?.trim(),
    location: translation.location?.trim(),
    hours: translation.hours?.trim(),
    description: translation.description?.trim(),
    keywords: translation.keywords?.filter(Boolean)
  };

  const hasText = Boolean(en.name || en.location || en.hours || en.description || en.keywords?.length);
  return hasText ? { en } : {};
}

function clampPercent(value: number) {
  if (Number.isNaN(value)) return 50;
  return Math.min(100, Math.max(0, value));
}

type PendingMapStore = Pick<Store, "id" | "name" | "location"> & { floor: Floor };

function PendingMapStores({ readOnly }: { readOnly: boolean }) {
  const [entries, setEntries] = useState<PendingMapStore[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [loadedMap, setLoadedMap] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = entries.find((entry) => entry.id === selectedId);

  useEffect(() => {
    const client = supabaseClient;
    if (!client) return;
    let active = true;
    void (async () => {
      const { data, error } = await client.from("pending_map_stores")
        .select("id,name,floor,location").order("floor").order("location");
      if (!active) return;
      if (error) setError("좌표 대기 목록을 불러오지 못했습니다. 관리자 메뉴를 다시 열어 주세요.");
      else setEntries((data ?? []) as PendingMapStore[]);
    })();
    return () => { active = false; };
  }, []);

  const publish = async () => {
    const client = supabaseClient;
    if (!client || !selected || !point || saving || readOnly) return;
    setSaving(true);
    setError("");
    try {
      const { data, error } = await client.rpc("publish_pending_map_store", {
        p_id: selected.id, p_x: point.x, p_y: point.y
      });
      if (error || data !== selected.id) {
        setError("저장을 확인하지 못했습니다. 다시 누르기 전에 관리자 메뉴를 닫았다 열고 목록을 확인해 주세요.");
        return;
      }
      setEntries((previous) => previous.filter((entry) => entry.id !== selected.id));
      setSelectedId("");
      setPoint(null);
      setNotice(selected.name + " 위치를 저장해 공개 지도에 추가했습니다.");
      window.dispatchEvent(new Event("stores-updated"));
    } catch {
      setError("연결을 확인하고 관리자 메뉴를 다시 열어 저장 여부를 확인해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  if (!error && !notice && entries.length === 0) return null;
  return (
    <section className="mb-5 grid gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3" aria-label="좌표 지정 대기">
      <h3 className="text-sm font-black text-primary">좌표 지정 대기 ({entries.length})</h3>
      {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
      {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
      {entries.length > 0 && (
        <label className="grid gap-1 text-sm font-bold">
          위치를 지정할 매장
          <select className="min-h-11 rounded border border-slate-300 bg-white px-2" value={selectedId} disabled={saving}
            onChange={(event) => { setSelectedId(event.target.value); setPoint(null); setLoadedMap(""); setError(""); setNotice(""); }}>
            <option value="">매장 선택</option>
            {entries.map((entry) => <option key={entry.id} value={entry.id}>{entry.location} · {entry.name}</option>)}
          </select>
        </label>
      )}
      {selected && (
        <>
          <p className="text-sm text-slate-700">층과 호수는 저장돼 있습니다. 지도에서 복도 쪽 매장 입구를 눌러 주세요.</p>
          <div key={selected.id} className="relative w-full cursor-crosshair overflow-hidden rounded bg-white ring-1 ring-slate-300"
            style={{ aspectRatio: floorAspectRatioMap[selected.floor] }}
            onClick={(event) => {
              if (loadedMap !== selected.id || saving || readOnly) return;
              const rect = event.currentTarget.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              setPoint({
                x: Math.round(Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * 1000) / 10,
                y: Math.round(Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) * 1000) / 10
              });
            }}>
            <img draggable={false} src={floorImageMap[selected.floor]} alt={selected.floor + " 도면"}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
              onLoad={() => setLoadedMap(selected.id)}
              onError={() => setError("층별 도면을 불러오지 못했습니다. 좌표는 저장되지 않았습니다.")} />
            {point && <span aria-hidden="true" className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-600 shadow"
              style={{ left: point.x + "%", top: point.y + "%" }} />}
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span>{point ? "X " + point.x + "% · Y " + point.y + "%" : "아직 선택하지 않음"}</span>
            <button type="button" onClick={() => void publish()} disabled={!point || saving || !!error || readOnly}
              className="min-h-10 rounded bg-primary px-3 font-bold text-white disabled:opacity-40">
              {saving ? "저장 중…" : "좌표 저장하고 지도에 추가"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
