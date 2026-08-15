import { Effect } from "@donkeyclip/motorcortex";
import * as Cesium from "cesium";

/**
 * Catmull-Rom spline interpolation for a 1D array of values.
 * Returns the interpolated value at parameter t (0..n-1).
 */
function catmullRom(values, t) {
  const n = values.length;
  if (n === 0) return 0;
  if (n === 1) return values[0];
  if (t <= 0) return values[0];
  if (t >= n - 1) return values[n - 1];

  const i = Math.floor(t);
  const frac = t - i;

  const p0 = values[Math.max(0, i - 1)];
  const p1 = values[i];
  const p2 = values[Math.min(n - 1, i + 1)];
  const p3 = values[Math.min(n - 1, i + 2)];

  // Catmull-Rom with tension 0.5
  const a = -0.5 * p0 + 1.5 * p1 - 1.5 * p2 + 0.5 * p3;
  const b = p0 - 2.5 * p1 + 2.0 * p2 - 0.5 * p3;
  const c = -0.5 * p0 + 0.5 * p2;
  const d = p1;

  return a * frac * frac * frac + b * frac * frac + c * frac + d;
}

/**
 * Interpolate heading values using shortest-angle Catmull-Rom.
 * Headings are unwrapped first so the spline doesn't spin the wrong way.
 */
function catmullRomAngle(values, t) {
  if (values.length <= 1) return values[0] || 0;

  // Unwrap angles so consecutive values differ by at most 180
  const unwrapped = [values[0]];
  for (let i = 1; i < values.length; i++) {
    let delta = values[i] - unwrapped[i - 1];
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    unwrapped.push(unwrapped[i - 1] + delta);
  }

  return catmullRom(unwrapped, t);
}

export default class FlyAlongPath extends Effect {
  onGetContext() {
    this.viewer = this.element.entity;

    // waypoints: [[lon, lat, alt, heading, pitch, roll], ...]
    const waypoints = this.targetValue.waypoints || [];
    this.lons = waypoints.map((w) => w[0]);
    this.lats = waypoints.map((w) => w[1]);
    this.alts = waypoints.map((w) => w[2]);
    this.headings = waypoints.map((w) => w[3] || 0);
    this.pitches = waypoints.map((w) => w[4] || -30);
    this.rolls = waypoints.map((w) => w[5] || 0);
  }

  getScratchValue() {
    return { waypoints: [] };
  }

  onProgress(millisecond) {
    const f = this.getFraction(millisecond);
    const n = this.lons.length;
    if (n === 0) return;

    // Map fraction 0..1 to spline parameter 0..n-1
    const t = f * (n - 1);

    const lon = catmullRom(this.lons, t);
    const lat = catmullRom(this.lats, t);
    const alt = catmullRom(this.alts, t);
    const heading = catmullRomAngle(this.headings, t);
    const pitch = catmullRom(this.pitches, t);
    const roll = catmullRom(this.rolls, t);

    this.viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, alt),
      orientation: {
        heading: Cesium.Math.toRadians(heading),
        pitch: Cesium.Math.toRadians(pitch),
        roll: Cesium.Math.toRadians(roll),
      },
    });
  }
}
