import { geoArea } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import type { Feature, MultiLineString, MultiPolygon, Polygon } from 'geojson';
import type { GeometryCollection, GeometryObject, Topology } from 'topojson-specification';
import countiesTopo from 'us-atlas/counties-10m.json';
import { COUNTY_COUNT, WA_STATE_FIPS } from '../data/counties';

type CountyGeom = GeometryObject<{ name: string }> & { id: string };
type CountiesTopology = Topology<{ counties: GeometryCollection<{ name: string }> }>;

const raw = countiesTopo as unknown as CountiesTopology;

/**
 * Presimplify the *full* US counties topology once, so every arc keeps a
 * single weight no matter which counties use it; that's what keeps county
 * borders watertight at every detail level. Weights are spherical triangle
 * areas (steradians).
 */
const pre = presimplify(structuredClone(raw), sphericalTriangleArea) as unknown as CountiesTopology;

const isWA = (g: CountyGeom) => String(g.id).startsWith(WA_STATE_FIPS);
const WA_GEOMS = (pre.objects.counties.geometries as CountyGeom[]).filter(isWA);

if (WA_GEOMS.length !== COUNTY_COUNT) {
  throw new Error(`Expected ${COUNTY_COUNT} Washington counties, found ${WA_GEOMS.length}`);
}

// Measured on counties-10m for the arcs WA uses: smallest non-endpoint weight
// is ~1.0e-7 sr (so W_MIN keeps every point), the largest ~8.8e-5. W_MAX sits
// just under that so 0 on the slider is as chunky as possible while county
// junctions (weight ∞) still hold the shapes together.
const W_MIN = 1e-7;
const W_MAX = 6e-5;

/** Slider 0–100 → minimum weight on a log scale (100 = full detail). */
export function detailToWeight(detail: number): number {
  if (detail >= 100) return 0;
  const t = Math.max(0, detail) / 100;
  return Math.exp(Math.log(W_MAX) + (Math.log(W_MIN) - Math.log(W_MAX)) * t);
}

/** Below this detail value, small islands are allowed to drop out. */
const ISLAND_KEEP_DETAIL = 20;

type PolyArcs = number[][];
const polygonsOf = (g: CountyGeom): PolyArcs[] =>
  g.type === 'Polygon' ? [g.arcs as PolyArcs] : g.type === 'MultiPolygon' ? (g.arcs as PolyArcs[]) : [];
const arcIndex = (i: number) => (i < 0 ? ~i : i);

/**
 * Outer rings of every WA polygon part, as arc lists. Small islands (San
 * Juans, Camano, Vashon, …) have few or no topology junctions, so plain
 * weight filtering can collapse a ring to a line or a point and the island
 * vanishes. After simplifying, any ring left with fewer than 4 distinct
 * vertices gets its arcs topped up (see topUpArc). The largest part of each
 * county is protected at every detail level; other parts down to
 * ISLAND_KEEP_DETAIL. Topping up edits the shared arc itself, so neighbours
 * and meshes stay in sync and nothing opens up.
 */
const RINGS: { arcs: number[]; main: boolean }[] = (() => {
  const out: { arcs: number[]; main: boolean }[] = [];
  for (const g of WA_GEOMS) {
    const polys = polygonsOf(g);
    let best = -1;
    let bestArea = -1;
    polys.forEach((p, i) => {
      const a = geoArea(feature(pre, { type: 'Polygon', arcs: p } as GeometryObject) as Feature<Polygon>);
      if (a > bestArea) [best, bestArea] = [i, a];
    });
    polys.forEach((p, i) => out.push({ arcs: p[0].map(arcIndex), main: i === best }));
  }
  return out;
})();

type WeightedPoint = [number, number, number];

/** Restore an arc's 3 strongest interior points (by presimplify weight), keeping order. */
function topUpArc(topo: CountiesTopology, i: number) {
  const src = pre.arcs[i] as unknown as WeightedPoint[];
  const want = Math.min(3, src.length - 2);
  if (topo.arcs[i].length - 2 >= want) return;
  const interior = src
    .slice(1, -1)
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => b.p[2] - a.p[2])
    .slice(0, want)
    .sort((a, b) => a.idx - b.idx)
    .map(({ p }) => [p[0], p[1]]);
  topo.arcs[i] = [[src[0][0], src[0][1]], ...interior, [src[src.length - 1][0], src[src.length - 1][1]]];
}

