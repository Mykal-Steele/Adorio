import type { Metadata } from 'next';
import Vending from '@/views/Vending/Vending';
import { JsonLd } from '@/components/JsonLd';
import { profilePageJsonLd } from '@/lib/identity';

export const metadata: Metadata = {
  title: { absolute: 'Oakar Oo | Backend Developer' },
  description:
    'Backend developer in Bangkok. I focus on backends and the setup that keeps them running, mostly with TypeScript, Express, Hono, Prisma, and Docker on Google Cloud.',
  keywords: [
    'Oakar Oo',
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
    title: 'Oakar Oo | Backend Developer',
    description:
      'Software engineer intern at Issa Compass, studying CS at KMUTT in Bangkok. Looking for a software engineering internship from June 2027.',
    images: ['https://oakar.dev/og.png'],
  },
};

export default function LandingPage() {
  return (
    <>
      <link rel="preload" as="image" href="/vending/still.webp" media="(min-aspect-ratio: 85/100)" />
      <link rel="preload" as="image" href="/vending/still-phone.webp" media="(max-aspect-ratio: 85/100)" />
      <JsonLd data={profilePageJsonLd()} />
      <Vending />
    </>
  );
}
