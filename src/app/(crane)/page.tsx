import type { Metadata } from 'next';
import Crane from '@/views/Crane/Crane';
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
      <link rel="preload" as="image" href="/port/first.webp" media="(min-aspect-ratio: 17/20)" />
      <link
        rel="preload"
        as="image"
        href="/port/first-phone.webp"
        media="(max-aspect-ratio: 17/20)"
      />
      <noscript>
        <style>{`main[data-mode] section{height:auto!important;padding:40px 0}
main[data-mode] section:first-of-type{padding-top:70svh}
main[data-mode] [data-words]{position:relative!important;top:auto!important;opacity:1!important;pointer-events:auto!important}
main[data-mode] [data-label]{position:static!important;opacity:1!important;pointer-events:auto!important;margin:0 24px 28px}`}</style>
      </noscript>
      <Crane />
    </>
  );
}