function distinctRingVertices(topo: CountiesTopology, arcs: number[]): number {
  const seen = new Set<string>();
  for (const i of arcs) for (const p of topo.arcs[i]) seen.add(`${p[0]},${p[1]}`);
  return seen.size;
}

const simplifiedCache = new Map<number, CountiesTopology>();

export function simplifiedTopology(detail: number): CountiesTopology {
  const key = Math.round(detail);
  const hit = simplifiedCache.get(key);
  if (hit) return hit;
  const topo = simplify(pre, detailToWeight(key)) as unknown as CountiesTopology;
  for (const ring of RINGS) {
    if (!ring.main && key < ISLAND_KEEP_DETAIL) continue;
    if (distinctRingVertices(topo, ring.arcs) >= 4) continue;
    for (const i of ring.arcs) topUpArc(topo, i);
  }
  simplifiedCache.set(key, topo);
  return topo;
}

export interface MapGeometry {
  counties: { fips: string; feature: Feature<MultiPolygon> }[];
  /** Everything the projection fits to: always all 39 counties, so the framing never jumps. */
  fitTarget: { type: 'FeatureCollection'; features: Feature[] };
  interior: MultiLineString;
  outer: MultiLineString;
}

type Ring = [number, number][];
const samePoint = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];

/**
 * Heavy simplification collapses small islands to their arc endpoints. Those
 * degenerate rings have no area but still render: stroked with round caps
 * they turn into stray dots. Drop anything with fewer than 3 distinct vertices.
 */
function isDegenerateRing(ring: Ring): boolean {
  return ring.length < 4 || new Set(ring.map((p) => `${p[0]},${p[1]}`)).size < 3;
}

function cleanPolygonal(g: Polygon | MultiPolygon): MultiPolygon {
  const polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as Ring[][];
  const kept = polys
    .filter((p) => p.length && !isDegenerateRing(p[0]))
    .map((p) => [p[0], ...p.slice(1).filter((h) => !isDegenerateRing(h))]);
  return { type: 'MultiPolygon', coordinates: kept };
}

function cleanLines(m: MultiLineString): MultiLineString {
  return {
    type: 'MultiLineString',
    coordinates: m.coordinates.filter((line) => {
      const closed = line.length > 1 && samePoint(line[0], line[line.length - 1]);
      return closed ? !isDegenerateRing(line as Ring) : line.some((p) => !samePoint(p, line[0]));
    }),
  };
}

export function buildGeometry(
  topo: CountiesTopology,
  /** If given, interior/outer meshes are computed for this subset only (hide-unselected mode). */
  meshSubset?: Set<string>,
): MapGeometry {
  const geoms = (topo.objects.counties.geometries as CountyGeom[]).filter(isWA);

  const counties = geoms
    .map((g) => ({
      fips: g.id,
      feature: {
        type: 'Feature' as const,
        id: g.id,
        properties: {},
        geometry: cleanPolygonal((feature(topo, g) as Feature<Polygon | MultiPolygon>).geometry),
      },
    }))
    .sort((a, b) => a.fips.localeCompare(b.fips));

  // A WA-only collection sharing the original arcs. Because Oregon/Idaho
  // counties aren't in it, arcs along the Columbia River and the Idaho line
  // are used by one geometry only and land in the outer mesh with the coast.
  const meshGeoms = meshSubset ? geoms.filter((g) => meshSubset.has(g.id)) : geoms;
  const collection = { type: 'GeometryCollection', geometries: meshGeoms } as GeometryCollection;

  const interior = cleanLines(mesh(topo, collection, (a, b) => a !== b));
  const outer = cleanLines(mesh(topo, collection, (a, b) => a === b));

  return {
    counties,
    fitTarget: { type: 'FeatureCollection', features: counties.map((c) => c.feature) },
    interior,
    outer,
  };
}
