// World size of the scene the camera moves around (px at scale 1).
// Background image stretched across the whole scene; SCENE_H keeps its aspect ratio (744×419).
export const SCENE_BG = "/image.png";
export const SCENE_W = 2600;
export const SCENE_H = Math.round((SCENE_W * 419) / 744);

// Place things using pixel coordinates read straight off the 744×419 background image.
export const fromImage = (ix: number, iy: number) => ({
  x: Math.round((ix * SCENE_W) / 744),
  y: Math.round((iy * SCENE_H) / 419),
});

// Size of each media frame in world px. Kept small so the overview feels
// like a map and zooming in to a stop is a real change in scale.
export const FRAME_W = 200;
export const FRAME_H = 138;

export type Media =
  | { kind: "image"; src: string; fit?: "cover" | "contain"; position?: string }
  | { kind: "video"; src: string }
  | { kind: "none" }; // no picture: the section is a single text card

export type SceneItem = {
  id: string;
  x: number;
  y: number;
  name: string;
  media: Media;
};

// Photos/videos get a framed box; logos (contain) and empty media sit straight on the map.
export const isBoxless = (m: Media) =>
  m.kind === "none" || (m.kind === "image" && m.fit === "contain");
