import Link from 'next/link';
import { LogoMark } from '@/components/site/Logo';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <LogoMark className="mx-auto size-14" />
        <p className="eyebrow mt-10 justify-center">Error 404</p>
        <h1 className="mt-4 text-6xl">This page has left the party.</h1>
        <p className="mx-auto mt-4 max-w-md text-mist">The page you are looking for doesn’t exist or may have moved.</p>
        <Link href="/" className="mt-10 inline-flex rounded-full bg-gold-300 px-7 py-3 text-sm font-semibold text-on-gold">Back to home</Link>
      </div>
    </main>
  );
}
