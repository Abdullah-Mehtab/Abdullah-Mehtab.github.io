// ABOUTME: Renders the /play HUD, map, menu, panels, prompts, and notifications.
// ABOUTME: Keeps portfolio interactions available while the world stays drive-first.
import { MAP_PADDING, roadPaths, WORLD_HALF_SIZE, worldZones } from '../world/worldData.js';

export class UI {
  constructor({ game, achievements, audio }) {
    this.game = game;
    this.achievements = achievements;
    this.audio = audio;
    this.projectIndex = 0;
    this.activeTab = 'options';
    this.mapState = { scale: 1.1, x: 0, y: 0, dragging: false, lastX: 0, lastY: 0 };
    this.lastNotification = { message: '', time: 0 };
    this.refs = {
      loading: document.getElementById('loading'),
      titleScreen: document.getElementById('title-screen'),
      startButton: document.getElementById('start-button'),
      zoneReadout: document.getElementById('zone-readout'),
      speedReadout: document.getElementById('speed-readout'),
      prompt: document.getElementById('interaction-prompt'),
      promptTitle: document.getElementById('prompt-title'),
      promptAction: document.getElementById('prompt-action'),
      promptLinks: document.getElementById('prompt-links'),
      circuitStatus: document.getElementById('circuit-status'),
      circuitProgress: document.getElementById('circuit-progress'),
      circuitTime: document.getElementById('circuit-time'),
      circuitBest: document.getElementById('circuit-best'),
      panel: document.getElementById('panel'),
      panelTitle: document.getElementById('panel-title'),
      panelBody: document.getElementById('panel-body'),
      panelActions: document.getElementById('panel-actions'),
      panelClose: document.getElementById('panel-close'),
      menu: document.getElementById('menu'),
      menuButton: document.getElementById('menu-button'),
      menuClose: document.getElementById('menu-close'),
      menuContent: document.getElementById('menu-content'),
      mapModal: document.getElementById('map-modal'),
      mapButton: document.getElementById('map-button'),
      mapClose: document.getElementById('map-close'),
      worldMap: document.getElementById('world-map'),
      worldMapLayer: document.getElementById('world-map-layer'),
      mapZoomIn: document.getElementById('map-zoom-in'),
      mapZoomOut: document.getElementById('map-zoom-out'),
      mapReset: document.getElementById('map-reset'),
      mapStatus: document.getElementById('map-status'),
      minimap: document.getElementById('minimap'),
      minimapWorld: document.getElementById('minimap-world'),
      notifications: document.getElementById('notifications'),
      soundButton: document.getElementById('sound-button')
    };
    this.setup();
  }

  setup() {
    this.refs.startButton.addEventListener('click', () => this.game.startDriving());
    this.refs.panelClose.addEventListener('click', () => this.closePanel());
    this.refs.menuButton.addEventListener('click', () => this.toggleMenu());
    this.refs.menuClose.addEventListener('click', () => this.closeMenu());
    this.refs.mapButton.addEventListener('click', () => this.toggleMap());
    this.refs.mapClose.addEventListener('click', () => this.closeMap());
    this.refs.mapZoomIn.addEventListener('click', () => this.zoomMap(0.22));
    this.refs.mapZoomOut.addEventListener('click', () => this.zoomMap(-0.22));
    this.refs.mapReset.addEventListener('click', () => this.resetMapView());
    this.setupMapDrag();
    this.refs.soundButton.addEventListener('click', () => {
      this.audio.resume();
      const muted = this.audio.toggleMute();
      this.refs.soundButton.textContent = muted ? 'Muted' : 'Sound';
      this.notify(muted ? 'Sound muted' : 'Sound enabled');
    });

    document.querySelectorAll('.menu-tabs button').forEach((button) => {
      button.addEventListener('click', () => {
        this.activeTab = button.dataset.tab;
        this.renderMenu();
      });
    });

    this.achievements.onUnlock = (achievement) => {
      this.notify(`Achievement unlocked: ${achievement.title}`);
    };

    this.renderMap();
    this.renderMinimap();
    this.renderMenu();
  }

  markLoaded() {
    this.refs.loading.classList.add('is-hidden');
  }

