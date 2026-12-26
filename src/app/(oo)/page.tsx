import type { Metadata } from 'next';
import Oo from '@/views/Oo/Oo';
import { JsonLd } from '@/components/JsonLd';
import { profilePageJsonLd } from '@/lib/identity';

export const metadata: Metadata = {
  title: { absolute: 'Oakar Oo | Backend Developer' },
  description:
    'Backend developer in Bangkok. I focus on backends and the setup that keeps them running, mostly with TypeScript, Express, Hono, Prisma, and Docker on Google Cloud.',
  keywords: [
    'Oakar Oo',
    'Kruskal',
    'Mykal-Steele',
    'backend developer',
    'TypeScript',
    'Next.js',
    'CLI tools',
    'Bangkok',
    'KMUTT',
    'create-adorex',
    'portfolio',
  ],
  alternates: { canonical: '/', types: { 'text/markdown': '/index.md' } },
  openGraph: {
    title: 'Oakar Oo | Backend Developer',
    description:
      'Software engineer intern at Issa Compass, studying CS at KMUTT in Bangkok. Looking for a software engineering internship from June 2027.',
    url: 'https://oakar.dev',
    siteName: 'Oakar Oo',
    images: [
      {
        url: 'https://oakar.dev/og.png',
        width: 1200,
        height: 630,
        alt: 'Oakar Oo, backend developer',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    creator: '@kruskal_oakar',
    title: 'Oakar Oo | Backend Developer',
    description:
      'Software engineer intern at Issa Compass, studying CS at KMUTT in Bangkok. Looking for a software engineering internship from June 2027.',
    images: ['https://oakar.dev/og.png'],
  },
};

export default function LandingPage() {
  return (
    <>
      <JsonLd data={profilePageJsonLd()} />
      <noscript>
        <style>{`main[data-ready] section{height:auto!important;padding:28px 0;background:var(--ground)}
main[data-ready] [data-words]{position:static!important;opacity:1!important}
main[data-ready] [data-words] *{pointer-events:auto!important}`}</style>
      </noscript>
      <Oo />
    </>
  );
}
