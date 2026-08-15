import { Effect } from "@donkeyclip/motorcortex";
import * as Cesium from "cesium";

export default class FlyTo extends Effect {
  onGetContext() {
    this.viewer = this.element.entity;
    const camera = this.viewer.camera;

    // Source state
    const srcPos = Cesium.Cartographic.fromCartesian(camera.positionWC);
    this.source = {
      lon: Cesium.Math.toDegrees(srcPos.longitude),
      lat: Cesium.Math.toDegrees(srcPos.latitude),
      alt: srcPos.height,
      heading: Cesium.Math.toDegrees(camera.heading),
      pitch: Cesium.Math.toDegrees(camera.pitch),
      roll: Cesium.Math.toDegrees(camera.roll),
    };

    // Target state from animatedAttrs
    const target = this.targetValue;
    this.target = {
      lon: target.lon != null ? target.lon : this.source.lon,
      lat: target.lat != null ? target.lat : this.source.lat,
      alt: target.alt != null ? target.alt : this.source.alt,
      heading: target.heading != null ? target.heading : this.source.heading,
      pitch: target.pitch != null ? target.pitch : this.source.pitch,
      roll: target.roll != null ? target.roll : this.source.roll,
    };
  }

  getScratchValue() {
    const camera = this.element.entity.camera;
    const pos = Cesium.Cartographic.fromCartesian(camera.positionWC);
    return {
      lon: Cesium.Math.toDegrees(pos.longitude),
      lat: Cesium.Math.toDegrees(pos.latitude),
      alt: pos.height,
      heading: Cesium.Math.toDegrees(camera.heading),
      pitch: Cesium.Math.toDegrees(camera.pitch),
      roll: Cesium.Math.toDegrees(camera.roll),
    };
  }

  onProgress(millisecond) {
    const f = this.getFraction(millisecond);
    const s = this.source;
    const t = this.target;

    const lon = s.lon + f * (t.lon - s.lon);
    const lat = s.lat + f * (t.lat - s.lat);
    const alt = s.alt + f * (t.alt - s.alt);
    const heading = s.heading + f * (t.heading - s.heading);
    const pitch = s.pitch + f * (t.pitch - s.pitch);
    const roll = s.roll + f * (t.roll - s.roll);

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
