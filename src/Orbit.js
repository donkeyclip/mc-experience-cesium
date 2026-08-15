import { Effect } from "@donkeyclip/motorcortex";
import * as Cesium from "cesium";

export default class Orbit extends Effect {
  onGetContext() {
    this.viewer = this.element.entity;

    const target = this.targetValue;
    this.centerLon = target.lon;
    this.centerLat = target.lat;
    this.centerAlt = target.centerAlt || 0;
    this.distance = target.distance || 5000;
    this.pitch = target.pitch != null ? target.pitch : -30;
    this.startHeading = target.startHeading != null ? target.startHeading : 0;
    this.revolutions = target.revolutions != null ? target.revolutions : 1;
  }

  getScratchValue() {
    return {
      lon: 0,
      lat: 0,
      distance: 5000,
      pitch: -30,
      startHeading: 0,
      revolutions: 1,
    };
  }

  onProgress(millisecond) {
    const f = this.getFraction(millisecond);

    // Current heading = startHeading + fraction * fullRotation
    const heading = this.startHeading + f * this.revolutions * 360;

    // Camera orbits around the center point
    const headingRad = Cesium.Math.toRadians(heading);
    const pitchRad = Cesium.Math.toRadians(this.pitch);

    // Compute camera position relative to center
    const center = Cesium.Cartesian3.fromDegrees(
      this.centerLon,
      this.centerLat,
      this.centerAlt
    );

    this.viewer.camera.lookAt(
      center,
      new Cesium.HeadingPitchRange(headingRad, pitchRad, this.distance)
    );
  }
}
