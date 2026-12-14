import { geoConicConformal, geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import type { MapGeometry } from './geometry';
import type { ProjectionMode } from '../state/settings';
import { EXPORT_SIZE } from '../state/settings';

export interface MapPaths {
  counties: { fips: string; d: string }[];
  interior: string;
  outer: string;
}

/** Central meridian of the Washington State Plane-style conic. */
const CENTRAL_MERIDIAN = -120.5;

function makeProjection(mode: ProjectionMode, rotation: number): GeoProjection {
  // d3's rotate takes the negated central meridian. Nudging it by a few degrees
  // tilts the conic's meridians, which is how the 49th parallel gets levelled.
  const rotate: [number, number] = [-(CENTRAL_MERIDIAN + rotation), 0];
  if (mode === 'mercator') return geoMercator().rotate(rotate);
  return geoConicConformal().parallels([45.83, 47.33]).rotate(rotate);
}

/**
 * Everything is projected straight into the 2160×2160 export coordinate
 * space; the preview only ever scales this down via viewBox. Padding is a
 * percentage of the canvas edge. Washington is wider than tall, so fitExtent
 * fits it by width and centers it vertically.
 */
export function projectGeometry(geo: MapGeometry, mode: ProjectionMode, rotation: number, paddingPct: number): MapPaths {
  const pad = (EXPORT_SIZE * paddingPct) / 100;
  const projection = makeProjection(mode, rotation);
  projection.fitExtent(
    [
      [pad, pad],
      [EXPORT_SIZE - pad, EXPORT_SIZE - pad],
    ],
    geo.fitTarget,
  );
  // 2 decimals = 1/100 of an export pixel; plenty for crisp edges, keeps markup small.
  const path = geoPath(projection).digits(2);
  return {
    counties: geo.counties.map((c) => ({ fips: c.fips, d: path(c.feature) ?? '' })),
    interior: path(geo.interior) ?? '',
    outer: path(geo.outer) ?? '',
  };
}