  hideTitle() {
    this.refs.titleScreen.hidden = true;
    document.body.classList.add('is-driving');
  }

  // The card that comes up by itself at a stop: its name and its links, ready to click, with no key to find
  // first and without stopping the car. A stop with more to show says which key shows it.
  showPrompt(zone) {
    if (!zone || this.isPanelOpen()) {
      this.refs.prompt.hidden = true;
      return;
    }
    if (this.refs.prompt.dataset.zoneId !== zone.id) {
      this.refs.prompt.dataset.zoneId = zone.id;
      this.refs.prompt.style.setProperty('--zone-color', zone.color || '#7cffb2');
      this.refs.promptTitle.textContent = zone.name;
      clear(this.refs.promptLinks);
      for (const action of zone.actions || []) this.refs.promptLinks.append(linkFor(action));
      this.refs.promptLinks.hidden = !zone.actions?.length;
    }
    const more = moreAtStop(zone, this.game);
    this.refs.promptAction.textContent = more;
    this.refs.promptAction.hidden = !more;
    this.refs.prompt.hidden = false;
  }

  hasMore(zone) {
    return Boolean(moreAtStop(zone, this.game));
  }

  hidePrompt() {
    this.refs.prompt.hidden = true;
  }

  openZone(zone) {
    this.audio.click();
    this.achievements.visitZone(zone);
    if (zone.id === 'security') this.achievements.unlock('security_scan');
    this.game.recordZoneVisit(zone);
    if (zone.startsCircuit) {
      this.game.startCircuit();
    }
    if (zone.projectGallery) {
      this.openProjectGallery(zone);
      return;
    }

    this.preparePanel(zone, zone.startsCircuit ? 'circuit' : 'terminal');
    for (const block of this.game.getZoneBlocks(zone)) {
      if (block.heading) {
        const heading = document.createElement('h3');
        heading.textContent = block.heading;
        this.refs.panelBody.append(heading);
      }
      if (block.note) {
        const note = document.createElement('p');
        note.className = 'panel-note';
        note.textContent = block.note;
        this.refs.panelBody.append(note);
      }
      for (const line of block.lines) {
        const p = document.createElement('p');
        p.textContent = line;
        this.refs.panelBody.append(p);
      }
    }
    if (zone.potatoFarm) {
      const counter = document.createElement('p');
      counter.className = 'panel-muted';
      counter.textContent = `Farm counter: ${this.game.analytics?.potatoCountLabel || '--'}`;
      this.refs.panelBody.append(counter);
      const summon = button('Summon Potato', () => this.game.summonPotato());
      this.refs.panelActions.append(summon);
    }
    this.addActions(zone.actions || []);
    this.showPanel();
  }

  openProjectGallery(zone) {
    this.preparePanel(zone, 'gallery');

    const projects = this.game.content.projects;
    if (!projects.length) {
      const lost = document.createElement('p');
      lost.textContent = 'The projects could not be loaded. They are on the projects page.';
      this.refs.panelBody.append(lost);
      this.addActions(zone.actions || []);
      this.showPanel();
      return;
    }
    const current = projects[this.projectIndex % projects.length];
    const index = document.createElement('span');
    index.className = 'project-counter';
    index.textContent = `${this.projectIndex + 1} / ${projects.length}`;
    const title = document.createElement('h3');
    title.textContent = current.title;
    this.refs.panelBody.append(index, title);
    for (const text of [current.meta, current.text]) {
      if (!text) continue;
      const line = document.createElement('p');
      line.textContent = text;
      this.refs.panelBody.append(line);
    }

    const previous = button('Previous', () => {
      this.projectIndex = (this.projectIndex - 1 + projects.length) % projects.length;
      this.openProjectGallery(zone);
    });
    const next = button('Next', () => {
      this.projectIndex = (this.projectIndex + 1) % projects.length;
      this.openProjectGallery(zone);
    });
    this.refs.panelActions.append(previous, next);
    if (current.href) this.addActions([{ label: `Open ${current.title}`, href: current.href }]);
    this.addActions(zone.actions || []);
    this.showPanel();
  }

