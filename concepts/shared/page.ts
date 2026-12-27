import versions from '../versions.json';

// What a light concept hands to build.js
export interface Page {
  title: string;
  description: string;
  // The whole page as HTML. Everything a visitor needs is in here, so it reads fine before any script runs.
  body: string;
  // The colour of the browser's own bar on phones
  bar: string;
  // Fonts the first screen needs, from the concept's fonts folder
  fonts?: string[];
  // How a link to the page looks in a chat: its own address, and a 1200 by 630 jpg from its img folder
  share?: { url: string; picture: string; alt: string };
  // A square png for a phone's home screen
  touch?: string;
  // Extra classes or attributes on <html>
  html?: string;
}

const signs: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

// Plain text, safe inside HTML
export const text = (words: string) => words.replace(/[&<>"]/g, (c) => signs[c]);

// Pages of the main site keep working from any subdomain
export const link = (href: string) => (href.startsWith('/') ? `https://oakar.dev${href}` : href);

// The first number goes up when a version is made anew, the second for anything smaller.
// ship.sh doesn't put a changed page online under its old number
export type Host = keyof typeof versions;
export const version = (host: Host) => `(v${versions[host]})`;
export const otherVersions = (host: Host) => `Other versions ${version(host)}`;
