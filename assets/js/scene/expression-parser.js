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
    import("./expression-parser/yard.js"),
    import("./expression-parser/01-arrival.js"),
    import("./expression-parser/02-junction.js"),
    import("./expression-parser/03-siding.js"),
    import("./expression-parser/04-departure.js"),
    // The sets paint characters into canvases once, when they are built, so the faces have to be loaded first or the paint falls
    // back to a system font for good. The plates' second lines are the lighter one. A face that does not arrive, because a visitor's
    // blocker stops web fonts for one, stops nothing.
    ...["600 46px 'IBM Plex Mono'", "400 30px 'IBM Plex Mono'", "600 46px Archivo"].map((face) => document.fonts.load(face).catch(() => []))
  ]).then(([{ mountFilm }, { lineBetweenYards }, { buildArrival }, { buildJunction }, { buildSiding }, { buildDeparture }]) => {
    const film = mountFilm({
      canvas,
      // Drawn lit, and what lies between its yards is the line itself. The first chapter's log rows and streaks mean nothing here.
      stage: { logRows: false, streaks: 0, lit: true, between: lineBetweenYards, flightFog: 0.0012, roomLift: [0.022, 0.034, 0.014, 0.05], offsets: [60, -168, -384, -665], lifts: [-12.5, -12.5, -12.5, -12.5] },
      buildStations: (palette) => [
        buildArrival(palette),
        buildJunction(palette),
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