  // A panel opens at its top, wherever the last one was scrolled to. A hidden box cannot be scrolled, so this comes
  // after it is shown.
  showPanel() {
    this.refs.panel.hidden = false;
    this.refs.panelBody.scrollTop = 0;
  }

  preparePanel(zone, mode) {
    this.refs.panel.dataset.zoneId = zone.id;
    this.refs.panel.dataset.panelMode = mode;
    this.refs.panel.style.setProperty('--zone-color', zone.color || '#68d8ff');
    this.refs.panelTitle.textContent = zone.name;
    clear(this.refs.panelBody);
    clear(this.refs.panelActions);
  }

  addActions(actions) {
    for (const action of actions) this.refs.panelActions.append(linkFor(action));
  }

  closePanel() {
    this.refs.panel.hidden = true;
  }

  // A stop's panel belongs to that stop: driving away from it closes it.
  closePanelAwayFrom(activeZone) {
    if (!this.refs.panel.hidden && this.refs.panel.dataset.zoneId !== activeZone?.id) this.closePanel();
  }

  // The menu and the map take over the screen, so the car waits for them. A stop's panel does not.
  isBlocking() {
    return !this.refs.menu.hidden || !this.refs.mapModal.hidden;
  }

  isPanelOpen() {
    return !this.refs.panel.hidden || !this.refs.menu.hidden || !this.refs.mapModal.hidden;
  }

  toggleMenu() {
    if (this.refs.menu.hidden) this.openMenu();
    else this.closeMenu();
  }

  openMenu() {
    this.audio.click();
    this.refs.menu.hidden = false;
    this.renderMenu();
  }

  closeMenu() {
    this.refs.menu.hidden = true;
  }

  toggleMap() {
    if (this.refs.mapModal.hidden) this.openMap();
    else this.closeMap();
  }

  openMap() {
    this.audio.click(620);
    this.refs.mapModal.hidden = false;
    this.renderMap();
  }

  closeMap() {
    this.refs.mapModal.hidden = true;
  }

