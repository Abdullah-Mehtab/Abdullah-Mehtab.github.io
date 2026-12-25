(function () {
  const legacyProjectPath = /^\/Abdullah-Mehtab(?=\/|$)/;
  if (window.location.hostname === "abdullah-mehtab.github.io" && legacyProjectPath.test(window.location.pathname)) {
    const nextPath = window.location.pathname.replace(legacyProjectPath, "") || "/";
    window.location.replace(`${window.location.origin}${nextPath}${window.location.search}${window.location.hash}`);
    return;
  }

  // Where this file was loaded from, so theme-life.js is found from root pages and chapters alike.
  const scriptSource = document.currentScript ? document.currentScript.src : window.location.href;

  const themeOptions = [
    ["professional", "Professional (Dark)"],
    ["forest", "Forest"],
    ["cyber", "Cyber"],
    ["space", "Space"],
    ["ember", "Ember"],
    ["light", "Light mode"],
    ["paper", "Paper"],
    ["cassie", "Cassie"]
  ];

  const cursorOptions = [
    ["spotlight", "Spotlight"],
    ["comet", "Comet Trail"],
    ["sparks", "Sparks"],
    ["ribbon", "Ribbon"],
    ["reticle", "Reticle"],
    ["embers", "Embers"],
    ["plasma", "Plasma Wake"],
    ["ink", "Ink Ripple"],
    ["constellation", "Constellation"],
    ["scanner", "Scanner"],
    ["orbit", "Orbit"],
    ["snow", "Snowfall"],
    ["pulse", "Pulse Rings"],
    ["pencil", "Pencil"],
    ["fireflies", "Fireflies"],
    ["terminal", "Terminal"],
    ["paws", "Paws"],
    ["theme", "Match theme"],
    ["off", "Off"]
  ];

  // The trail "Match theme" uses for each theme.
  const trailForTheme = {
    professional: "constellation",
    forest: "fireflies",
    cyber: "terminal",
    space: "constellation",
    ember: "embers",
    light: "spotlight",
    paper: "pencil",
    cassie: "paws"
  };

  // Themes with a life beyond their colours (things that draw themselves, answer the visitor).
  // That code is in theme-life.js, fetched the first time one of these themes is picked, and
  // never on a film page, where the film is what moves.
  const themesWithLife = new Set(["professional", "paper", "space", "forest", "cyber", "ember", "cassie", "light"]);
  let themeLifeRequested = false;

  function loadThemeLife() {
    if (themeLifeRequested || document.body.classList.contains("film")) return;
    themeLifeRequested = true;
    const script = document.createElement("script");
    script.src = new URL("theme-life.js", scriptSource).href;
    document.body.appendChild(script);
  }

  const motionOptions = [
    ["auto", "Auto"],
    ["full", "Full"],
    ["calm", "Calm"],
    ["off", "Off"]
  ];

  // Whether a chapter's film plays itself after the reader has been idle. On by default; the film pages offer the choice.
  const autoplayOptions = [
    ["on", "On"],
    ["off", "Off"]
  ];

  const storageKeys = {
    theme: "abdullah-portfolio-theme",
    cursor: "abdullah-portfolio-cursor",
    motion: "abdullah-portfolio-motion",
    autoplay: "abdullah-portfolio-autoplay"
  };

  function readStoredValue(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStoredValue(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (_) {
      // Ignore private browsing/storage failures.
    }
  }

  function setActiveNav() {
    const file = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    document.querySelectorAll(".nav-links a, .mobile-nav a").forEach((link) => {
      const href = (link.getAttribute("href") || "").toLowerCase();
      if (href === file) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  function setupMobileNav() {
    const button = document.querySelector("[data-nav-toggle]");
    const menu = document.querySelector("[data-mobile-nav]");
    if (!button || !menu) return;
    button.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      button.setAttribute("aria-expanded", String(isOpen));
    });
  }

  function setupHeaderScroll() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    // Read once per frame, and write only when the answer changes.
    //
    // Reading window.scrollY forces the browser to recalculate layout whenever anything has
    // dirtied style since the last frame. On a page that writes a custom property or two per
    // frame, that is every frame: read on every scroll event, profiling a scripted scroll
    // through the chapter put this function and the layout it forces at about a fifth of all
    // frame time, well above the whole 3D layer.
    let scrolled = null;
    let pending = false;

    function updateHeader() {
      pending = false;
      const past = window.scrollY > 80;
      if (past === scrolled) return;
      scrolled = past;
      header.classList.toggle("is-scrolled", past);
    }

    updateHeader();
    window.addEventListener("scroll", () => {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(updateHeader);
    }, { passive: true });
  }

  function ensureBackdrop() {
    if (document.querySelector(".theme-backdrop")) return;

    const backdrop = document.createElement("div");
    backdrop.className = "theme-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.innerHTML = `
      <span class="theme-layer layer-a"></span>
      <span class="theme-layer layer-b"></span>
      <span class="theme-layer layer-c"></span>
    `;

    const cursorEffects = document.createElement("div");
    cursorEffects.className = "cursor-effects";
    cursorEffects.setAttribute("aria-hidden", "true");
    cursorEffects.innerHTML = '<span class="cursor-reticle"></span>';

    document.body.prepend(backdrop);
    document.body.append(cursorEffects);
  }

  function setupStyleControls() {
    ensureBackdrop();

    const themeSelects = document.querySelectorAll("[data-theme-select]");
    const cursorSelects = document.querySelectorAll("[data-cursor-select]");
    const motionSelects = document.querySelectorAll("[data-motion-select]");
    const autoplaySelects = document.querySelectorAll("[data-autoplay-select]");
    const resetButtons = document.querySelectorAll("[data-style-reset]");
    const styleControls = document.querySelectorAll("[data-style-control]");
    const styleToggles = document.querySelectorAll("[data-style-toggle]");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compactMotionQuery = window.matchMedia("(max-width: 760px)");

    // A saved value that is no longer one of the choices falls back to the default.
    function savedChoice(options, key, fallback) {
      const saved = readStoredValue(key, fallback);
      return options.some(([value]) => value === saved) ? saved : fallback;
    }

    const savedTheme = savedChoice(themeOptions, storageKeys.theme, "professional");
    const savedCursor = savedChoice(cursorOptions, storageKeys.cursor, "constellation");
    const savedMotion = savedChoice(motionOptions, storageKeys.motion, "auto");
    const savedAutoplay = savedChoice(autoplayOptions, storageKeys.autoplay, "on");

    function fillSelect(select, options) {
      if (select.options.length) return;
      options.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.appendChild(option);
      });
    }

    function applyTheme(value) {
      document.body.dataset.theme = value;
      themeSelects.forEach((select) => {
        select.value = value;
      });
      writeStoredValue(storageKeys.theme, value);
      if (document.body.dataset.cursorChoice === "theme") applyCursor("theme");
      if (themesWithLife.has(value)) loadThemeLife();
    }

    // The menu keeps what was picked; data-cursor holds the trail actually drawn, which for
    // "Match theme" depends on the theme.
    function applyCursor(value) {
      document.body.dataset.cursorChoice = value;
      document.body.dataset.cursor = value === "theme" ? trailForTheme[document.body.dataset.theme] || "constellation" : value;
      cursorSelects.forEach((select) => {
        select.value = value;
      });
      writeStoredValue(storageKeys.cursor, value);
    }

    function getEffectiveMotion(value) {
      if (value !== "auto") return value;
      if (motionQuery.matches) return "off";
      return compactMotionQuery.matches ? "calm" : "full";
    }

    function applyMotion(value) {
      document.body.dataset.motionPreference = value;
      document.body.dataset.motion = getEffectiveMotion(value);
      motionSelects.forEach((select) => {
        select.value = value;
      });
      writeStoredValue(storageKeys.motion, value);
    }

    function applyAutoplay(value) {
      document.body.dataset.autoplay = value;
      autoplaySelects.forEach((select) => {
        select.value = value;
      });
      writeStoredValue(storageKeys.autoplay, value);
    }

    themeSelects.forEach((select) => {
      fillSelect(select, themeOptions);
      select.addEventListener("change", () => applyTheme(select.value));
    });

    cursorSelects.forEach((select) => {
      fillSelect(select, cursorOptions);
      select.addEventListener("change", () => applyCursor(select.value));
    });

    motionSelects.forEach((select) => {
      fillSelect(select, motionOptions);
      select.addEventListener("change", () => applyMotion(select.value));
    });

    autoplaySelects.forEach((select) => {
      fillSelect(select, autoplayOptions);
      select.addEventListener("change", () => applyAutoplay(select.value));
    });

    resetButtons.forEach((button) => {
      button.addEventListener("click", () => {
        applyTheme("professional");
        applyCursor("constellation");
        applyMotion("auto");
        applyAutoplay("on");
      });
    });

    const syncAutoMotion = () => {
      const preference = document.body.dataset.motionPreference || "auto";
      if (preference === "auto") applyMotion(preference);
    };

    if (motionQuery.addEventListener) {
      motionQuery.addEventListener("change", syncAutoMotion);
    } else if (motionQuery.addListener) {
      motionQuery.addListener(syncAutoMotion);
    }

    if (compactMotionQuery.addEventListener) {
      compactMotionQuery.addEventListener("change", syncAutoMotion);
    } else if (compactMotionQuery.addListener) {
      compactMotionQuery.addListener(syncAutoMotion);
    }

    styleToggles.forEach((toggle) => {
      toggle.addEventListener("click", () => {
        const control = toggle.closest("[data-style-control]");
        if (!control) return;
        const isOpen = control.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
      });
    });

    document.addEventListener("click", (event) => {
      styleControls.forEach((control) => {
        if (control.contains(event.target)) return;
        control.classList.remove("is-open");
        const toggle = control.querySelector("[data-style-toggle]");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
    });

    applyTheme(savedTheme);
    applyCursor(savedCursor);
    applyMotion(savedMotion);
    applyAutoplay(savedAutoplay);
  }

  function setupFilters() {
    const buttons = document.querySelectorAll("[data-filter]");
    const cards = document.querySelectorAll("[data-categories]");
    const status = document.querySelector("[data-filter-status]");
    if (!buttons.length || !cards.length) return;

    const labels = {
      security: "security projects",
      devops: "DevOps projects",
      fullstack: "FullStack projects",
      ml: "AI/ML projects",
      iot: "IoT projects",
      early: "early and fun projects"
    };

    function applyFilter(filter) {
      let visible = 0;

      buttons.forEach((item) => {
        const isActive = item.dataset.filter === filter;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });

      cards.forEach((card) => {
        const categories = (card.dataset.categories || "").split(/\s+/).filter(Boolean);
        const shouldShow = filter === "all" || categories.includes(filter);
        card.classList.toggle("is-filtered-out", !shouldShow);
        card.setAttribute("aria-hidden", String(!shouldShow));
        if (shouldShow) visible += 1;
      });

      if (status) {
        status.textContent = filter === "all"
          ? `Showing all ${visible} projects.`
          : `Showing ${visible} ${labels[filter] || "projects"}.`;
      }
    }

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        applyFilter(button.dataset.filter || "all");
      });
    });

    applyFilter("all");
  }

  function setupMediaFallbacks() {
    document.querySelectorAll(".work-card > img, .work-shot > img").forEach((image) => {
      image.addEventListener("error", () => {
        const placeholder = document.createElement("div");
        placeholder.className = "work-placeholder";
        placeholder.setAttribute("role", "img");
        placeholder.setAttribute("aria-label", "Project image placeholder");
        placeholder.innerHTML = "<span>Image missing</span><strong>Project details still matter</strong>";
        image.replaceWith(placeholder);
      }, { once: true });
    });
  }

  // The video plays in a dialog centred over the page, not inside the button's own box.
  //
  // Swapped into the box, the player opened wherever the box happened to be: on the Cyber
  // Sentinel page that is the bottom left of a pinned frame, half visible, and once the video
  // ended YouTube's end screen stayed there until the page was reloaded. A modal <dialog> sits
  // in the browser's top layer above everything, makes the page behind it inert, closes on Esc
  // and gives focus back to the button that opened it. Closing removes the player, so nothing
  // carries on playing behind the page, and the video closes the dialog itself when it ends.
  //
  // Knowing that it ended needs YouTube's player API, loaded on the first click and not before,
  // like the player itself. If it does not load, the video still plays in a plain embed and the
  // close button still works; only the closing at the end is lost.
  const YOUTUBE_ENDED = 0;
  let videoDialog = null;
  let youTubeApi = null;

  function loadYouTubeApi() {
    if (youTubeApi) return youTubeApi;
    youTubeApi = new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
        return;
      }
      const before = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof before === "function") before();
        resolve(window.YT);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("The YouTube player API did not load."));
      document.head.appendChild(script);
    }).catch((error) => {
      // Not remembered as failed: a later click tries again.
      youTubeApi = null;
      throw error;
    });
    return youTubeApi;
  }

  function videoDialogElement() {
    if (videoDialog) return videoDialog;
    const dialog = document.createElement("dialog");
    dialog.className = "video-dialog";
    dialog.setAttribute("aria-labelledby", "video-dialog-title");

    const bar = document.createElement("div");
    bar.className = "video-dialog-bar";
    const title = document.createElement("p");
    title.className = "video-dialog-title";
    title.id = "video-dialog-title";
    const close = document.createElement("button");
    close.className = "video-dialog-close";
    close.type = "button";
    close.textContent = "Close";
    close.setAttribute("aria-label", "Close the video");
    bar.append(title, close);

    const frame = document.createElement("div");
    frame.className = "video-dialog-frame";
    dialog.append(bar, frame);

    close.addEventListener("click", () => dialog.close());
    // The backdrop belongs to the dialog element itself, so a click that lands on the dialog
    // and not on anything inside it is a click outside the video.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (dialog.player && typeof dialog.player.destroy === "function") dialog.player.destroy();
      dialog.player = null;
      frame.replaceChildren();
    });

    document.body.appendChild(dialog);
    videoDialog = dialog;
    return dialog;
  }

  function plainEmbed(videoId, label) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    iframe.title = label;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    return iframe;
  }

  function playInDialog(videoId, label) {
    const dialog = videoDialogElement();
    dialog.querySelector(".video-dialog-title").textContent = label;
    const mount = document.createElement("div");
    dialog.querySelector(".video-dialog-frame").replaceChildren(mount);
    dialog.showModal();

    loadYouTubeApi().then((YT) => {
      // Closed before the API arrived: nothing to play into.
      if (!dialog.open || !mount.isConnected) return;
      dialog.player = new YT.Player(mount, {
        videoId,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: (event) => {
            const iframe = event.target.getIframe && event.target.getIframe();
            if (iframe) iframe.title = label;
          },
          onStateChange: (event) => {
            if (event.data === YOUTUBE_ENDED) dialog.close();
          }
        }
      });
    }).catch(() => {
      if (!dialog.open || !mount.isConnected) return;
      mount.replaceWith(plainEmbed(videoId, label));
    });
  }

  function setupLiteVideos() {
    document.querySelectorAll("[data-video-id]").forEach((video) => {
      const button = video.querySelector(".video-play");
      if (!button) return;

      button.addEventListener("click", () => {
        const videoId = String(video.dataset.videoId || "").replace(/[^\w-]/g, "");
        if (!videoId) return;
        playInDialog(videoId, video.dataset.videoTitle || button.getAttribute("aria-label") || "Project video");
      });
    });
  }

  function setupYear() {
    document.querySelectorAll("[data-year]").forEach((node) => {
      node.textContent = String(new Date().getFullYear());
    });
  }

  function setupProofLine() {
    const target = document.querySelector("[data-proof-line]");
    if (!target) return;
    const lines = [
      "Security mindset, builder instincts, and a public trail of projects across domains.",
      "Computer science, offensive security, DevOps, AI/ML, IoT, and practical systems work.",
      "Broad technical range with a preference for work that can be tested, shipped, and explained clearly.",
      "Security thinking, engineering range, and a bias toward work that can survive review."
    ];
    target.textContent = lines[Math.floor(Math.random() * lines.length)];
  }

  function setupReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!targets.length) return;

    if (!("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    // A block shows once 16% of it is on screen. One taller than the window is asked for 16% of the window instead: the CV is a single block
    // about four windows tall, and asked for a share of itself it stays blank until the reader has scrolled, and in a short window for good.
    const enoughIsOnScreen = ({ boundingClientRect: block, intersectionRect: seen, intersectionRatio: share }) =>
      block.height > window.innerHeight ? seen.height >= window.innerHeight * 0.16 : share >= 0.16;

    // Asked at every hundredth of a block up to 16, because a tall block has filled its part of the window long before the last of them.
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!enoughIsOnScreen(entry)) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: Array.from({ length: 17 }, (_, i) => i / 100) });

    targets.forEach((target, index) => {
      target.style.transitionDelay = `${(index % 6) * 55}ms`;
      observer.observe(target);
    });
  }

  function setupCounters() {
    const counters = document.querySelectorAll("[data-count]");
    if (!counters.length) return;

    function animateCounter(counter) {
      const target = Number(counter.dataset.count || 0);
      const start = performance.now();
      const duration = 850;

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        counter.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    if (!("IntersectionObserver" in window)) {
      counters.forEach(animateCounter);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    counters.forEach((counter) => observer.observe(counter));
  }

  function setupPointerEffects() {
    let raf = 0;
    let lastTrail = 0;
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight * 0.25;
    const effects = document.querySelector(".cursor-effects");

    function updatePointer() {
      raf = 0;
      document.documentElement.style.setProperty("--mouse-x", `${pointerX}px`);
      document.documentElement.style.setProperty("--mouse-y", `${pointerY}px`);
    }

    const noTrailModes = new Set(["spotlight", "reticle", "off"]);
    const jitterByMode = {
      sparks: 28,
      embers: 28,
      constellation: 22,
      snow: 44,
      fireflies: 46
    };
    const delayByMode = {
      fireflies: 90,
      terminal: 60,
      paws: 120,
      ribbon: 16,
      plasma: 18,
      scanner: 22,
      orbit: 26,
      pulse: 30,
      constellation: 32,
      snow: 42
    };
    const lifespanByMode = {
      scanner: 680,
      ribbon: 780,
      comet: 850,
      sparks: 900,
      pulse: 940,
      ink: 980,
      plasma: 1050,
      orbit: 1080,
      embers: 1150,
      constellation: 1220,
      snow: 1450,
      fireflies: 2200,
      terminal: 900,
      paws: 1300
    };

    let lastPaw = null;
    let pawStep = 0;

    function createTrailPoint(x, y, mode) {
      if (!effects || noTrailModes.has(mode)) return;

      const point = document.createElement("span");
      point.className = "cursor-point";

      const jitter = jitterByMode[mode] || 0;
      if (jitter) {
        x += (Math.random() - 0.5) * jitter;
        y += (Math.random() - 0.5) * jitter;
      }

      if (mode === "orbit") {
        point.innerHTML = "<span></span><span></span>";
      }

      // Each firefly wanders off its own way while it blinks out.
      if (mode === "fireflies") {
        point.style.setProperty("--firefly-x", `${Math.round((Math.random() - 0.5) * 50)}px`);
        point.style.setProperty("--firefly-y", `${Math.round(-10 - Math.random() * 30)}px`);
      }

      // The terminal cursor moves in whole character cells, as on a screen of text.
      if (mode === "terminal") {
        x = Math.round(x / 10) * 10;
        y = Math.round(y / 18) * 18;
      }

      // Paw prints point the way the pointer went, left and right feet in turn.
      if (mode === "paws") {
        const angle = lastPaw ? Math.atan2(y - lastPaw.y, x - lastPaw.x) : -Math.PI / 2;
        const side = (pawStep += 1) % 2 ? 1 : -1;
        lastPaw = { x, y };
        x += Math.cos(angle + Math.PI / 2) * 5 * side;
        y += Math.sin(angle + Math.PI / 2) * 5 * side;
        point.style.setProperty("--paw-turn", `${Math.round((angle * 180) / Math.PI + 90)}deg`);
      }

      point.style.left = `${x}px`;
      point.style.top = `${y}px`;
      point.style.setProperty("--cursor-rotate", `${Math.round(Math.random() * 360)}deg`);
      point.style.setProperty("--cursor-scale", (0.72 + Math.random() * 0.58).toFixed(2));
      effects.appendChild(point);

      window.setTimeout(() => point.remove(), lifespanByMode[mode] || 850);
    }

    // Pencil: one continuous graphite line behind the cursor, fading out within a second. A line
    // cannot be made of separate dots, so it is drawn on a canvas made the first time it is used.
    // It takes the theme's edge colour: graphite on Paper, a pale line on the dark themes.
    const pencilLife = 800;
    const pencilPoints = [];
    let pencil = null;
    let pencilFrame = 0;

    function sizePencil() {
      const ratio = window.devicePixelRatio || 1;
      pencil.canvas.width = window.innerWidth * ratio;
      pencil.canvas.height = window.innerHeight * ratio;
      pencil.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function drawPencil() {
      const now = performance.now();
      while (pencilPoints.length && now - pencilPoints[0].t > pencilLife) pencilPoints.shift();
      const context = pencil.context;
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      context.lineCap = "round";
      for (let i = 1; i < pencilPoints.length; i += 1) {
        const strength = 1 - (now - pencilPoints[i].t) / pencilLife;
        context.strokeStyle = `rgba(${pencil.rgb}, ${(0.55 * strength).toFixed(3)})`;
        context.lineWidth = 1.2 + strength * 0.8;
        context.beginPath();
        context.moveTo(pencilPoints[i - 1].x, pencilPoints[i - 1].y);
        context.lineTo(pencilPoints[i].x, pencilPoints[i].y);
        context.stroke();
      }
      pencilFrame = pencilPoints.length ? requestAnimationFrame(drawPencil) : 0;
    }

    function addPencilPoint(x, y) {
      if (!effects) return;
      if (!pencil) {
        const canvas = document.createElement("canvas");
        canvas.className = "cursor-pencil";
        effects.appendChild(canvas);
        pencil = { canvas, context: canvas.getContext("2d"), rgb: "" };
        sizePencil();
        window.addEventListener("resize", sizePencil);
      }
      if (!pencilFrame) pencil.rgb = getComputedStyle(document.body).getPropertyValue("--edge-rgb").trim() || "70, 66, 62";
      pencilPoints.push({ x: x + (Math.random() - 0.5) * 0.8, y: y + (Math.random() - 0.5) * 0.8, t: performance.now() });
      if (!pencilFrame) pencilFrame = requestAnimationFrame(drawPencil);
    }

    window.addEventListener("pointermove", (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!raf) raf = requestAnimationFrame(updatePointer);

      const now = performance.now();
      const mode = document.body.dataset.cursor || "spotlight";
      const motion = document.body.dataset.motion || "full";
      if (motion === "off") return;
      if (mode === "pencil") {
        addPencilPoint(pointerX, pointerY);
        return;
      }

      const delayMultiplier = motion === "calm" ? 2.6 : 1;
      const delay = (delayByMode[mode] || 34) * delayMultiplier;
      if (now - lastTrail > delay) {
        lastTrail = now;
        createTrailPoint(pointerX, pointerY, mode);
      }
    }, { passive: true });
  }

  function setupTiltCards() {
    const cards = document.querySelectorAll(".profile-panel, .panel, .work-card, .service-card, .skill-item, .stat-card, .todo-column, .download-card, .timeline-card");
    cards.forEach((card) => {
      card.classList.add("kinetic-card");

      card.addEventListener("pointermove", (event) => {
        const motion = document.body.dataset.motion || "full";
        if (motion === "off") return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        const strength = motion === "calm" ? 0.42 : 1;
        card.classList.add("is-tilting");
        card.style.setProperty("--tilt-x", `${(-y * 5 * strength).toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${(x * 7 * strength).toFixed(2)}deg`);
        card.style.setProperty("--lift", motion === "calm" ? "-1px" : "-2px");
      }, { passive: true });

      card.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
        card.style.removeProperty("--lift");
      });
    });
  }

  function setupTimelineCarousel() {
    const track = document.querySelector("[data-timeline-track]");
    const previous = document.querySelector("[data-timeline-prev]");
    const next = document.querySelector("[data-timeline-next]");
    if (!track || !previous || !next) return;

    function scrollByCard(direction) {
      const firstCard = track.querySelector(".timeline-item");
      const distance = firstCard ? firstCard.getBoundingClientRect().width + 18 : 380;
      track.scrollBy({ left: direction * distance, behavior: "smooth" });
    }

    previous.addEventListener("click", () => scrollByCard(-1));
    next.addEventListener("click", () => scrollByCard(1));
  }

  function setupOffscreenAnimationPauses() {
    const animatedBlocks = document.querySelectorAll(".loop-wrapper");
    if (!animatedBlocks.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-animation-paused", !entry.isIntersecting);
      });
    }, { rootMargin: "140px 0px", threshold: 0 });

    animatedBlocks.forEach((block) => {
      block.classList.add("is-animation-paused");
      observer.observe(block);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setActiveNav();
    setupMobileNav();
    setupHeaderScroll();
    setupStyleControls();
    setupFilters();
    setupMediaFallbacks();
    setupLiteVideos();
    setupYear();
    setupProofLine();
    setupReveal();
    setupCounters();
    setupPointerEffects();
    setupTiltCards();
    setupTimelineCarousel();
    setupOffscreenAnimationPauses();
  });
})();
