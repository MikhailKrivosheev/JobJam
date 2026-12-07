'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { addChips, focusAfterRemoval } from '@/shared/lib/list-items';
import { cn } from '@/shared/lib/cn';
import type { FieldControlProps } from './form-field';

interface ChipsInputProps extends Partial<FieldControlProps> {
  value: readonly string[];
  onChange: (next: string[]) => void;
  onBlur?: () => void;
  placeholder?: string;
  max?: number;
  maxLength?: number;
  className?: string;
}

/** A list of short values: Enter or a comma adds, Backspace on an empty field removes the last. */
export function ChipsInput({
  value,
  onChange,
  onBlur,
  placeholder,
  max = 30,
  maxLength = 64,
  className,
  ...control
}: ChipsInputProps) {
  const t = useTranslations('common');
  const [text, setText] = useState('');
  const full = value.length >= max;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // The removed chip takes its focused "×" with it: focus moves on once the list re-renders.
  const pendingFocus = useRef<number | 'input' | null>(null);

  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target === 'input') {
      input.current?.focus();
      return;
    }
    root.current?.querySelectorAll<HTMLButtonElement>('[data-chip-remove]')[target]?.focus();
  }, [value]);

  function commit() {
    if (!text.trim()) return;
    onChange(addChips(value, text, { max, maxLength }));
    setText('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      ref={root}
      className={cn(
        'flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-control border border-input bg-surface px-1.5 py-1 transition-colors',
        'focus-within:border-ring focus-within:ring-1 focus-within:ring-ring hover:border-surface-hover',
        control['aria-invalid'] &&
          'border-danger focus-within:border-danger focus-within:ring-danger',
        className,
      )}
    >
      {value.length > 0 && (
        <ul className="contents">
          {value.map((item, index) => (
            <li
              key={item}
              className="inline-flex h-6 max-w-full items-center gap-1 rounded-item bg-surface-raised pr-0.5 pl-2 text-sm text-foreground/90"
            >
              <span className="truncate">{item}</span>
              <button
                type="button"
                data-chip-remove
                aria-label={t('removeItem', { item })}
                className="focus-ring inline-flex size-5 shrink-0 items-center justify-center rounded-mark text-subtle hover:bg-surface-hover hover:text-foreground"
                onClick={() => {
                  pendingFocus.current = focusAfterRemoval(index, value.length - 1);
                  onChange(value.filter((entry) => entry !== item));
                }}
              >
                <X aria-hidden className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        {...control}
        ref={input}
        value={text}
        // Read-only, not disabled: a disabled field would drop focus as the last chip fills the list.
        readOnly={full}
        maxLength={maxLength * 4}
        placeholder={full ? t('listFull') : placeholder}
        enterKeyHint="enter"
        className="h-7 min-w-24 flex-1 bg-transparent px-1.5 text-lg text-foreground outline-none placeholder:text-subtle read-only:cursor-not-allowed sm:text-base"
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          commit();
          onBlur?.();
        }}
      />
    </div>
  );
}
