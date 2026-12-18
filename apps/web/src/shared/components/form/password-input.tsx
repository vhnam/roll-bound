'use client';

import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useState, type ComponentProps, type KeyboardEvent } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { Input } from '@roll-bound/ui/components/input';

/** A password Input with a Show/Hide button, and a note while Caps Lock is on. */
export function PasswordInput({
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, 'type'>) {
  const translate = useTranslations('common');
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const checkCapsLock = (event: KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(event.getModifierState('CapsLock'));

  return (
    <>
      <div className="relative">
        <Input
          {...props}
          type={visible ? 'text' : 'password'}
          className={cn('pr-9', className)}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          // Centred with my-auto, not a translate: the press effect would replace it.
          className="absolute inset-y-0 right-0.5 my-auto active:not-aria-[haspopup]:translate-y-0"
          // One fixed name; aria-pressed carries the state.
          aria-label={translate('showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((shown) => !shown)}
        >
          {visible ? <IconEyeOff /> : <IconEye />}
        </Button>
      </div>
      {capsLock && (
        <p role="status" className="text-xs text-muted-foreground">
          {translate('capsLock')}
        </p>
      )}
    </>
  );
}
