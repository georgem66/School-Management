"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-types";

/**
 * Client helper for calling a server action from a form while tracking
 * pending/error/success state and refreshing server components on success.
 */
export function useActionSubmit<T = undefined>(
  action: (prevState: ActionResult<T> | null, formData: FormData) => Promise<ActionResult<T>>,
  options?: {
    onSuccess?: (data: T | undefined, message: string | undefined) => void;
    refresh?: boolean;
    close?: () => void;
  }
) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<ActionResult<T> | null>(null);

  function submit(formData: FormData) {
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      try {
        const res = await action(null, formData);
        setResult(res);
        if (res.ok) {
          if (options?.refresh !== false) router.refresh();
          options?.onSuccess?.(res.data, res.message);
          options?.close?.();
        } else {
          setError(res.error);
          setFieldErrors(res.fieldErrors ?? {});
        }
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  function reset() {
    setError(null);
    setFieldErrors({});
    setResult(null);
  }

  return { pending, error, fieldErrors, result, submit, reset };
}
