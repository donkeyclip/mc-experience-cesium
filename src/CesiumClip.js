import { BrowserClip } from "@donkeyclip/motorcortex";
import * as Cesium from "cesium";
import { createTeardropURL } from "./teardrop";

// Minimal CSS to make the Cesium viewer fill its container.
// The full widgets.css lives in the main document but cannot cross the
// shadow-DOM boundary, so we inject the layout-critical rules here.
const CESIUM_FILL_CSS = `
  .cesium-viewer,
  .cesium-viewer-cesiumWidgetContainer,
  .cesium-widget,
  .cesium-widget canvas {
    width: 100% !important;
    height: 100% !important;
    position: absolute !important;
    top: 0; left: 0;
  }
`;

function createBaseMapProvider(baseMap) {
  switch (baseMap) {
    case "satellite":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        maximumLevel: 19,
        credit: new Cesium.Credit("Tiles &copy; Esri"),
      });
    case "terrain":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}.png",
        maximumLevel: 18,
        credit: new Cesium.Credit("Map tiles by Stamen Design, under CC BY 3.0. Data by OpenStreetMap, under ODbL."),
      });
    case "dark":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        maximumLevel: 20,
        credit: new Cesium.Credit("&copy; OpenStreetMap contributors &copy; CARTO"),
      });
    case "light":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        maximumLevel: 20,
        credit: new Cesium.Credit("&copy; OpenStreetMap contributors &copy; CARTO"),
      });
    case "toner":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://tiles.stadiamaps.com/tiles/stamen_toner/{z}/{x}/{y}.png",
        maximumLevel: 18,
        credit: new Cesium.Credit("Map tiles by Stamen Design, under CC BY 3.0. Data by OpenStreetMap, under ODbL."),
      });
    case "watercolor":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://tiles.stadiamaps.com/tiles/stamen_watercolor/{z}/{x}/{y}.jpg",
        maximumLevel: 16,
        credit: new Cesium.Credit("Map tiles by Stamen Design, under CC BY 3.0. Data by OpenStreetMap, under ODbL."),
      });
    case "topo":
      return new Cesium.UrlTemplateImageryProvider({
        url: "https://tile.opentopomap.org/{z}/{x}/{y}.png",
        maximumLevel: 17,
        credit: new Cesium.Credit("Map data &copy; OpenStreetMap contributors, SRTM | Map style &copy; OpenTopoMap"),
      });
    case "street":
    default:
      return new Cesium.OpenStreetMapImageryProvider({
        url: "https://tile.openstreetmap.org/",
      });
  }
}