  setupMapDrag() {
    const map = this.refs.worldMap;
    map.addEventListener('pointerdown', (event) => {
      if (event.target.closest('.map-pin')) return;
      this.mapState.dragging = true;
      this.mapState.lastX = event.clientX;
      this.mapState.lastY = event.clientY;
      map.setPointerCapture(event.pointerId);
    });
    map.addEventListener('pointermove', (event) => {
      if (!this.mapState.dragging) return;
      const dx = event.clientX - this.mapState.lastX;
      const dy = event.clientY - this.mapState.lastY;
      this.mapState.lastX = event.clientX;
      this.mapState.lastY = event.clientY;
      this.mapState.x += dx;
      this.mapState.y += dy;
      this.applyMapTransform();
    });
    const end = (event) => {
      this.mapState.dragging = false;
      if (map.hasPointerCapture(event.pointerId)) map.releasePointerCapture(event.pointerId);
    };
    map.addEventListener('pointerup', end);
    map.addEventListener('pointercancel', end);
    map.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.zoomMap(event.deltaY > 0 ? -0.12 : 0.12);
    }, { passive: false });
  }

  zoomMap(delta) {
    this.mapState.scale = Math.max(0.8, Math.min(2.4, this.mapState.scale + delta));
    this.applyMapTransform();
  }

  resetMapView() {
    this.mapState = { scale: 1.1, x: 0, y: 0, dragging: false, lastX: 0, lastY: 0 };
    this.applyMapTransform();
  }

  applyMapTransform() {
    this.refs.worldMapLayer.style.transform = `translate(${this.mapState.x}px, ${this.mapState.y}px) scale(${this.mapState.scale})`;
  }

  renderMenu() {
    document.querySelectorAll('.menu-tabs button').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.tab === this.activeTab);
    });
    clear(this.refs.menuContent);
    if (this.activeTab === 'options') {
      this.renderOptions();
    } else if (this.activeTab === 'controls') {
      this.renderControls();
    } else if (this.activeTab === 'achievements') {
      this.renderAchievements();
    } else {
      this.renderAbout();
    }
  }

  renderOptions() {
    const wrap = document.createElement('div');
    wrap.className = 'menu-grid';
    wrap.append(
      optionButton('Respawn', 'Move the car back to the start.', () => {
        this.game.respawn();
        this.closeMenu();
      }),
      optionButton('Sound', this.audio.muted ? 'Muted.' : 'On.', () => {
        const muted = this.audio.toggleMute();
        this.refs.soundButton.textContent = muted ? 'Muted' : 'Sound';
        this.renderMenu();
      }),
      optionButton('Headlights', this.game.vehicle.headlightsOn ? 'On.' : 'Off.', () => {
        this.game.vehicle.toggleHeadlights();
        this.renderMenu();
      }),
      optionButton('Landscape Quality', `${capitalize(this.game.world.landscapeQuality)}. Low draws less grass, cloud, shadow and glow.`, () => {
        const quality = this.game.world.cycleLandscapeQuality();
        this.renderMenu();
        this.notify(`Landscape quality: ${capitalize(quality)}`);
      }),
      optionButton('Reset Achievements', 'Clear local achievement progress for this browser.', () => {
        this.achievements.reset();
        this.renderMenu();
        this.notify('Achievements reset');
      })
    );
    this.refs.menuContent.append(wrap);
  }

  renderControls() {
    const rows = [
      ['WASD / Arrows', 'Drive'],
      ['Shift', 'Boost'],
      ['S / Down', 'Brake, then reverse'],
      ['Space', 'Handbrake drift'],
      ['B', 'Brake without reversing'],
      ['W + S from rest', 'Charge burnout, release S for wheelie'],
      ['F', 'Jump'],
      ['H', 'Headlights'],
      ['E / Enter', 'Read more at a stop'],
      ['P', 'Summon potato at the farm'],
      ['M', 'Map'],
      ['R', 'Respawn'],
      ['Mouse drag', 'Move camera'],
      ['Gamepad', 'Left stick, A interact, B boost, LT brake, Y jump']
    ];
    const grid = document.createElement('div');
    grid.className = 'control-grid';
    for (const [key, action] of rows) {
      const k = document.createElement('span');
      k.textContent = key;
      const a = document.createElement('strong');
      a.textContent = action;
      grid.append(k, a);
    }
    this.refs.menuContent.append(grid);
  }

  renderAchievements() {
    const progress = this.achievements.getProgress();
    const summary = document.createElement('p');
    summary.className = 'panel-muted';
    summary.textContent = `${progress.unlocked}/${progress.total} unlocked. Distance driven: ${Math.round(progress.distance)} m.`;
    const list = document.createElement('div');
    list.className = 'achievement-list';
    for (const achievement of this.achievements.definitions) {
      const item = document.createElement('div');
      item.className = 'achievement';
      item.classList.toggle('is-unlocked', this.achievements.unlocked.has(achievement.id));
      const title = document.createElement('strong');
      title.textContent = achievement.title;
      const desc = document.createElement('span');
      desc.textContent = achievement.description;
      item.append(title, desc);
      list.append(item);
    }
    this.refs.menuContent.append(summary, list);
  }

  renderAbout() {
    const lines = [
      'The island is modelled in Blender and drawn with Three.js. Rapier does the driving physics and Howler the sound.',
      'Every stop links to a page of the portfolio.'
    ];
    for (const line of lines) {
      const p = document.createElement('p');
      p.textContent = line;
      this.refs.menuContent.append(p);
    }
  }

  renderMap() {
    clear(this.refs.worldMapLayer);
    this.renderMapBase(this.refs.worldMapLayer, 'map');
    for (const zone of worldZones) {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'map-pin';
      const coords = worldToMap(zone.position[0], zone.position[2]);
      pin.style.left = `${coords.x}%`;
      pin.style.top = `${coords.y}%`;
      pin.style.setProperty('--pin-color', zone.color);
      pin.dataset.zoneId = zone.id;
      pin.textContent = zone.name;
      pin.title = zone.name;
      pin.addEventListener('click', () => {
        this.game.respawn(zone.id);
        this.closeMap();
      });
      // The stop's name beside its pin, on the side away from the middle of the island so names do not pile up.
      const name = document.createElement('span');
      name.className = `map-pin-name ${zone.position[0] < 0 ? 'is-left' : 'is-right'}`;
      name.textContent = zone.name;
      name.style.left = `${coords.x}%`;
      name.style.top = `${coords.y}%`;
      name.style.setProperty('--pin-color', zone.color);
      this.refs.worldMapLayer.append(pin, name);
    }
    this.mapPlayer = document.createElement('span');
    this.mapPlayer.className = 'map-player';
    this.refs.worldMapLayer.append(this.mapPlayer);
    this.applyMapTransform();
  }

  renderMinimap() {
    clear(this.refs.minimapWorld);
    this.renderMapBase(this.refs.minimapWorld, 'minimap');
    for (const zone of worldZones) {
      const pin = document.createElement('span');
      pin.className = 'minimap-pin';
      const coords = worldToMap(zone.position[0], zone.position[2]);
      pin.style.left = `${coords.x}%`;
      pin.style.top = `${coords.y}%`;
      pin.style.setProperty('--pin-color', zone.color);
      this.refs.minimapWorld.append(pin);
    }
    this.minimapPlayer = document.createElement('span');
    this.minimapPlayer.className = 'minimap-player';
    this.refs.minimapWorld.append(this.minimapPlayer);
  }

  // The island as it is: its waterline and the top of its beach, read from the terrain, then the roads.
  renderMapBase(container, mode) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', `${mode}-island-svg`);
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    const island = this.game.world.island;
    const shapes = [['shallows', island.outlineAtDepth(1.2)], ['beach', island.outlineAtDepth(0)], ['land', island.outlineAtDepth(-0.5)]];
    const lagoon = island.inlandWaterOutline();
    if (lagoon) shapes.push(['water', lagoon]);
    for (const [name, outline] of shapes) {
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      shape.setAttribute('class', `map-island-${name}`);
      shape.setAttribute('points', outline.map(([x, z]) => {
        const coords = worldToMap(x, z);
        return `${coords.x.toFixed(2)},${coords.y.toFixed(2)}`;
      }).join(' '));
      svg.append(shape);
    }
    container.append(svg);
    container.append(createRoadSvg(mode));
  }

  update({ speed, activeZone, circuit }) {
    this.refs.speedReadout.textContent = `${Math.round(Math.abs(speed) * 3.6)} km/h`;
    // The readout names the stop the car is at, and is not shown anywhere else.
    this.refs.zoneReadout.textContent = activeZone ? activeZone.name : '';
    this.refs.zoneReadout.hidden = !activeZone;
    this.refs.soundButton.textContent = this.audio.muted ? 'Muted' : 'Sound';
    const circuitVisible = this.updateCircuitStatus(circuit);
    if (circuit?.active) {
      this.hidePrompt();
    } else {
      this.showPrompt(activeZone);
    }
    if (!circuitVisible && this.refs.circuitStatus) this.refs.circuitStatus.hidden = true;
    this.updateMapMarkers(activeZone);
  }

  updateCircuitStatus(circuit) {
    if (!this.refs.circuitStatus || !circuit) return false;
    const targetCount = Math.max(1, this.game.world.checkpoints.length - 1);
    const now = this.game.ticker?.elapsed || 0;
    const showSummary = !circuit.active && circuit.summaryUntil && now < circuit.summaryUntil;
    if (!circuit.active && !showSummary) {
      this.refs.circuitStatus.hidden = true;
      this.refs.circuitStatus.classList.remove('is-pulsing');
      return false;
    }

    const target = Math.min(circuit.checkpoint + 1, targetCount);
    const elapsed = circuit.active ? Math.max(0, now - circuit.startedAt) : circuit.lastLap || 0;
    const split = circuit.active && circuit.lastCheckpointTime
      ? `Split ${formatTime(circuit.lastCheckpointTime)}`
      : formatTime(elapsed);
    this.refs.circuitProgress.textContent = circuit.active
      ? `Checkpoint ${target}/${targetCount}`
      : 'Circuit complete';
    this.refs.circuitTime.textContent = split;
    this.refs.circuitBest.textContent = circuit.best ? `Best ${formatTime(circuit.best)}` : '';
    this.refs.circuitStatus.hidden = false;
    this.refs.circuitStatus.classList.toggle('is-pulsing', (circuit.checkpointPulse || 0) > 0.22);
    return true;
  }

  updateMapMarkers(activeZone) {
    const position = this.game.vehicle.position;
    const coords = worldToMap(position.x, position.z);
    const rotation = this.game.vehicle.heading || 0;
    if (this.mapPlayer) {
      this.mapPlayer.style.left = `${coords.x}%`;
      this.mapPlayer.style.top = `${coords.y}%`;
      this.mapPlayer.style.transform = `translate(-50%, -50%) rotate(${rotation}rad)`;
    }
    if (this.minimapPlayer) {
      this.minimapPlayer.style.left = `${coords.x}%`;
      this.minimapPlayer.style.top = `${coords.y}%`;
      this.minimapPlayer.style.transform = `translate(-50%, -50%) rotate(${rotation}rad)`;
    }
    const activeZoneId = activeZone?.id || null;
    document.querySelectorAll('.map-pin').forEach((pin) => {
      pin.classList.toggle('is-active', Boolean(activeZoneId && pin.dataset.zoneId === activeZoneId));
    });
  }

  notify(message) {
    const now = performance.now();
    if (message === this.lastNotification.message && now - this.lastNotification.time < 950) return;
    this.lastNotification = { message, time: now };
    const item = document.createElement('div');
    item.className = 'notification';
    item.textContent = message;
    this.refs.notifications.append(item);
    setTimeout(() => item.classList.add('is-visible'), 20);
    setTimeout(() => {
      item.classList.remove('is-visible');
      setTimeout(() => item.remove(), 260);
    }, 3600);
  }

}

