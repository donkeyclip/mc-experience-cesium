# @donkeyclip/motorcortex-cesium

CesiumJS 3D globe plugin for [MotorCortex](https://motorcortexjs.com/).

Renders an interactive 3D globe with terrain, 3D buildings, satellite/street imagery, sun-driven lighting, and timeline-controlled camera movement. Built for cinematic geographic storytelling.

## Getting Started

```bash
npm install @donkeyclip/motorcortex-cesium
```

```javascript
import { loadPlugin } from "@donkeyclip/motorcortex";
import CesiumDef from "@donkeyclip/motorcortex-cesium";

const Cesium3D = loadPlugin(CesiumDef);
```

## Clip

Create a 3D globe with `Cesium3D.Clip`:

```javascript
const globe = new Cesium3D.Clip(
  {
    parameters: {
      ionToken: "YOUR_CESIUM_ION_TOKEN",   // optional, enables terrain + 3D buildings
      baseMap: "satellite",                 // imagery style
      initialCamera: {
        lon: 23.7275, lat: 37.9715,
        alt: 5000,
        heading: 30, pitch: -60, roll: 0,
      },
      terrain: true,                        // requires Ion token
      buildings: true,                      // requires Ion token (OSM Buildings)
      buildingsMaxMemoryMB: 256,            // memory cap for 3D tiles
      lighting: true,                       // sun-based globe shading
      shadows: true,                        // shadow casting
      sceneTime: "2026-08-15T14:00:00Z",   // initial sun position
    },
  },
  {
    host: document.getElementById("clip"),
    containerParams: { width: "100%", height: "100%" },
  }
);
```

### Base Map Styles

| Value | Source |
|---|---|
| `"street"` (default) | OpenStreetMap |
| `"satellite"` | Esri World Imagery |
| `"dark"` | CartoDB Dark Matter |
| `"light"` | CartoDB Positron |
| `"terrain"` | Stamen Terrain |
| `"toner"` | Stamen Toner |
| `"watercolor"` | Stamen Watercolor |
| `"topo"` | OpenTopoMap |

All base map styles are free and require no API token.

## Incidents (Effects)

All incidents target `selector: "!#cesium"`.

### FlyTo

Animate camera from current position to a target.

```javascript
globe.addIncident(
  new Cesium3D.FlyTo(
    {
      animatedAttrs: {
        flyTo: {
          lon: 23.7275,     // longitude (degrees)
          lat: 37.9715,     // latitude (degrees)
          alt: 5000,        // altitude (meters)
          heading: 30,      // compass direction (0=north, 90=east)
          pitch: -60,       // vertical angle (-90=down, 0=horizon)
          roll: 0,          // tilt (usually 0)
        },
      },
    },
    { duration: 6000, selector: "!#cesium", easing: "easeInOutCubic" }
  ),
  startMs
);
```

### FlyAlongPath

Fly camera through waypoints with Catmull-Rom interpolation for smooth curves.

```javascript
globe.addIncident(
  new Cesium3D.FlyAlongPath(
    {
      animatedAttrs: {
        flyAlongPath: {
          waypoints: [
            // [lon, lat, alt, heading, pitch, roll]
            [23.7275, 37.9715, 5000, 30, -60, 0],
            [23.7100, 37.9500, 3000, 90, -50, 3],
            [23.6900, 37.9350, 1500, 120, -45, 0],
          ],
        },
      },
    },
    { duration: 10000, selector: "!#cesium", easing: "easeInOutQuad" }
  ),
  startMs
);
```

### Orbit

Circle the camera around a point of interest.

```javascript
globe.addIncident(
  new Cesium3D.Orbit(
    {
      animatedAttrs: {
        orbit: {
          lon: 23.7260,       // center longitude
          lat: 37.9715,       // center latitude
          centerAlt: 150,     // center altitude (meters)
          distance: 2000,     // camera distance from center (meters)
          pitch: -35,         // camera pitch (degrees)
          startHeading: 0,    // starting compass direction
          revolutions: 1,     // number of full rotations
        },
      },
    },
    { duration: 12000, selector: "!#cesium", easing: "linear" }
  ),
  startMs
);
```

### SetTime

Animate sun position by sweeping through time. Supports both ISO timestamps and local solar hours.

```javascript
// Local solar hours (auto-computes UTC from camera longitude)
globe.addIncident(
  new Cesium3D.SetTime(
    {
      animatedAttrs: {
        setTime: { fromHour: 6, toHour: 18 },  // sunrise to sunset
      },
    },
    { duration: 10000, selector: "!#cesium", easing: "linear" }
  ),
  startMs
);

// ISO timestamps (full control)
globe.addIncident(
  new Cesium3D.SetTime(
    {
      animatedAttrs: {
        setTime: {
          from: "2026-08-15T04:00:00Z",
          to: "2026-08-15T20:00:00Z",
        },
      },
    },
    { duration: 10000, selector: "!#cesium", easing: "linear" }
  ),
  startMs
);
```

### CesiumAttr

Animate entity properties (opacity). Works on markers, models, polygons, polylines.

```javascript
globe.addIncident(
  new Cesium3D.CesiumAttr(
    { animatedAttrs: { opacity: 1 } },
    { duration: 800, selector: "!#myMarker" }
  ),
  startMs
);
```

## Entities

Add dynamic entities to the globe via `addCustomEntity`. All entity types support the `hidden` flag for fade-in animations.

### Point Markers

3D pin with a glowing sphere head and nickel-grey stick, with a label floating above.

```javascript
globe.addCustomEntity(
  {
    type: "point",
    coords: [23.7260, 37.9715],      // [lon, lat]
    color: "#e74c3c",                  // pin head color
    label: "Acropolis",                // text above pin
    iconSize: 32,                      // optional, default 32
  },
  "acropolis",     // entity id
  ["markers"],     // classes
  0,               // birthtime
  true             // hidden (use CesiumAttr to fade in)
);
```

### 3D Models (glTF/GLB)

Place any glTF or GLB model on the globe.

```javascript
globe.addCustomEntity(
  {
    type: "model",
    coords: [23.7260, 37.9710, 0],    // [lon, lat, alt]
    url: "https://example.com/model.glb",
    scale: 50,
    heading: 45,                        // degrees
    pitch: 0,
    roll: 0,
    clampToGround: true,
  },
  "monument",
  ["models"],
  0,
  false
);
```

### Polygons

Highlight geographic areas with colored fill.

```javascript
globe.addCustomEntity(
  {
    type: "polygon",
    coords: [
      [23.7220, 37.9695], [23.7300, 37.9695],
      [23.7300, 37.9735], [23.7220, 37.9735],
    ],
    color: "#e74c3c",         // outline color
    fillColor: "#e74c3c",     // optional, defaults to color
    fillOpacity: 0.3,
    outlineWidth: 2,
  },
  "zone",
  ["zones"],
  0,
  false
);
```

### Polylines

Draw routes and paths on the globe surface.

```javascript
globe.addCustomEntity(
  {
    type: "polyline",          // or "line"
    coords: [
      [23.7230, 37.9690],
      [23.7260, 37.9690],
      [23.7290, 37.9700],
      [23.7320, 37.9740],
    ],
    color: "#f1c40f",
    width: 5,
  },
  "route",
  ["routes"],
  0,
  false
);
```

## Cesium Ion

For terrain and 3D buildings, you need a [Cesium Ion](https://ion.cesium.com/) access token. Without a token, the plugin uses OpenStreetMap tiles on a smooth ellipsoid (no elevation). Get a free token at https://ion.cesium.com/tokens.

## Demo

```bash
npm install
npm start
```

Open http://127.0.0.1:8091

## License

MIT
