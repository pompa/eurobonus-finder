import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import type { ReactNode } from 'react';

/**
 * Questions and answers in an inset grouped list. Closed answers stay in the page
 * (`hidden="until-found"`), so the browser's search and search engines still find them.
 */
export function Accordion({ children }: { children: ReactNode }) {
  return (
    <BaseAccordion.Root className="accordion" hiddenUntilFound multiple>
      {children}
    </BaseAccordion.Root>
  );
}

export function AccordionItem({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <BaseAccordion.Item className="accordion-item">
      <BaseAccordion.Header className="accordion-header">
        <BaseAccordion.Trigger className="accordion-trigger">
          <span>{title}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </BaseAccordion.Trigger>
      </BaseAccordion.Header>
      <BaseAccordion.Panel className="accordion-panel">
        <div className="accordion-content">{children}</div>
      </BaseAccordion.Panel>
    </BaseAccordion.Item>
  );
}
