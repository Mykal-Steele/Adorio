import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio.ts';
import { certificatesByCategory, issuedLine } from '../../src/views/Portfolio/data/certificates.ts';
import { projectsForSkill, skillsForProject } from '../../src/views/Portfolio/data/skills.ts';
import { liveLabel } from '../../src/views/Portfolio/data/links.ts';

const project = (id) => portfolioData.projects.find((p) => p.id === id);
const skill = (id) => portfolioData.skills.find((s) => s.id === id);
const names = (list) => list.map((item) => item.name);

// The same list, in the same groups, as the Skills section of the resume
const RESUME_SKILLS = {
  Languages: ['TypeScript', 'JavaScript', 'Java', 'Python', 'SQL'],
  'Web & Backend': [
    'React',
    'Next.js',
    'Tailwind CSS',
    'Node.js',
    'Bun',
    'Express',
    'NestJS',
    'Hono',
    'Prisma',
  ],
  Databases: ['PostgreSQL', 'SQLite', 'MongoDB'],
  'Tools & Infra': [
    'Docker',
    'Nginx',
    'GitHub Actions',
    'Google Cloud',
    'Azure',
    'Cloudflare',
    'Git',
    'Linux',
    'Swagger / OpenAPI',
    'Figma',
  ],
};

describe('portfolio skills', () => {
  test('should list the same skills in the same groups as the resume', () => {
    const groups = {};
    for (const s of portfolioData.skills) (groups[s.group] ??= []).push(s.name);
    expect(groups).toEqual(RESUME_SKILLS);
  });

  test('should link a project to exactly the skills in its stack', () => {
    expect(names(skillsForProject(project('smartcity-financial')))).toEqual(
      expect.arrayContaining(['TypeScript', 'React', 'Hono', 'Prisma']),
    );
    expect(names(skillsForProject(project('uniloom')))).not.toContain('Linux');
    expect(names(skillsForProject(project('coding-challenges')))).toContain('Java');
  });

  test('should not count JavaScript projects as Java projects', () => {
    const javaProjects = projectsForSkill(skill('java')).map((p) => p.id);
    expect(javaProjects).not.toContain('create-adorex');
  });
});

describe('portfolio projects', () => {
  test('should give every project what a recruiter looks for', () => {
    for (const p of portfolioData.projects) {
      expect({ id: p.id, ok: Boolean(p.summary && p.problem && p.role && p.result) }).toEqual({
        id: p.id,
        ok: true,
      });
      expect(p.stack.length).toBeGreaterThan(0);
    }
  });

  // Adorio is the platform; the apps on it are their own projects
  test('should list Social and Hosting as their own projects next to Adorio', () => {
    expect(project('adorio')?.liveUrl).toBe('https://oakar.dev');
    expect(project('social')?.liveUrl).toBe('/social');
    expect(project('hosting')?.liveUrl).toBe('/hosting');
  });

  test('should not describe Adorio with the social feed', () => {
    const adorio = project('adorio');
    expect(adorio?.image?.src).not.toContain('/social/');
    expect(JSON.stringify(adorio)).not.toMatch(/infinite scroll|threaded comments/i);
  });

  test('should say with the CogniMax result how much longer it thinks than Stockfish', () => {
    const { result, limits } = project('cognimax');
    expect(result).toEndWith(
      "CogniMax took about 4.4 seconds a move against Stockfish's 30 ms. Given the same time, Stockfish wins at least as fast.",
    );
    expect(limits).not.toMatch(/4\.4|30 ms|at least as fast/);
    expect(limits).toContain('reply predictor');
  });

  test('should not tell visitors to ask for a demo account', () => {
    for (const p of portfolioData.projects) expect(p).not.toHaveProperty('requiresAccount');
  });

  test('should not use em or en dashes in any copy', () => {
    expect(JSON.stringify(portfolioData)).not.toMatch(/[–—]/);
  });
});

describe('portfolio writing', () => {
  test('should give every skill a story', () => {
    const empty = portfolioData.skills.filter((s) => !s.story.trim()).map((s) => s.name);
    expect(empty).toEqual([]);
  });

  test('should describe every other project in a line', () => {
    const empty = portfolioData.otherProjects.filter((p) => !p.detail?.trim()).map((p) => p.name);
    expect(empty).toEqual([]);
  });

  test('should give every role at least one highlight', () => {
    const empty = portfolioData.experience
      .filter((e) => e.highlights.length === 0)
      .map((e) => e.role);
    expect(empty).toEqual([]);
  });
});

describe('linux setup', () => {
  test('should show the machine, system, and tools setup on the Linux page', () => {
    const setup = skill('linux').setup ?? [];
    expect(setup.map((g) => g.group)).toEqual(['Machine', 'System', 'Tools']);
    expect(setup.flatMap((g) => g.items.map((i) => i.value)).join(' ')).toContain('foot');
  });

  // Exact models, boot setup, browser, and failover or spending thresholds help someone target me
  test('should not publish details that help an attacker', () => {
    const text = JSON.stringify(portfolioData);
    for (const detail of [
      'UX5401ZAS',
      'Tiny11',
      'Limine',
      'Brave',
      'Two failed requests',
      'every 5 minutes',
      '$2.50 a day',
      'failover does not mistake',
    ]) {
      expect({ detail, found: text.includes(detail) }).toEqual({ detail, found: false });
    }
  });
});

