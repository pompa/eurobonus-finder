import type { ReactNode } from 'react';

/** A group of content in the extension's coach-card look. */
export function Card({
  id,
  icon,
  title,
  children,
  className = '',
}: {
  id?: string;
  /** A line icon in a tinted square, or an app icon (`appIcon`). */
  icon?: ReactNode;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`coach-card panel ${className}`.trim()}>
      {icon}
      {title && <h2 className="coach-title">{title}</h2>}
      {children}
    </section>
  );
}

/** A line icon in a tinted square, for a card. */
export function CardIcon({ children }: { children: ReactNode }) {
  return (
    <span className="panel-icon" aria-hidden="true">
      {children}
    </span>
  );
}

/** Actions at the bottom of a card. */
export function CardActions({ children }: { children: ReactNode }) {
  return <div className="coach-footer">{children}</div>;
}
