import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
  return (
    <section className="flex min-h-screen items-center justify-center bg-gallery px-5 text-gallery-foreground">
      <div className="max-w-lg text-center">
        <p className="mb-4 text-[11px] uppercase tracking-[0.26em] text-wheat">Gallery, page 404</p>
        <h1 className="font-display text-5xl font-medium sm:text-6xl">This wall is empty.</h1>
        <p className="mt-5 text-gallery-foreground/65">
          The page you were looking for has been moved or never hung here.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-wheat px-6 text-sm font-medium text-gallery transition-colors hover:bg-wheat/90"
        >
          Return to the gallery
        </Link>
      </div>
    </section>
  );
};

export default NotFound;
