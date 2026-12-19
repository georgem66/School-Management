"use client";

import { Loader2 } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import type { ActionResult } from "@/lib/action-types";
import { Button, type ButtonProps } from "./button";
import { FormError, FormSuccess } from "./form";
import { useActionSubmit } from "./use-action";

/**
 * Client form wrapper for server actions. Renders error/success feedback and a
 * pending-aware submit button. Works for any `(prevState, formData) => ActionResult`.
 */
export function ActionForm<T = undefined>({
  action,
  children,
  submitLabel = "Save",
  pendingLabel = "Saving…",
  submitVariant = "primary",
  submitSize = "md",
  submitClassName,
  footer,
  className,
  successTone = "success",
  refresh = true,
  hideSubmit = false,
  onSuccess,
}: {
  action: (prevState: ActionResult<T> | null, formData: FormData) => Promise<ActionResult<T>>;
  children: ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  submitVariant?: ButtonProps["variant"];
  submitSize?: ButtonProps["size"];
  submitClassName?: string;
  footer?: ReactNode;
  className?: string;
  successTone?: "success";
  refresh?: boolean;
  hideSubmit?: boolean;
  onSuccess?: (data: T | undefined, message: string | undefined) => void;
}) {
  const { pending, error, result, submit } = useActionSubmit<T>(action, { refresh, onSuccess });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form className={className} onSubmit={handleSubmit} noValidate={false}>
      <div className="space-y-4">{children}</div>
      <div className="mt-4 space-y-3 empty:mt-0 empty:hidden">
        {error ? <FormError message={error} /> : null}
        {!error && result?.ok && result.message && successTone === "success" ? (
          <FormSuccess message={result.message} />
        ) : null}
      </div>
      {hideSubmit ? null : (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="submit" variant={submitVariant} size={submitSize} className={submitClassName} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {pending ? pendingLabel : submitLabel}
          </Button>
          {footer}
        </div>
      )}
    </form>
  );
}
