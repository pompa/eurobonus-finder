import type { ReactNode } from 'react';

/** The top of each page. */
export function Hero({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <section className="hero">
      <img className="icon" src="/icon-256.png" width="112" height="112" alt="" />
      <h1>{title}</h1>
      {children}
    </section>
  );
}
