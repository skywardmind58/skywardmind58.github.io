/** Identity, work history and education, taken from the resume. */
export const profile = {
  name: 'Jason Rodriguez',
  location: 'Orlando, FL',
  email: 'jasonrodri58@outlook.com',
  linkedin: 'https://www.linkedin.com/in/jason-r7b1742109/',
  github: 'https://github.com/skywardmind58',
};

export interface Job {
  company: string;
  location: string;
  /** ISO year-month, e.g. "2022-08" */
  start: string;
  /** ISO year-month, or null while ongoing */
  end: string | null;
}

export const work: Job[] = [
  { company: 'Google', location: 'Chicago, Illinois', start: '2022-08', end: null },
  { company: 'Texas A&M University', location: 'College Station, Texas', start: '2021-09', end: '2022-08' },
  { company: 'Amazon', location: 'Seattle, Washington', start: '2021-05', end: '2021-08' },
  { company: 'University of Illinois Urbana-Champaign', location: 'Urbana-Champaign, Illinois', start: '2019-08', end: '2020-05' },
  { company: 'Motorola Solutions', location: 'Plantation, Florida', start: '2019-05', end: '2019-08' },
  { company: 'Vermeer Corporation', location: 'Ames, Iowa', start: '2018-05', end: '2018-08' },
  { company: 'Illinois Video Traffic Enforcement, Inc.', location: 'Shorewood, Illinois', start: '2017-05', end: '2017-08' },
];

export interface Degree {
  degree: string;
  short: string;
  field: string;
  school: string;
  location: string;
  start: string;
  end: string;
}

export const education: Degree[] = [
  {
    degree: 'Master of Science',
    short: 'MS',
    field: 'Computer Science',
    school: 'Texas A&M University',
    location: 'College Station, Texas',
    start: '2020-08',
    end: '2022-05',
  },
  {
    degree: 'Bachelor of Science',
    short: 'BS',
    field: 'Computer Engineering',
    school: 'University of Illinois Urbana-Champaign',
    location: 'Urbana-Champaign, Illinois',
    start: '2016-08',
    end: '2020-05',
  },
];

/* ------------------------------------------------------------- date helpers */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMonth(ym: string | null): string {
  if (!ym) return 'Present';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Inclusive month count, so May to Aug is 4 months. */
export function monthsBetween(start: string, end: string | null, now = new Date()): number {
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  return (ey - sy) * 12 + (em - sm) + 1;
}

export function formatDuration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [];
  if (y) parts.push(`${y} yr${y > 1 ? 's' : ''}`);
  if (m) parts.push(`${m} mo${m > 1 ? 's' : ''}`);
  return parts.join(' ') || '1 mo';
}

export function initials(name: string): string {
  const words = name.replace(/[^A-Za-z& ]/g, ' ').split(/\s+/).filter((w) => w && !/^(of|the|inc|&)$/i.test(w));
  return words.length === 1 ? words[0][0].toUpperCase() : (words[0][0] + words[1][0]).toUpperCase();
}
