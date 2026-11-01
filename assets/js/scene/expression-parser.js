// ABOUTME: Wires the Expression Parser Compiler page's sets onto the shared film engine.
// ABOUTME: This is the whole of the page's 3D layer: a canvas, the set imports, and a list.
//
// A page's 3D layer is a copy of the first page's wiring with its set imports changed and a canvas on the page. It never means
// editing the engine.

const canvas = document.getElementById("chapter-scene");

// The capability check happens before the imports, so a reader whose browser cannot run the scene never downloads it. See the
// first page's wiring for the measurement behind this.
if (canvas && canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" })) {
  Promise.all([
    import("./engine.js"),
    import("./expression-parser/01-train.js"),
    import("./expression-parser/02-routes.js"),
    import("./expression-parser/03-siding.js"),
    import("./expression-parser/04-departure.js"),
    // The sets paint characters into canvases once, when they are built, so the faces have to be loaded first or the paint falls
    // back to a system font for good.
    document.fonts.load("600 46px 'IBM Plex Mono'"),
    // The plates' second lines are this weight.
    document.fonts.load("400 30px 'IBM Plex Mono'"),
    document.fonts.load("600 46px Archivo")
  ]).then(([{ mountFilm }, { buildTrain }, { buildRoutes }, { buildSiding }, { buildDeparture }]) => {
    const film = mountFilm({
      canvas,
      // The first chapter's log rows and streaks are that chapter's travel matter and mean nothing here.
      stage: { logRows: false, streaks: 0, offsets: [62, 54, 78, 74] },
      buildStations: (palette) => [
        buildTrain(palette),
        buildRoutes(palette),
        buildSiding(palette),
        buildDeparture(palette)
      ]
    });

    // A measurement seam, off unless asked for by hand: ?scene-debug publishes the scene for the audit tooling.
    if (film && location.search.includes("scene-debug")) window.chapterFilm = film;
  }).catch((error) => {
    // Said in the console, so a failure is not mistaken for a page that simply has no scene.
    console.error("The 3D scene for this page could not start:", error);
  });
}
