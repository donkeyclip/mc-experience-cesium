import Clip from "./CesiumClip";
import FlyTo from "./FlyTo";
import FlyAlongPath from "./FlyAlongPath";
import Orbit from "./Orbit";
import SetTime from "./SetTime";
import CesiumAttr from "./CesiumAttr";
import packageJSON from "../package.json";

export default {
  npm_name: packageJSON.name,
  version: packageJSON.version,
  incidents: [
    {
      exportable: FlyTo,
      name: "FlyTo",
      attributesValidationRules: {
        animatedAttrs: {
          type: "object",
          props: {
            flyTo: {
              type: "object",
              props: {
                lon: { type: "number" },
                lat: { type: "number" },
                alt: { type: "number", optional: true },
                heading: { type: "number", optional: true },
                pitch: { type: "number", optional: true },
                roll: { type: "number", optional: true },
              },
            },
          },
        },
      },
    },
    {
      exportable: FlyAlongPath,
      name: "FlyAlongPath",
      attributesValidationRules: {
        animatedAttrs: {
          type: "object",
          props: {
            flyAlongPath: {
              type: "object",
              props: {
                waypoints: {
                  type: "array",
                  items: { type: "array", items: "number", min: 3, max: 6 },
                },
              },
            },
          },
        },
      },
    },
    {
      exportable: Orbit,
      name: "Orbit",
      attributesValidationRules: {
        animatedAttrs: {
          type: "object",
          props: {
            orbit: {
              type: "object",
              props: {
                lon: { type: "number" },
                lat: { type: "number" },
                centerAlt: { type: "number", optional: true },
                distance: { type: "number", optional: true },
                pitch: { type: "number", optional: true },
                startHeading: { type: "number", optional: true },
                revolutions: { type: "number", optional: true },
              },
            },
          },
        },
      },
    },
    {
      exportable: SetTime,
      name: "SetTime",
      attributesValidationRules: {
        animatedAttrs: {
          type: "object",
          props: {
            setTime: {
              type: "object",
              props: {
                from: { type: "string", optional: true },
                to: { type: "string", optional: true },
                fromHour: { type: "number", optional: true },
                toHour: { type: "number", optional: true },
              },
            },
          },
        },
      },
    },
    {
      exportable: CesiumAttr,
      name: "CesiumAttr",
    },
  ],
  compositeAttributes: {
    flyTo: ["lon", "lat", "alt", "heading", "pitch", "roll"],
    flyAlongPath: ["waypoints"],
    orbit: ["lon", "lat", "centerAlt", "distance", "pitch", "startHeading", "revolutions"],
    setTime: ["from", "to", "fromHour", "toHour"],
  },
  Clip,
};
