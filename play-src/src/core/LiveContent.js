// ABOUTME: Reads what the stops say about the owner from the site's own CV and projects pages when the game loads.
// ABOUTME: The game keeps no copy of those details, and a part it cannot find is reported and shown, never guessed.

// The pages the stops are read from, as the game sees them from /play/.
const CV_PAGE = '../cv.html';
const PROJECTS_PAGE = '../projects.html';

// Which blocks of the CV page each stop shows, by the block's own heading on that page. A stop with more than one
// block shows them in this order, each under its heading.
const CV_BLOCKS_AT_STOP = {
  education: ['Education'],
  career: ['Professional Experience', 'Skills'],
  awards: ['Certificates', 'Awards & Activities']
};
// The Security stop lists the projects the projects page files under this category, then this line of the CV's
// skills.
const SECURITY_CATEGORY = 'security';
const SECURITY_SKILLS = 'Cyber Security';

export class LiveContent {
  constructor() {
    // What each stop shows: a list of { heading, note, lines }. A heading is null where the lines need none, and a
    // note is a short line under the heading, such as a role's dates.
    this.blocks = {};
    // The projects page's cards, in its order: { title, meta, text, href }. href is null for a card with no link.
    this.projects = [];
    // Everything that could not be read, in words. Empty when all of it was found.
    this.problems = [];
  }

  static async load() {
    const content = new LiveContent();
    const [cv, projects] = await Promise.all([content.readPage(CV_PAGE), content.readPage(PROJECTS_PAGE)]);
    content.readProjects(projects);
    for (const [stop, headings] of Object.entries(CV_BLOCKS_AT_STOP)) {
      content.blocks[stop] = headings.flatMap((heading) => content.readCvBlock(cv, heading));
    }
    content.blocks.security = content.readSecurity(cv);
    return content;
  }

  blocksFor(stopId) {
    return this.blocks[stopId] || [];
  }

  // A page as a document, or null when it could not be fetched. The reason is kept either way.
  async readPage(path) {
    try {
      const response = await fetch(path, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`the server answered ${response.status}`);
      return new DOMParser().parseFromString(await response.text(), 'text/html');
    } catch (error) {
      this.problems.push(`${path} could not be read: ${error.message}`);
      return null;
    }
  }

  // One block of the CV page as the stop shows it. A block of roles gives one entry per role, headed by the role
  // with its dates beneath; any other block gives one entry under the block's own heading.
  readCvBlock(cv, heading) {
    const block = cv && [...cv.querySelectorAll('.cv-block')].find((section) => textOf(section.querySelector('h3')) === heading);
    if (!block) return [this.missing(`${CV_PAGE} has no block headed "${heading}"`, 'the CV page')];

    const roles = [...block.querySelectorAll('.cv-role')];
    if (roles.length) {
      return roles.map((role) => {
        const dates = textOf(role.querySelector('.cv-role-head span'));
        const title = textOf(role.querySelector('h4'));
        return { heading: title, note: dates, lines: linesIn(role, 'li, p') };
      });
    }
    const lines = linesIn(block, 'li, p, .cv-project-grid span');
    if (!lines.length) return [this.missing(`the "${heading}" block of ${CV_PAGE} holds no text`, 'the CV page')];
    return [{ heading, lines }];
  }

  readProjects(page) {
    const cards = page ? [...page.querySelectorAll('.work-card')] : [];
    this.projects = cards.map((card) => {
      const link = card.querySelector('h3 a');
      return {
        title: textOf(card.querySelector('h3')),
        meta: linesIn(card, '.work-meta span').join(', '),
        text: textOf(card.querySelector('.work-body > p')),
        href: link ? fromPlay(link.getAttribute('href')) : null,
        categories: (card.dataset.categories || '').split(/\s+/).filter(Boolean)
      };
    }).filter((project) => project.title);
    if (page && !this.projects.length) this.problems.push(`${PROJECTS_PAGE} holds no project cards`);
  }

  readSecurity(cv) {
    const blocks = [];
    const security = this.projects.filter((project) => project.categories.includes(SECURITY_CATEGORY));
    if (security.length) {
      blocks.push({ heading: 'Security projects', lines: security.map((project) => `${project.title}: ${project.text}`) });
    } else {
      blocks.push(this.missing(`${PROJECTS_PAGE} has no project in the "${SECURITY_CATEGORY}" category`, 'the projects page'));
    }
    const skills = cv && [...cv.querySelectorAll('.cv-skill-groups p')].find((line) => textOf(line.querySelector('strong')).startsWith(SECURITY_SKILLS));
    if (skills) {
      blocks.push({ heading: 'Tools', lines: [textOf(skills).replace(/^[^:]*:\s*/, '')] });
    } else {
      blocks.push(this.missing(`${CV_PAGE} has no skills line starting "${SECURITY_SKILLS}"`, 'the CV page'));
    }
    return blocks;
  }

  // Records what could not be found and gives the stop a line that says so and where the details are.
  missing(problem, pageName) {
    this.problems.push(problem);
    return { heading: null, lines: [`This part could not be loaded. It is on ${pageName}.`] };
  }
}

function textOf(node) {
  return node ? node.textContent.replace(/\s+/g, ' ').trim() : '';
}

function linesIn(root, selector) {
  return [...root.querySelectorAll(selector)].map(textOf).filter(Boolean);
}

// A link written for a page at the site's root, as an address that works from /play/.
function fromPlay(href) {
  if (!href) return null;
  return /^[a-z][a-z0-9+.-]*:|^\/\//i.test(href) ? href : `../${href.replace(/^\.\//, '')}`;
}
