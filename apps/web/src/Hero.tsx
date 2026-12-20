import type { ReactNode } from 'react';

/**
 * The top of each page. Only the landing page shows the app icon (`icon`); the navigation
 * banner carries it everywhere else.
 */
export function Hero({
  title,
  icon,
  children,
}: {
  title: ReactNode;
  icon?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className={icon ? 'hero hero-with-icon' : 'hero'}>
      {icon && <img className="icon eb-icon" src="/icon-256.png" width="112" height="112" alt="" />}
      <h1>{title}</h1>
      {children}
    </section>
  );
}
