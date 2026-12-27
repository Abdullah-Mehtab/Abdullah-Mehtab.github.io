// ABOUTME: Wires the Linear Regression in Assembly page's scenes onto the shared film engine.
// ABOUTME: This is the whole of the page's 3D layer: a canvas, the program's own text that the film is printed from, the imports, and a list.
//
// A page's 3D layer is a copy of the first page's wiring with its set imports changed and a canvas on the page. It never means
// editing the engine.

const canvas = document.getElementById("chapter-scene");

// The capability check happens before the imports, so a reader whose browser cannot run the scene never downloads it. See the
// first page's wiring for the measurement behind this.
if (canvas && canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" })) {
  Promise.all([
    import("./engine.js"),
    import("./linear-regression-assembly/stage.js"),
    import("./linear-regression-assembly/01-program.js"),
    import("./linear-regression-assembly/02-reading.js"),
    import("./linear-regression-assembly/03-fitting.js"),
    import("./linear-regression-assembly/04-testing.js"),
    // The scenes print the program's real text: a copy of the published program, served from this site rather than from GitHub.
    fetch(new URL("../../data/linear-regression-assembly/program.asm", import.meta.url)).then((response) => {
      if (!response.ok) throw new Error("program.asm: " + response.status);
      return response.text();
    }),
    // The scenes paint words into canvases once, when they are built, so the faces have to be loaded first or the paint falls back
    // to a system font for good. A face that does not arrive, because a visitor's blocker stops web fonts for one, stops nothing.
    ...["400 16px 'IBM Plex Mono'", "600 16px 'IBM Plex Mono'", "600 46px Archivo"].map((face) => document.fonts.load(face).catch(() => []))
  ]).then(([{ mountFilm }, { buildStage }, { buildProgram }, { buildReading }, { buildFitting }, { buildTesting }, program]) => {
    const stage = buildStage(program);
    const film = mountFilm({
      canvas,
      stage: {
        lit: true,
        between: stage.between,
        // The far end of the program's sheet is a thousand units off, and is meant to be seen going there.
        fog: 0.0016,
        flightFog: 0.0013,
        // The engine's loose lines and its row of ticks in the distance would be more print beside a wall of it.
        logRows: false,
        streaks: 0,
        alsoWords: "main .act .tag-list"
      },
      buildStations: (palette) => {
        stage.dress(palette);
        return [buildProgram(stage), buildReading(stage), buildFitting(stage), buildTesting(stage)];
      }
    });

    // A measurement seam, off unless asked for by hand: ?scene-debug publishes the scene for the audit tooling.
    if (film && location.search.includes("scene-debug")) window.chapterFilm = film;
  }).catch((error) => {
    // Said in the console, so a failure is not mistaken for a page that simply has no scene.
    console.error("The 3D scene for this page could not start:", error);
  });
}
