'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { portfolioData, type Certificate } from '../data/portfolio';
import { certificatesByCategory, issuedLine } from '../data/certificates';
import { serif } from '../constants/fonts';
import { body, eyebrow } from '../constants/type';
import { CertificateImage, PageHeader, SectionLabel } from '../shared';

const siteName = (url: string) => new URL(url).hostname.replace(/^www\./, '');

function CertificateRow({
  certificate,
  priority,
}: {
  certificate: Certificate;
  priority: boolean;
}) {
  const href = `/certificates/${certificate.id}`;
  return (
    <article className="grid grid-cols-1 items-center gap-5 @[600px]:grid-cols-[240px_1fr] @[600px]:gap-8 @[880px]:grid-cols-[300px_1fr] @[880px]:gap-10">
      {/* The title links to the same page, so keyboards and screen readers get one link */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="pf-card block"
        style={{ padding: 8, background: 'var(--ide-bg-3)', borderRadius: 3 }}
      >
        <CertificateImage
          certificate={certificate}
          sizes="(min-width: 768px) 300px, 100vw"
          priority={priority}
          cropped
        />
      </Link>

      <div>
        <p style={eyebrow}>{issuedLine(certificate)}</p>
        <h3
          style={{
            fontFamily: serif,
            fontSize: 24,
            fontWeight: 700,
            lineHeight: 1.2,
            color: 'var(--ide-text-1)',
            margin: '4px 0 8px',
            textWrap: 'balance',
          }}
        >
          <Link href={href} style={{ color: 'inherit', textDecoration: 'none' }}>
            {certificate.name}
          </Link>
        </h3>
        <p style={body}>{certificate.summary}</p>
        {certificate.verifyUrl && (
          <a
            href={certificate.verifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pf-btn"
            style={{ marginTop: 16 }}
          >
            <span>
              Verify <span className="sr-only">{certificate.name} </span>on{' '}
              {siteName(certificate.verifyUrl)}
            </span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

export function Certificates() {
  const { certificates, linkedin } = portfolioData;

  return (
    <div
      className="px-4 pt-8 pb-16 md:px-8 md:pt-16 md:pb-24"
      style={{ maxWidth: 1040, margin: '0 auto' }}
    >
      <PageHeader
        eyebrow={`${certificates.length} certificates`}
        title="Certificates"
        subtitle="Exams I passed and courses I finished."
      />

      {certificatesByCategory().map(({ category, certificates: inCategory }) => (
        <section key={category} className="mt-12 md:mt-16">
          <SectionLabel>{category}</SectionLabel>
          <ul
            className="flex flex-col gap-12 @[600px]:gap-10"
            style={{ margin: 0, padding: 0, listStyle: 'none' }}
          >
            {inCategory.map((certificate) => (
              <li key={certificate.id}>
                <CertificateRow
                  certificate={certificate}
                  priority={certificate.id === certificates[0].id}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="mt-16 flex flex-col items-start md:mt-20" style={{ gap: 12 }}>
        <p style={body}>The rest of my certificates are on LinkedIn.</p>
        <a
          href={`https://${linkedin}`}
          target="_blank"
          rel="noopener noreferrer"
          className="pf-btn"
        >
          See them on LinkedIn
          <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
}
