import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'small' | 'medium' | 'large' | 'xl';

interface Look {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}

/** The extension's button classes (`.btn` in extension.css), for a button or a link. */
export function buttonClass({ variant = 'secondary', size = 'medium', block }: Look, extra = '') {
  return ['btn', `btn-${variant}`, size !== 'medium' && `btn-${size}`, block && 'btn-block', extra]
    .filter(Boolean)
    .join(' ');
}

/** An action on this page. Base UI's Button: keyboard and disabled states done right. */
export function Button({
  variant,
  size,
  block,
  className,
  ...props
}: Look & Omit<ComponentProps<typeof BaseButton>, 'className'> & { className?: string }) {
  return <BaseButton className={buttonClass({ variant, size, block }, className)} {...props} />;
}

/**
 * A link that looks like a button. Base UI keeps links as links (`<a>` has its own semantics),
 * so this is a plain anchor with the button's look.
 */
export function LinkButton({
  variant,
  size,
  block,
  className,
  ...props
}: Look & ComponentProps<'a'>) {
  return <a className={buttonClass({ variant, size, block }, className)} {...props} />;
}
