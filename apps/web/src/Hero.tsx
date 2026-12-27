import type { ReactNode } from 'react';

/**
 * The top of each page. Few pages have an `icon` above the title: the navigation banner carries
 * the app's icon everywhere.
 */
export function Hero({
  title,
  icon,
  children,
}: {
  title: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="hero">
      {icon}
      <h1>{title}</h1>
      {children}
    </section>
  );
}
