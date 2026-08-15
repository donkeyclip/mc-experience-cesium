import { loadPlugin } from "@donkeyclip/motorcortex";
import Player from "@donkeyclip/motorcortex-player";
import CesiumDef from "../src/";

const Cesium3D = loadPlugin(CesiumDef);

const pois = [
  { id: "acropolis",  coords: [23.7260, 37.9715], color: "#e74c3c", label: "Acropolis", letter: "A" },
  { id: "plaka",      coords: [23.7290, 37.9740], color: "#8e44ad", label: "Plaka", letter: "P" },
  { id: "agora",      coords: [23.7220, 37.9750], color: "#2980b9", label: "Ancient Agora", letter: "G" },
];

const globe = new Cesium3D.Clip(
  {
    parameters: {
      // ionToken: "YOUR_CESIUM_ION_TOKEN",
      initialCamera: { lon: 23.735, lat: 37.972, alt: 3000, heading: 0, pitch: -60, roll: 0 },
      baseMap: "satellite",
      buildings: false,
      terrain: true,
      lighting: true,
      sceneTime: "2026-08-15T14:00:00Z",
    },
  },
  {
    host: document.getElementById("clip"),
    containerParams: { width: "100%", height: "100%" },
  }
);

pois.forEach((poi) => {
  globe.addCustomEntity(
    { type: "point", coords: poi.coords, color: poi.color, label: poi.label, letter: poi.letter },
    poi.id, ["markers"], 0, false
  );
});


// Route: Dionyssiou Areopagitou → Plaka → Syntagma (longer route around the hill)
globe.addCustomEntity(
  {
    type: "polyline",
    coords: [
      [23.7230, 37.9690],
      [23.7245, 37.9688],
      [23.7260, 37.9690],
      [23.7275, 37.9695],
      [23.7290, 37.9700],
      [23.7300, 37.9710],
      [23.7310, 37.9720],
      [23.7315, 37.9730],
      [23.7320, 37.9740],
      [23.7330, 37.9748],
      [23.7340, 37.9752],
      [23.7350, 37.9755],
      [23.7365, 37.9758],
      [23.7380, 37.9760],
      [23.7400, 37.9762],
    ],
    color: "#f1c40f",
    width: 5,
  },
  "route", ["routes"], 0, false
);

// Highlight the Acropolis area with a polygon
globe.addCustomEntity(
  {
    type: "polygon",
    coords: [
      [23.7220, 37.9695], [23.7300, 37.9695],
      [23.7300, 37.9735], [23.7220, 37.9735],
    ],
    color: "#e74c3c",
    fillOpacity: 0.3,
  },
  "acropolis-zone", ["zones"], 0, false
);

let t = 1000;

// Descend to Athens
globe.addIncident(
  new Cesium3D.FlyTo(
    { animatedAttrs: { flyTo: { lon: 23.7275, lat: 37.9715, alt: 2000, heading: 30, pitch: -50, roll: 0 } } },
    { duration: 4000, selector: "!#cesium", easing: "easeInOutCubic" }
  ), t
);
t += 5000;

// Orbit the Acropolis with sunset
globe.addIncident(
  new Cesium3D.SetTime(
    { animatedAttrs: { setTime: { fromHour: 17, toHour: 20 } } },
    { duration: 8000, selector: "!#cesium", easing: "linear" }
  ), t
);
globe.addIncident(
  new Cesium3D.Orbit(
    { animatedAttrs: { orbit: { lon: 23.7260, lat: 37.9715, centerAlt: 150, distance: 1500, pitch: -35, startHeading: 0, revolutions: 1 } } },
    { duration: 8000, selector: "!#cesium", easing: "linear" }
  ), t
);

new Player({ clip: globe });