function worldToMap(x, z) {
  const span = WORLD_HALF_SIZE * 2 + MAP_PADDING * 2;
  return {
    x: ((x + WORLD_HALF_SIZE + MAP_PADDING) / span) * 100,
    y: ((z + WORLD_HALF_SIZE + MAP_PADDING) / span) * 100
  };
}

function createRoadSvg(mode) {
  const span = WORLD_HALF_SIZE * 2 + MAP_PADDING * 2;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', `${mode}-roads-svg`);
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  const underlayPadding = mode === 'map' ? 5.2 : 8.6;
  const linePadding = mode === 'map' ? 1.6 : 3.4;
  for (const path of roadPaths) {
    const points = path.closed ? [...path.points, path.points[0]] : path.points;
    const underlay = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    underlay.setAttribute('class', `${mode}-road-underlay ${mode}-road-${path.hierarchy}`);
    underlay.setAttribute('points', points.map(([x, z]) => {
      const coords = worldToMap(x, z);
      return `${coords.x.toFixed(2)},${coords.y.toFixed(2)}`;
    }).join(' '));
    underlay.setAttribute('stroke-width', `${((path.width + underlayPadding) / span) * 100}`);
    svg.append(underlay);

    const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    polyline.setAttribute('class', `${mode}-road-line ${mode}-road-${path.hierarchy}`);
    polyline.setAttribute('points', points.map(([x, z]) => {
      const coords = worldToMap(x, z);
      return `${coords.x.toFixed(2)},${coords.y.toFixed(2)}`;
    }).join(' '));
    polyline.setAttribute('stroke-width', `${((path.width + linePadding) / span) * 100}`);
    svg.append(polyline);
  }
  return svg;
}

function clear(element) {
  while (element.firstChild) element.removeChild(element.firstChild);
}

function button(label, onClick) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}

function optionButton(title, description, onClick) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'option-tile';
  const strong = document.createElement('strong');
  strong.textContent = title;
  const span = document.createElement('span');
  span.textContent = description;
  element.append(strong, span);
  element.addEventListener('click', onClick);
  return element;
}

function capitalize(value) {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function formatTime(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(safe / 60);
  const rest = safe - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

// What pressing E adds at a stop, in words for its card. Nothing, when the card already shows all there is.
function moreAtStop(zone, game) {
  if (zone.potatoFarm) return 'Press E for the farm';
  if (zone.startsCircuit) return 'Press E to start a lap';
  if (zone.projectGallery) return 'Press E for the projects';
  return game.getZoneBlocks(zone).length ? 'Press E to read more' : '';
}

function linkFor(action) {
  const link = document.createElement('a');
  link.href = action.href;
  link.textContent = action.label;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}
