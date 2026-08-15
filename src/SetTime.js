import { Effect } from "@donkeyclip/motorcortex";
import * as Cesium from "cesium";

/**
 * Convert a local solar hour (0-24) to a JulianDate.
 * Uses the camera's current longitude to estimate the UTC offset:
 * every 15 degrees of longitude = 1 hour offset from UTC.
 * The date is taken from the viewer's current clock time.
 */
function localHourToJD(viewer, hour) {
  const camPos = Cesium.Cartographic.fromCartesian(viewer.camera.positionWC);
  const lonDeg = Cesium.Math.toDegrees(camPos.longitude);
  const utcOffsetHours = lonDeg / 15;

  const currentJD = viewer.clock.currentTime;
  const jsDate = Cesium.JulianDate.toDate(currentJD);
  const year = jsDate.getUTCFullYear();
  const month = jsDate.getUTCMonth();
  const day = jsDate.getUTCDate();

  const utcHour = hour - utcOffsetHours;
  const base = new Date(Date.UTC(year, month, day, 0, 0, 0));
  base.setTime(base.getTime() + utcHour * 3600000);

  return Cesium.JulianDate.fromDate(base);
}

export default class SetTime extends Effect {
  onGetContext() {
    this.viewer = this.element.entity;
    const target = this.targetValue;

    // Support both ISO strings and local solar hours
    if (target.fromHour != null || target.toHour != null) {
      const fromH = target.fromHour != null ? target.fromHour : 12;
      const toH = target.toHour != null ? target.toHour : 12;
      this.startJD = localHourToJD(this.viewer, fromH);
      this.endJD = localHourToJD(this.viewer, toH);
    } else {
      this.startJD = Cesium.JulianDate.fromIso8601(
        target.from || Cesium.JulianDate.toIso8601(this.viewer.clock.currentTime)
      );
      this.endJD = Cesium.JulianDate.fromIso8601(target.to);
    }

    this.totalSeconds = Cesium.JulianDate.secondsDifference(this.endJD, this.startJD);
  }

  getScratchValue() {
    const viewer = this.element.entity;
    const now = Cesium.JulianDate.toIso8601(viewer.clock.currentTime);
    return { from: now, to: now, fromHour: 12, toHour: 12 };
  }

  onProgress(millisecond) {
    const f = this.getFraction(millisecond);
    const currentTime = Cesium.JulianDate.addSeconds(
      this.startJD,
      f * this.totalSeconds,
      new Cesium.JulianDate()
    );
    this.viewer.clock.currentTime = currentTime;
    this.viewer.scene.requestRender();
  }
}
