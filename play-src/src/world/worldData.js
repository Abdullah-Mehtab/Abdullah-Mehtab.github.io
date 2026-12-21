// ABOUTME: Where the roads of the /play island run and where each stop stands, with its name, links and text.
// ABOUTME: The Blender island script reads the roads and stops from here; the game reads the rest.

export const WORLD_HALF_SIZE = 190;
export const MAP_PADDING = 24;
export const ISLAND_RADIUS = 158;
export const roadPaths = [
  {
    id: 'coastal-loop',
    label: 'Outer Loop',
    hierarchy: 'avenue',
    closed: true,
    width: 4.4,
    shoulder: 1.05,
    color: '#24342c',
    points: [
      [0, -110],
      [56, -100],
      [98, -64],
      [114, -10],
      [104, 46],
      [70, 92],
      [18, 116],
      [-52, 104],
      [-100, 58],
      [-116, -8],
      [-94, -58],
      [-52, -98],
    ],
  },
  {
    id: 'campus-boulevard',
    label: 'Campus Boulevard',
    hierarchy: 'plaza',
    width: 4.0,
    shoulder: 0.85,
    color: '#2f3f38',
    points: [
      [0, -110],
      [-18, -82],
      [-42, -48],
      [-68, -12],
      [-100, 58],
    ],
  },
  {
    id: 'security-spur',
    label: 'Security Spur',
    hierarchy: 'security',
    width: 4.0,
    shoulder: 0.8,
    color: '#163a42',
    points: [
      [-68, -12],
      [-82, -34],
      [-94, -58],
    ],
  },
  {
    id: 'farm-service',
    label: 'Farm Service',
    hierarchy: 'dirt',
    width: 3.6,
    shoulder: 0.8,
    color: '#7a5a37',
    points: [
      [-52, -98],
      [-38, -124],
    ],
  },
];

