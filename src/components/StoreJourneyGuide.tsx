import { useMemo, useState } from "react";
import { OrthographicCamera, Vector3 } from "three";
import { useI18n } from "../i18n";
import type { Store } from "../types/store";
import type { IndoorRoute, RoutePoint } from "../utils/indoorRoute";
import { buildStoreJourney } from "../utils/storeJourney";
import { findWalkableRoute } from "../utils/walkableMask";
import { floorAspectRatioMap, floorImageMap } from "./MapView";

type Props = { store: Store; stores: Store[]; route: IndoorRoute; onClose: () => void };
const blank = { x: 0, y: 0 };
const stageW = 640, stageH = 500;

// Project the floor as a single textured plane without requiring WebGL.
// Route and markers are projected by the same orthographic camera.
function layout(tilt: boolean, imageAspect: number) {
  const width = Math.min(560, 430 * imageAspect), height = width / imageAspect;
  const camera = new OrthographicCamera(-stageW / 2, stageW / 2, stageH / 2, -stageH / 2, 1, 2000);
  camera.position.set(0, tilt ? -540 : 0, 800);
  camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
  const project = ({ x, y }: RoutePoint) => {
    const v = new Vector3((x / 100 - .5) * width, (.5 - y / 100) * height, 0).project(camera);
    return { x: (v.x + 1) * stageW / 2, y: (1 - v.y) * stageH / 2 };
  };
  const a = project(blank), b = project({ x: 100, y: 0 }), c = project({ x: 0, y: 100 });
  const d = project({ x: 100, y: 100 });
  const imageTransform = `matrix(${(b.x - a.x) / 100} ${(b.y - a.y) / 100} ${(c.x - a.x) / 100} ${(c.y - a.y) / 100} ${a.x} ${a.y})`;
  return { project, imageTransform, lowerEdge: `${c.x},${c.y} ${d.x},${d.y} ${d.x},${d.y + 9} ${c.x},${c.y + 9}` };
}

