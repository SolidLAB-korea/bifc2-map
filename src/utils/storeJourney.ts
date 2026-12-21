import type { Floor, Store } from "../types/store";
import type { RoutePoint } from "./indoorRoute";

export type JourneyStep = {
  floor: Floor;
  kind: "transfer" | "destination";
  points: RoutePoint[];
  origin: RoutePoint | null;
  destination: RoutePoint | null;
};

type Facility = Pick<Store, "name" | "floor" | "x" | "y"> & Partial<Pick<Store, "category">>;
type MaskRoute = (floor: Floor, start: RoutePoint, destination: RoutePoint) => RoutePoint[] | null;

export function validMapPoint(p: RoutePoint): boolean {
  return [p.x, p.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 100);
}
const point = ({ x, y }: RoutePoint) => ({ x, y });
const samePoint = (a: RoutePoint, b: RoutePoint) => a.x === b.x && a.y === b.y;
function line(points: readonly RoutePoint[] | null): RoutePoint[] {
  if (!points || points.length < 2 || !points.every(validMapPoint)) return [];
  return points.some((p) => !samePoint(p, points[0])) ? points.map(point) : [];
}

export function buildStoreJourney(
  target: Pick<Store, "floor" | "x" | "y">,
  stores: readonly Facility[],
  destinationRoute: readonly RoutePoint[],
  walkableRoute: MaskRoute
): JourneyStep[] {
  if (target.floor !== "1F" && target.floor !== "2F" && target.floor !== "3F") return [];
  if (!validMapPoint(target)) return [];

  const points = line(destinationRoute);
  const last: JourneyStep = {
    floor: target.floor, kind: "destination", points,
    origin: points[0] ?? null, destination: point(target)
  };
  if (target.floor === "1F") return [last];

  const firstFloor = stores.filter((s) => s.floor === "1F");
  const deskOptions = firstFloor.filter((s) => /^(?:안내\s*데스크|information desk)$/i.test(s.name.trim()));
  const escalators = firstFloor.filter((s) => s.category === "에스컬레이터" || /에스컬레이터|escalator/i.test(s.name));
  const central = escalators.filter((s) => /중앙|central/i.test(s.name) && !/엘리베이터|elevator/i.test(s.name));
  const desk = deskOptions.length === 1 && validMapPoint(deskOptions[0]) ? point(deskOptions[0]) : null;
  const candidates = central.length ? central : escalators;
  const transfer = candidates.length === 1 && validMapPoint(candidates[0]) ? point(candidates[0]) : null;

  // Never substitute a guessed straight line for an unavailable transfer path.
  const candidatePoints = desk && transfer ? line(walkableRoute("1F", desk, transfer)) : [];
  const near = (a: RoutePoint, b: RoutePoint) => Math.hypot(a.x - b.x, a.y - b.y) <= 4;
  const firstPoints = desk && transfer && candidatePoints.length > 1 &&
    near(candidatePoints[0], desk) && near(candidatePoints[candidatePoints.length - 1], transfer)
    ? candidatePoints : [];
  return [{ floor: "1F", kind: "transfer", points: firstPoints, origin: desk, destination: transfer }, last];
}
