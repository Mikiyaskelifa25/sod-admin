"use client";

import type { FormEvent, ReactNode } from "react";

export function ConfirmForm({
  action,
  id,
  status,
  direction,
  message,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  status?: string;
  direction?: number;
  message?: string;
  className?: string;
  children: ReactNode;
}) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (message && !window.confirm(message)) event.preventDefault();
  };

  return (
    <form action={action} onSubmit={handleSubmit}>
      <input type="hidden" name="id" value={id} />
      {status ? <input type="hidden" name="status" value={status} /> : null}
      {direction !== undefined ? (
        <input type="hidden" name="direction" value={direction} />
      ) : null}
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