export default function StoreJourneyGuide({ store, stores, route, onClose }: Props) {
  const { language, storeText } = useI18n();
  const en = language === "en";
  const [active, setActive] = useState(0);
  const [tilt, setTilt] = useState(true);
  const [failedFloor, setFailedFloor] = useState<string | null>(null);
  const steps = useMemo(() => buildStoreJourney(store, stores, route.points, findWalkableRoute), [store, stores, route]);
  const step = steps[Math.min(active, steps.length - 1)];
  const aspect = step ? floorAspectRatioMap[step.floor].split("/").map(Number) : [1, 1];
  const ratio = aspect[0] / aspect[1];
  const { project, imageTransform, lowerEdge } = useMemo(() => layout(tilt, ratio), [tilt, ratio]);
  const heading = store.floor === "1F"
    ? (en ? "Full route on the first floor" : "1층 전체 경로 안내")
    : (en ? "Route from the information desk" : "1층 안내데스크에서 길찾기");
  const routeStart = (en ? route.startLabelEn : route.startLabelKo).replace(/^(?:출발|Start):\s*/i, "");
  const name = storeText(store, "name");
  return (
    <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 text-primary shadow-panel sm:p-4" aria-label={heading}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><h2 className="text-lg font-black">{heading}</h2><p className="break-words text-sm">{name}</p></div>
        <button type="button" className="min-h-11 shrink-0 rounded-lg border border-slate-200 px-3 text-sm font-bold" onClick={onClose}>{en ? "Close guide" : "안내 닫기"}</button>
      </div>
      {!step ? (
        <p role="status" className="mt-2 text-sm">{en ? "Map coordinates are unavailable. Check the store's floor and location." : "지도에 표시할 좌표가 없습니다. 매장 정보에서 층과 호수를 확인하세요."}</p>
      ) : (
        <>
          {steps.length > 1 && <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={en ? "Route steps" : "길찾기 단계"}>
            {steps.map((s, i) => <button type="button" key={s.floor} aria-current={s === step ? "step" : undefined}
              className={`min-h-11 rounded-lg border px-3 text-sm font-bold ${s === step ? "border-primary bg-primary text-white" : "border-slate-200"}`}
              onClick={() => setActive(i)}>{s.floor} {i === 0 ? (en ? "Start" : "출발") : (en ? "Destination floor" : "도착 층")}</button>)}
          </div>}
          <div className="mt-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-black">{step.floor} {step.kind === "transfer" ? (en ? "To the escalator" : "중앙 에스컬레이터까지") : (en ? "To your destination" : "목적지까지")}</h3>
            <div role="group" aria-label={en ? "Map view" : "지도 보기"} className="flex gap-1">
              {[false, true].map((mode) => <button type="button" key={String(mode)} aria-pressed={tilt === mode} onClick={() => setTilt(mode)}
                className={`min-h-11 rounded-lg border px-3 text-sm font-bold ${tilt === mode ? "border-primary bg-primary text-white" : "border-slate-200"}`}>{mode ? "3D" : "2D"}</button>)}
            </div>
          </div>
          {failedFloor === step.floor ? (
            <div className="mt-2 rounded-lg bg-slate-100 p-4 text-sm" role="status">{en ? "This map image could not load. The original map remains below." : "도면을 불러오지 못했습니다. 아래의 기존 지도를 이용하세요."}</div>
          ) : (
            <svg data-journey-floor={step.floor} data-journey-mode={tilt ? "3D" : "2D"} className="mt-2 block h-auto max-h-[30rem] w-full rounded-lg bg-slate-100"
              viewBox={`0 0 ${stageW} ${stageH}`} role="img" aria-label={en ? `Route on floor ${step.floor}` : `${step.floor} 경로 지도`}>
              {tilt && <polygon points={lowerEdge} fill="#a1b3c2" />}
              <image href={floorImageMap[step.floor]} width="100" height="100" transform={imageTransform} preserveAspectRatio="none" onError={() => setFailedFloor(step.floor)} />
              {step.points.length > 1 && [true, false].map((border) => <polyline key={String(border)} data-journey-path={border ? undefined : "true"}
                points={step.points.map((p) => { const q = project(p); return `${q.x},${q.y}`; }).join(" ")}
                fill="none" stroke={border ? "#fff" : "#0059df"} strokeWidth={border ? 12 : 7} strokeLinecap="round" strokeLinejoin="round" />)}
              {([
                [step.origin, en ? "Start" : "출발", "#0759c4"],
                [step.destination, step.kind === "transfer" ? (en ? "Escalator" : "에스컬레이터") : (en ? "Destination" : "목적지"), "#9d3510"]
              ] as const).map(([p, label, color]) => {
                if (!p) return null;
                const q = project(p);
                const overlaps = step.origin && step.destination && Math.hypot(step.origin.x-step.destination.x, step.origin.y-step.destination.y) < 12;
                const below = overlaps && color === "#9d3510";
                return <g key={label} transform={`translate(${q.x} ${q.y})`}>
                  <circle r="8" fill={color} stroke="#fff" strokeWidth="3" />
                  <text y={below ? 29 : -15} textAnchor="middle" fontWeight="800" fontSize="24" fill={color} stroke="#fff" strokeWidth="5" paintOrder="stroke">{label}</text>
                </g>;
              })}
            </svg>
          )}
          <p className="mt-2 text-sm" role="status">{step.points.length < 2
            ? (en ? "A walkable route could not be confirmed. Use the marked locations and on-site signs." : "확인된 통로가 없어 경로선을 표시하지 않습니다. 표시된 위치와 현장 안내를 확인하세요.")
            : step.kind === "transfer"
              ? (en ? "Follow the route to the escalator, then follow the on-site signs for your floor." : "안내데스크에서 선을 따라 이동한 뒤, 현장 표지에서 갈 층을 확인하세요.")
              : (en ? `Start at ${routeStart}. Follow the floor route and look for the destination marker.` : `${routeStart}에서 출발해 통로 경로를 따라간 뒤 목적지 핀을 확인하세요.`)}</p>
          {step.kind === "transfer" && <button type="button" className="mt-2 min-h-11 rounded-lg bg-primary px-4 text-sm font-black text-white" onClick={() => setActive(1)}>
            {en ? `Show the route on ${store.floor}` : `${store.floor[0]}층 도착 후 경로 보기`}</button>}
        </>
      )}
    </section>
  );
}
