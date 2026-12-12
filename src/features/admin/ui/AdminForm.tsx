'use client';

import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { FieldError } from '@/shared/ui';
import type { Result } from '@/shared/result';

type AdminAction = (prev: Result<string> | null, form: FormData) => Promise<Result<string>>;

const Pending = createContext(false);

/**
 * Small form for one admin action. Submits through a transition (so typed text survives an error),
 * shows the server's Spanish message under it, and clears text fields after a success.
 */
export function AdminForm({
  action,
  children,
  className = '',
  resetOnSuccess = true,
}: {
  action: AdminAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter;
        const data = new FormData(e.currentTarget, submitter);
        startTransition(() => dispatch(data));
      }}
    >
      <Pending.Provider value={pending}>{children}</Pending.Provider>
      {state && !state.ok && <FieldError message={state.error.message} />}
      {state?.ok && (
        <p role="status" className="mt-1 text-xs text-ok">
          {state.data}
        </p>
      )}
    </form>
  );
}

/** Submit button that disables itself while its form is saving. Use name/value to send a choice. */
export function AdminSubmit({
  children,
  variant = 'ghost',
  name,
  value,
}: {
  children: React.ReactNode;
  variant?: 'primary' | 'ghost' | 'danger';
  name?: string;
  value?: string;
}) {
  const pending = useContext(Pending);
  const look =
    variant === 'primary'
      ? 'bg-ink text-canvas hover:bg-white'
      : variant === 'danger'
        ? 'border border-bad/40 text-bad hover:border-bad'
        : 'border border-line text-ink-2 hover:border-white/20 hover:text-ink';
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`inline-flex items-center justify-center rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${look}`}
    >
      {children}
    </button>
  );
}
