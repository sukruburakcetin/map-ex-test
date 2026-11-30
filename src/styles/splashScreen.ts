const splashScenes = ["istanbul", "new-york", "paris", "lisbon", "tokyo", "cape-town"] as const;
const splashSceneKey = "mapillary-splash-scene-v2";
let previousScene = -1;

/** Only resolve the chosen asset. The other scenes never enter the startup request path. */
export function nextSplashScene(folderUrl: string | undefined, baseUrl: string, storage?: Pick<Storage, "getItem" | "setItem">): string | undefined {
  if (!folderUrl?.trim()) return;
  try {
    const folder = new URL(folderUrl.trim().replace(/\/?$/, "/"), baseUrl);
    if (!["http:", "https:"].includes(folder.protocol) || folder.username || folder.password || folder.search || folder.hash) return;
    let last = previousScene;
    try {
      const saved = storage?.getItem(splashSceneKey);
      const index = saved == null ? -1 : Number(saved);
      if (saved?.trim() && Number.isInteger(index) && index >= 0 && index < splashScenes.length) last = index;
    } catch { /* Keep the in-page rotation if storage is unavailable. */ }
    previousScene = (last + 1) % splashScenes.length;
    try { storage?.setItem(splashSceneKey, String(previousScene)); } catch { /* Storage may be blocked in an embed. */ }
    const scene = splashScenes[previousScene];
    const version = scene === "lisbon" ? "daylight-2" : "daylight";
    return new URL(`dist/runtime/assets/street-intro/${scene}.webp?v=${version}`, folder).href;
  } catch {
    return;
  }
}

export function getSplashOverlayStyle(filtersLoaded: boolean) {
  return { position: "absolute", inset: 0, zIndex: 999999999, display: "grid",
    overflow: "hidden", containerType: "size", background: "#0b1815", opacity: filtersLoaded ? 0 : 1,
    pointerEvents: filtersLoaded ? "none" : "auto", transition: "opacity 220ms ease" } as const;
}

export const splashAnimationCss = `
@keyframes mly-intro-camera { from { transform: scale(1); } to { transform: scale(1.02); } }
@keyframes mly-intro-loading { to { transform: rotate(360deg); } }
.mly-intro-layout {
  position: relative; isolation: isolate; display: grid; grid-template-rows: auto 1fr;
  width: 100%; height: 100%; min-width: 0; box-sizing: border-box; overflow: hidden;
  padding: clamp(15px, 6cqw, 54px); color: #f5f7f4;
  font-family: "Segoe UI", system-ui, sans-serif; text-shadow: 0 1px 5px #081611d9;
}
.mly-intro-scene, .mly-intro-layout::after { position: absolute; inset: 0; pointer-events: none; }
.mly-intro-scene {
  z-index: -2; background: #173128 58% 48% / cover no-repeat;
  transform-origin: 58% 48%; animation: mly-intro-camera 2.8s ease-out both;
}
.mly-intro-layout::after {
  content: ""; z-index: -1;
  background: linear-gradient(90deg, #081611cc 0%, #08161180 20%, transparent 62%),
    linear-gradient(0deg, #081611de 0%, #08161152 25%, transparent 60%);
}
.mly-intro[dir="rtl"] .mly-intro-layout::after {
  background: linear-gradient(270deg, #081611cc 0%, #08161180 20%, transparent 62%),
    linear-gradient(0deg, #081611de 0%, #08161152 25%, transparent 60%);
}
.mly-intro-brand { display: flex; align-items: center; gap: 10px; min-width: 0; font-size: clamp(12px, 2.7cqw, 18px); font-weight: 650; }
.mly-intro-brand img { flex: none; display: block; width: clamp(25px, 6cqw, 42px); height: auto; border-radius: 9px; box-shadow: 0 0 0 1px #8ce7b559, 0 5px 18px #07170f9c; }
.mly-intro-copy { align-self: end; min-width: 0; }
.mly-intro-copy h2 { max-width: 12ch; margin: 0 0 clamp(8px, 2cqh, 18px); color: inherit; font-size: clamp(24px, 7.7cqw, 68px); font-weight: 720; line-height: 1.01; letter-spacing: -.045em; overflow-wrap: anywhere; text-wrap: balance; }
.mly-intro-status { display: flex; align-items: center; gap: 7px; min-width: 0; color: #d0e5d7; font-size: clamp(10px, 2cqw, 13px); line-height: 1.4; }
.mly-intro-loading { flex: none; width: 7px; height: 7px; border: 1px solid #97e9bb; border-inline-end-color: transparent; border-radius: 50%; animation: mly-intro-loading 1s linear infinite; }
@container (max-width: 450px) {
  .mly-intro-scene { background-position: 58% center; }
  .mly-intro-layout::after, .mly-intro[dir="rtl"] .mly-intro-layout::after {
    background: linear-gradient(180deg, #081611ad 0%, transparent 30%, transparent 48%, #081611e8 100%);
  }
}
@container (max-height: 205px) {
  .mly-intro-layout { padding: 10px 13px; }
  .mly-intro-copy h2 { font-size: clamp(19px, 6cqw, 32px); margin-bottom: 5px; }
}
@media (prefers-reduced-motion: reduce) {
  .mly-intro-scene, .mly-intro-loading { animation: none; }
  .mly-intro { transition: none !important; }
}
`;
