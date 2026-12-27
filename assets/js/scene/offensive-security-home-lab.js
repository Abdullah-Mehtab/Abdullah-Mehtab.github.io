// ABOUTME: Wires the Offensive Security Home Lab page's four acts onto the shared film engine.
// ABOUTME: This is the whole of the page's 3D layer: a canvas, the models that stand on the desk, the acts, and the stage that they share.

const canvas = document.getElementById("chapter-scene");

// Asked before anything is imported: a browser without WebGL2 reads the page as it stands and fetches none of the scene. The engine asks
// again and is handed the same context.
if (canvas && canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" })) {
  Promise.all([
    import("./engine.js"),
    import("./offensive-security-home-lab/stage.js"),
    import("./offensive-security-home-lab/01-desk.js"),
    import("./offensive-security-home-lab/02-network.js"),
    import("./offensive-security-home-lab/03-method.js"),
    import("./offensive-security-home-lab/04-detection.js"),
    import("../../vendor/three/addons/loaders/GLTFLoader.js"),
    import("../../vendor/three/addons/libs/meshopt_decoder.module.js"),
    // What is written on the houses is painted into pictures once, so its letters have to be here first. A face that does not arrive,
    // because a visitor's blocker stops web fonts for one, stops nothing.
    ...["400 16px 'IBM Plex Mono'", "600 16px 'IBM Plex Mono'", "600 46px Archivo"].map((face) => document.fonts.load(face).catch(() => []))
  ]).then(async ([{ mountFilm }, { buildStage }, { buildOverview }, { buildNetwork }, { buildMethod }, { buildDetection }, { GLTFLoader }, { MeshoptDecoder }]) => {
    // The desk's models are loaded once, before the engine starts, because it builds every act at once and again on a theme change; the
    // stage clones them each time. If one fails to load, the scene does not start and the page stays as it is, which can be read.
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const folder = new URL("../../models/offensive-security-home-lab/", import.meta.url);
    const names = ["keyboard", "mouse", "monitor", "laptop"];
    const loaded = await Promise.all(names.map((name) => loader.loadAsync(new URL(name + ".glb", folder).href)));
    const stage = buildStage(Object.fromEntries(names.map((name, i) => [name, loaded[i]])));
    const film = mountFilm({
      canvas,
      stage: {
        lit: true,
        between: () => stage.between(),
        fog: 0.0012, flightFog: 0.001,
        // The first chapter's rows of a log and its streaks, which mean nothing here.
        logRows: false, streaks: 0,
        // The last act's list of tools is words too, and so is the row of the first act's button, between two blocks of words. Both are kept
        // clear like the rest.
        alsoWords: "main .act .tag-list, main .act .hero-actions"
      },
      buildStations: (palette) => {
        stage.dress(palette);
        return [buildOverview(stage), buildNetwork(stage), buildMethod(stage), buildDetection(stage)];
      }
    });

    // With ?scene-debug in the address the page's checks can reach the scene.
    if (film && location.search.includes("scene-debug")) window.chapterFilm = film;
  }).catch((error) => {
    console.error("The 3D scene for this chapter could not start:", error);
  });
}
