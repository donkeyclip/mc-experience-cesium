import { Effect } from "@donkeyclip/motorcortex";
import * as Cesium from "cesium";

export default class CesiumAttr extends Effect {
  onGetContext() {
    this.entity = this.element.entity;
  }

  getScratchValue() {
    return { opacity: 0 };
  }

  onProgress(millisecond) {
    const f = this.getFraction(millisecond);
    const opacity = this.initialValue.opacity + f * (this.targetValue.opacity - this.initialValue.opacity);
    const alpha = Math.max(0, Math.min(1, opacity));

    if (this.entity.billboard) {
      this.entity.billboard.color = new Cesium.ConstantProperty(
        Cesium.Color.WHITE.withAlpha(alpha)
      );
    }
    if (this.entity.label) {
      const labelColor = Cesium.Color.fromCssColorString("#2c3e50").withAlpha(alpha);
      const outlineColor = Cesium.Color.WHITE.withAlpha(alpha);
      this.entity.label.fillColor = new Cesium.ConstantProperty(labelColor);
      this.entity.label.outlineColor = new Cesium.ConstantProperty(outlineColor);
    }
  }
}