export default class CesiumClip extends BrowserClip {
  onAfterRender() {
    const params = this.attrs.parameters || {};
    const token = params.ionToken || "";
    const hasToken = token.length > 0;

    if (hasToken) {
      Cesium.Ion.defaultAccessToken = token;
    }

    const viewerOpts = {
      animation: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      vrButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      navigationHelpButton: false,
      scene3DOnly: true,
      creditContainer: document.createElement("div"),
    };

    viewerOpts.baseLayer = new Cesium.ImageryLayer(createBaseMapProvider(params.baseMap));

    const root = this.context.rootElement;
    root.style.width = "100%";
    root.style.height = "100%";
    root.style.position = "relative";
    root.style.overflow = "hidden";

    const shadowRoot = root.getRootNode();
    if (shadowRoot && shadowRoot !== document) {
      const style = document.createElement("style");
      style.textContent = CESIUM_FILL_CSS;
      shadowRoot.appendChild(style);
    }

    const viewer = new Cesium.Viewer(root, viewerOpts);
    viewer.resize();

    // Terrain (requires Ion token)
    if (hasToken && params.terrain !== false) {
      Cesium.createWorldTerrainAsync()
        .then((terrain) => { viewer.scene.terrainProvider = terrain; })
        .catch((e) => { console.warn("[mc-cesium] terrain load failed:", e.message); });
    }

    // 3D Buildings (requires Ion token)
    if (hasToken && params.buildings !== false) {
      Cesium.createOsmBuildingsAsync()
        .then((tileset) => {
          tileset.maximumMemoryUsage = params.buildingsMaxMemoryMB || 256;
          viewer.scene.primitives.add(tileset);
        })
        .catch((e) => { console.warn("[mc-cesium] buildings load failed:", e.message); });
    }

    // Atmosphere / lighting / sky
    viewer.scene.globe.enableLighting = params.lighting !== false;
    viewer.scene.skyAtmosphere.show = true;
    viewer.scene.globe.showGroundAtmosphere = true;
    viewer.shadows = params.shadows !== false;

    // Continuous rendering — MC drives the timeline frame-by-frame
    viewer.scene.requestRenderMode = false;

    // Set initial camera
    if (params.initialCamera) {
      const cam = params.initialCamera;
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(cam.lon, cam.lat, cam.alt || 10000),
        orientation: {
          heading: Cesium.Math.toRadians(cam.heading || 0),
          pitch: Cesium.Math.toRadians(cam.pitch || -30),
          roll: Cesium.Math.toRadians(cam.roll || 0),
        },
      });
    }

    // Set scene time (for sun position / shadows)
    if (params.sceneTime) {
      viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(params.sceneTime);
      viewer.clock.shouldAnimate = false;
    }

    // Disable user interaction — MC drives everything
    viewer.scene.screenSpaceCameraController.enableRotate = false;
    viewer.scene.screenSpaceCameraController.enableTranslate = false;
    viewer.scene.screenSpaceCameraController.enableZoom = false;
    viewer.scene.screenSpaceCameraController.enableTilt = false;
    viewer.scene.screenSpaceCameraController.enableLook = false;

    this._viewer = viewer;
    this.context.setCustomEntity("cesium", viewer, ["globe"]);
    this.contextLoaded();
  }

  /**
   * Create a Cesium Entity from a definition and add to the viewer.
   *
   * Definition shapes:
   *   { type: "point", coords: [lon, lat], color, iconSize, label }
   *   { type: "model", coords: [lon, lat], url, scale, heading, pitch, roll }
   *   { type: "line"|"polyline", coords: [[lon,lat], ...], color, width }
   *   { type: "polygon", coords: [[lon,lat], ...], color, fillColor, fillOpacity }
   */
  renderCustomEntity(definition) {
    if (!definition || typeof definition !== "object") return null;
    if (definition instanceof Cesium.Entity) return definition;

    const type = definition.type;

    if (type === "point") {
      return this._createPointEntity(definition);
    }

    if (type === "model") {
      return this._createModelEntity(definition);
    }

    if (type === "line" || type === "polyline") {
      return this._createPolylineEntity(definition);
    }

    if (type === "polygon") {
      return this._createPolygonEntity(definition);
    }

    return null;
  }

  _createPointEntity(def) {
    const color = def.color || "#e76f51";
    const iconSize = def.iconSize || 32;
    const modelUrl = createTeardropURL(color);
    const modelScale = (iconSize / 32) * 150;

    const entityOpts = {
      position: Cesium.Cartesian3.fromDegrees(def.coords[0], def.coords[1]),
      model: {
        uri: modelUrl,
        scale: modelScale,
        minimumPixelSize: 24,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    };

    if (def.label) {
      const labelAlt = modelScale * 1.15;
      this._viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(def.coords[0], def.coords[1], labelAlt),
        label: {
          text: def.label,
          font: "bold 15px sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
      });
    }

    return this._viewer.entities.add(entityOpts);
  }

  _createModelEntity(def) {
    const position = Cesium.Cartesian3.fromDegrees(
      def.coords[0], def.coords[1], def.coords[2] || 0
    );
    const heading = Cesium.Math.toRadians(def.heading || 0);
    const pitch = Cesium.Math.toRadians(def.pitch || 0);
    const roll = Cesium.Math.toRadians(def.roll || 0);
    const orientation = Cesium.Transforms.headingPitchRollQuaternion(
      position,
      new Cesium.HeadingPitchRoll(heading, pitch, roll)
    );

    return this._viewer.entities.add({
      position,
      orientation,
      model: {
        uri: def.url,
        scale: def.scale || 1,
        minimumPixelSize: def.minimumPixelSize || 24,
        heightReference: def.clampToGround
          ? Cesium.HeightReference.CLAMP_TO_GROUND
          : Cesium.HeightReference.NONE,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }

  _createPolylineEntity(def) {
    // Don't pass altitude — let clampToGround drape onto terrain surface
    const positions = def.coords.map((c) =>
      Cesium.Cartesian3.fromDegrees(c[0], c[1])
    );
    const color = Cesium.Color.fromCssColorString(def.color || "#264653");
    const width = def.width || 3;

    return this._viewer.entities.add({
      polyline: {
        positions,
        width,
        material: color,
        clampToGround: true,
      },
    });
  }

  _createPolygonEntity(def) {
    const coords = def.coords.map((c) => Cesium.Cartesian3.fromDegrees(c[0], c[1], c[2] || 0));
    const fillColor = def.fillColor
      ? Cesium.Color.fromCssColorString(def.fillColor).withAlpha(def.fillOpacity ?? 0.4)
      : Cesium.Color.fromCssColorString(def.color || "#2a9d8f").withAlpha(def.fillOpacity ?? 0.4);
    const outlineColor = def.color
      ? Cesium.Color.fromCssColorString(def.color)
      : Cesium.Color.fromCssColorString("#264653");

    return this._viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(coords),
        material: fillColor,
        outline: true,
        outlineColor,
        outlineWidth: def.outlineWidth || 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        classificationType: Cesium.ClassificationType.BOTH,
      },
    });
  }

  hideEntity(element) {
    if (element instanceof Cesium.Entity) {
      element.show = false;
      element._mcHidden = true;
    }
  }
}