export const worldZones = [
  {
    id: 'landing',
    name: 'Start',
    // Beside the road where the car is first put down, so the first card a visitor sees is this one.
    position: [6, 0, -103.7],
    radius: 9,
    color: '#7cffb2',
    // The first screen says how to drive, so the start has links and no text of its own.
    lines: [],
    achievement: 'first_stop',
    actions: [
      { label: 'Portfolio', href: '../index.html' },
      { label: 'Projects', href: '../projects.html' },
    ],
  },
  {
    id: 'education',
    name: 'Education',
    position: [-74, 0, 58],
    radius: 11,
    color: '#9ccfff',
    achievement: 'education_library',
    actions: [{ label: 'CV page', href: '../cv.html' }],
  },
  {
    id: 'security',
    name: 'Security',
    position: [-57, 0, -52],
    radius: 10,
    color: '#68d8ff',
    achievement: 'security_lab',
    // The Cyber Sentinel tower was merged into this stop, so opening it earns that place's achievement too.
    alsoEarns: ['security_scan', 'cyber_sentinel'],
    actions: [
      { label: 'Cyber Sentinel', href: '../cyber-sentinel.html' },
      { label: 'Kali Box', href: '../kali/' },
      { label: 'CV page', href: '../cv.html' },
    ],
  },
  {
    id: 'projects',
    name: 'Projects',
    position: [95.1, 0, -33],
    radius: 10,
    color: '#ffcc66',
    achievement: 'projects_foundry',
    // Behind The Build was merged into this stop.
    alsoEarns: ['behind_build'],
    projectGallery: true,
    actions: [
      { label: 'Projects page', href: '../projects.html' },
      { label: 'Repository', href: 'https://github.com/Abdullah-Mehtab/Abdullah-Mehtab.github.io' },
    ],
  },
  {
    id: 'career',
    name: 'Career',
    position: [62, 0, -73],
    radius: 10,
    color: '#b6a0ff',
    achievement: 'career_office',
    // The CV Vault and the Skills Terminal were merged into this stop.
    alsoEarns: ['cv_vault', 'skills_terminal'],
    actions: [
      { label: 'CV page', href: '../cv.html' },
      { label: 'Master CV (PDF)', href: '../Abdullah-Mehtab-Master-CV.pdf' },
      { label: 'Cyber CV (PDF)', href: '../Abdullah-Mehtab-Cyber-CV.pdf' },
    ],
  },
  {
    id: 'awards',
    name: 'Awards',
    position: [-7, 0, 96],
    radius: 10,
    color: '#ffdf8a',
    achievement: 'awards_tower',
    actions: [
      { label: 'CV page', href: '../cv.html' },
    ],
  },
  {
    id: 'todo',
    name: 'Never-Ending List',
    position: [-93, 0, 5.2],
    radius: 10,
    color: '#d8ff92',
    achievement: 'todo_board',
    lines: [],
    actions: [
      { label: 'Open the list', href: '../todo.html' },
    ],
  },
  {
    id: 'circuit',
    name: 'Circuit',
    position: [61.3, 0, 79.8],
    radius: 10,
    color: '#ff9b6d',
    achievement: 'circuit_gate',
    startsCircuit: true,
    lines: [
      'A timed lap of the island loop. Follow the markers round and come back here.',
    ],
  },
  {
    id: 'contact',
    name: 'Contact',
    position: [127, 0, 13],
    radius: 9,
    color: '#78b7ff',
    // The links are the whole of this stop, so it has no text of its own.
    lines: [],
    achievement: 'contact_port',
    actions: [
      { label: 'GitHub', href: 'https://github.com/Abdullah-Mehtab' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/abdullah-mehtab' },
      { label: 'Portfolio', href: '../index.html' },
      { label: 'Email', href: 'mailto:abdullahmehtab666@gmail.com' },
    ],
  },
  {
    id: 'potato',
    name: 'Potato Farm',
    position: [-29.1, 0, -123.3],
    radius: 10,
    color: '#c79b56',
    achievement: 'potato_farm',
    lines: [
      'Press P here, or use the button, to grow one potato and add it to the counter.',
    ],
    potatoFarm: true,
  },
];

export const zonePresentation = {
  landing: {
    respawn: { position: [0, 1.08, -110], heading: 0.36 },
    camera: [24, 8, -136],
    target: [10, 2, -98],
    fov: 47,
  },
};

export const achievementDefinitions = [
  ['first_stop', 'First Stop', 'Interact with the Start Hub.'],
  ['security_lab', 'Security Pass', 'Open the Security Lab.'],
  ['security_scan', 'Security Scan', 'Open the Security stop.'],
  ['projects_foundry', 'Project Heat', 'Open the Projects Foundry.'],
  ['cyber_sentinel', 'Sentinel Signal', 'Visit Cyber Sentinel Tower.'],
  ['career_office', 'Work Log', 'Open the Career Office.'],
  ['skills_terminal', 'Stack Trace', 'Open the Skills Terminal.'],
  ['education_library', 'Academic Archive', 'Open the Education Library.'],
  ['awards_tower', 'Trophy Case', 'Open the Awards Tower.'],
  ['cv_vault', 'Formal Mode', 'Open the CV Vault.'],
  ['todo_board', 'Still Building', 'Open the Todo Board.'],
  ['circuit_gate', 'Track Curious', 'Start the circuit gate.'],
  ['circuit_finish', 'Clean Circuit', 'Finish the island checkpoint circuit.'],
  ['contact_port', 'Signal Sent', 'Open the Contact Port.'],
  ['behind_build', 'Look Under The Hood', 'Open Behind The Build.'],
  ['potato_farm', 'Potato Patch', 'Visit the potato farm.'],
  ['potato_summon', 'Potato Summoner', 'Summon a blocky potato.'],
  ['boost', 'Boosted', 'Use boost while driving.'],
  ['jump', 'Suspension Check', 'Jump the car.'],
  ['distance_1km', 'One Kilometer', 'Drive at least 1 km.'],
  ['all_zones', 'Full Tour', 'Interact with every portfolio zone.'],
];

export const circuitCheckpoints = [
  [70, 0, 92],
  [18, 0, 116],
  [-52, 0, 104],
  [-100, 0, 58],
  [-116, 0, -8],
  [-94, 0, -58],
  [-52, 0, -98],
  [0, 0, -110],
  [56, 0, -100],
  [98, 0, -64],
  [114, 0, -10],
  [104, 0, 46],
  [70, 0, 92],
];
