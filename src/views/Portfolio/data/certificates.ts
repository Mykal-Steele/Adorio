import { CERTIFICATE_CATEGORIES, portfolioData, type Certificate } from './portfolio';

export const certificatesByCategory = () =>
  CERTIFICATE_CATEGORIES.map((category) => ({
    category,
    certificates: portfolioData.certificates.filter((c) => c.category === category),
  }));

// "ISC2 · 2026", or just the issuer when the certificate has no date
export const issuedLine = ({ issuer, issued }: Certificate, separator = ' · ') =>
  issued ? `${issuer}${separator}${issued}` : issuer;