describe('portfolio experience', () => {
  const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  // "Aug to Dec 2025" starts in Aug 2025, "Jun 2026 to Jul 2026" in Jun 2026
  const start = (period) => {
    const month = MONTHS.indexOf(period.slice(0, 3));
    const year = Number(period.match(/\d{4}/)[0]);
    return year * 12 + month;
  };

  test('should list roles newest first, since the timeline marks the first one as current', () => {
    const starts = portfolioData.experience.map((exp) => start(exp.period));
    expect(starts).toEqual([...starts].sort((a, b) => b - a));
  });
});

describe('liveLabel', () => {
  test('should show where a live project runs, without the protocol', () => {
    expect(liveLabel('/coding')).toBe('oakar.dev/coding');
    expect(liveLabel('https://loom.psstee.me/')).toBe('loom.psstee.me');
    expect(liveLabel('https://oakar.dev')).toBe('oakar.dev');
  });
});

describe('portfolio redirects', () => {
  // A leftover redirect hid /projects/social behind the Adorio page after Social got its own entry
  test('should not redirect away from a project that has its own page', async () => {
    const { default: config } = await import('../../next.config.ts');
    const sources = (await config.redirects()).map((r) => r.source);
    const shadowed = portfolioData.projects
      .map((p) => `/projects/${p.id}`)
      .filter((path) => sources.includes(path));
    expect(shadowed).toEqual([]);
  });
});

describe('portfolio certificates', () => {
  const certs = portfolioData.certificates;
  const cert = (id) => certs.find((c) => c.id === id);

  test('should group the certificates by category, in display order', () => {
    const groups = certificatesByCategory().map((g) => [
      g.category,
      g.certificates.map((c) => c.id),
    ]);
    expect(groups).toEqual([
      ['Security and IT', ['isc2-cc', 'google-it-support']],
      ['Programming', ['java-programming-i', 'python-crash-course', 'meta-coding-interview']],
      ['Community and language', ['msa', 'ef-set-english']],
    ]);
  });

  test('should keep each category together in the list the explorer shows', () => {
    const grouped = certificatesByCategory().flatMap((g) => g.certificates.map((c) => c.id));
    expect(certs.map((c) => c.id)).toEqual(grouped);
  });

  test('should name the issuer and describe every certificate', () => {
    for (const c of certs) {
      expect(c.name).toBeTruthy();
      expect(c.issuer).toBeTruthy();
      expect(c.summary.length).toBeGreaterThan(20);
    }
  });

  test('should give a year or a month and year when the date is known', () => {
    for (const c of certs) {
      if (c.issued !== undefined) {
        expect(c.issued).toMatch(/^((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) )?20\d{2}$/);
      }
    }
  });

  test('should leave the date out of the issuer line when there is none', () => {
    expect(issuedLine(cert('java-programming-i'))).toBe('University of Helsinki, on MOOC.fi');
    expect(issuedLine(cert('python-crash-course'))).toBe('Google, on Coursera · Feb 2024');
  });

  test('should ship an image file and alt text for every certificate', () => {
    for (const c of certs) {
      expect(c.image.src).toMatch(/^\/certificates\/.+\.(webp|png|jpg)$/);
      expect(existsSync(`public${c.image.src}`)).toBe(true);
      expect(c.image.alt.length).toBeGreaterThan(10);
      expect(c.image.width).toBeGreaterThan(0);
      expect(c.image.height).toBeGreaterThan(0);
    }
  });

  // Next.js reserves the space from these numbers, so wrong ones make the page jump or stretch
  test('should give the real size of every certificate image', async () => {
    for (const c of certs) {
      const { width, height } = await sharp(`public${c.image.src}`).metadata();
      expect({ id: c.id, width: c.image.width, height: c.image.height }).toEqual({
        id: c.id,
        width,
        height,
      });
    }
  });

  test('should link every certificate to the page where its issuer confirms it', () => {
    expect(Object.fromEntries(certs.map((c) => [c.id, c.verifyUrl]))).toEqual({
      'isc2-cc': 'https://www.credly.com/badges/289653b1-18a5-4608-ab45-f222b155e28c/public_url',
      'google-it-support': 'https://coursera.org/verify/professional-cert/5C70N9AVQC69',
      'java-programming-i': 'https://certificates.mooc.fi/validate/28358jojf3b',
      'python-crash-course': 'https://www.coursera.org/account/accomplishments/verify/F99R9Z9LJLCP',
      'meta-coding-interview':
        'https://www.coursera.org/account/accomplishments/verify/EEME4VCGB81O',
      msa: 'https://mvp.microsoft.com/studentambassadors/certificate/b999a4c9-6d8a-493b-a548-2cccf9b39e0a',
      'ef-set-english': 'https://cert.efset.org/NUgffq',
    });
  });

  test('should list the six courses of the Google certificate', () => {
    expect(cert('google-it-support').courses).toEqual([
      'Technical Support Fundamentals',
      'The Bits and Bytes of Computer Networking',
      'Operating Systems and You: Becoming a Power User',
      'System Administration and IT Infrastructure Services',
      'IT Security: Defense against the digital dark arts',
      'Accelerate Your Job Search with AI',
    ]);
  });
});

describe('portfolio experience', () => {
  test('should show the Issa Compass logo on the internship', () => {
    const job = portfolioData.experience.find((e) => e.org.startsWith('Issa Compass'));
    expect(job.logo).toBe('/experience/issa-compass.png');
  });

  test('should have a file for every logo', () => {
    const logos = portfolioData.experience.flatMap((e) => (e.logo ? [e.logo] : []));
    expect(logos.length).toBeGreaterThan(0);
    for (const logo of logos) expect(existsSync(`public${logo}`)).toBe(true);
  });
});
