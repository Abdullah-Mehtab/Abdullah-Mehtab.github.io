// ABOUTME: Lists the stops, links and achievements the owner protects in /play.
// ABOUTME: Gives the browser check an independent record of what visitors must keep.

// Removing or renaming anything here is a decision for the owner.
// Record that decision by editing this file in the same commit.

// CLAUDE.md protects practical zone IDs. Section 3 of docs/play/PLAN.md lists the stops.
export const protectedStopIds = [
  'landing',
  'education',
  'security',
  'projects',
  'career',
  'awards',
  'todo',
  'circuit',
  'contact',
  'potato'
];

// CLAUDE.md protects portfolio links and actions. Section 3 of docs/play/PLAN.md lists the links to keep reachable.
export const protectedLinks = [
  { label: 'Portfolio', href: '../index.html' },
  { label: 'Projects page', href: '../projects.html' },
  { label: 'CV page', href: '../cv.html' },
  { label: 'Cyber Sentinel', href: '../cyber-sentinel.html' },
  { label: 'Master CV (PDF)', href: '../Abdullah-Mehtab-Master-CV.pdf' },
  { label: 'Cyber CV (PDF)', href: '../Abdullah-Mehtab-Cyber-CV.pdf' },
  { label: 'Open the list', href: '../todo.html' },
  { label: 'GitHub', href: 'https://github.com/Abdullah-Mehtab' },
  { label: 'LinkedIn', href: 'https://linkedin.com/in/abdullah-mehtab' },
  { label: 'Email', href: 'mailto:abdullahmehtab666@gmail.com' },
  { label: 'Repository', href: 'https://github.com/Abdullah-Mehtab/Abdullah-Mehtab.github.io' }
];

// CLAUDE.md protects localStorage achievements: a visitor's saved progress must keep working.
export const protectedAchievementIds = [
  'first_stop',
  'security_lab',
  'security_scan',
  'projects_foundry',
  'cyber_sentinel',
  'career_office',
  'skills_terminal',
  'education_library',
  'awards_tower',
  'cv_vault',
  'todo_board',
  'circuit_gate',
  'circuit_finish',
  'contact_port',
  'behind_build',
  'potato_farm',
  'potato_summon',
  'boost',
  'jump',
  'distance_1km',
  'all_zones'
];

// Places the owner merged into a stop (docs/play/PLAN.md section 25) keep their achievements: opening the stop
// earns them. Without this an achievement stays on the list with no way to earn it, and Full Tour with it.
export const achievementsEarnedAtStop = {
  security: ['security_scan', 'cyber_sentinel'],
  projects: ['behind_build'],
  career: ['cv_vault', 'skills_terminal']
};

// CLAUDE.md protects localStorage achievements: visitors' progress is saved under this key.
export const achievementStorageKey = 'portfolio-drive-achievements';
