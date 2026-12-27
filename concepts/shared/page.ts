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
  // Extra classes or attributes on <html>
  html?: string;
}

const signs: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

// Plain text, safe inside HTML
export const text = (words: string) => words.replace(/[&<>"]/g, (c) => signs[c]);

// Pages of the main site keep working from any subdomain
export const link = (href: string) => (href.startsWith('/') ? `https://oakar.dev${href}` : href);
