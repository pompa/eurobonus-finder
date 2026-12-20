import { Drawer } from '@base-ui/react/drawer';
import type { ReactElement, ReactNode } from 'react';

/**
 * A bottom sheet, as iOS shows one: it slides up, and a swipe down or a tap outside closes it.
 * Base UI's Drawer: focus stays inside while it is open, and Escape closes it.
 */
export function Sheet({
  trigger,
  title,
  children,
  closeLabel,
  open,
  onOpenChange,
}: {
  /** A button element; it opens the sheet. */
  trigger: ReactElement;
  title: ReactNode;
  children: ReactNode;
  /** The close button's accessible name. */
  closeLabel: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Trigger render={trigger} />
      <Drawer.Portal>
        <Drawer.Backdrop className="sheet-backdrop" />
        <Drawer.Viewport className="sheet-viewport">
          <Drawer.Popup className="sheet">
            <div className="sheet-handle" aria-hidden="true" />
            <Drawer.Content className="sheet-content">
              <div className="sheet-header">
                <Drawer.Title className="sheet-title">{title}</Drawer.Title>
                <SheetClose label={closeLabel} />
              </div>
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function SheetClose({ label }: { label: string }) {
  return (
    <Drawer.Close className="btn btn-secondary btn-icon sheet-close" aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </Drawer.Close>
  );
}
