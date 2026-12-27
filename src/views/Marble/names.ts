// The names painted on the run. The full text of each is in content.ts.

export const hosts = ['Render', 'DigitalOcean', 'Azure', 'Northflank', 'Google Cloud'];

export const crates = [
  'Uniloom',
  'create-adorex',
  'Social',
  'Hosting',
  'CozyTalk',
  'Vexta',
  'Rhythm Dots',
  'Mistbound',
  'ArchMaster',
  'Runway',
  'SCB API guides',
];

const groups = [
  ['TypeScript', 'JavaScript', 'Java', 'Python', 'SQL'],
  ['React', 'Next.js', 'Tailwind CSS', 'Node.js', 'Bun', 'Express', 'NestJS', 'Hono', 'Prisma'],
  ['PostgreSQL', 'SQLite', 'MongoDB'],
  [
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
];
export const skills = groups.flatMap((list, group) => list.map((name) => ({ name, group })));
