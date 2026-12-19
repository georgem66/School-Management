export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export type FormAction<T = unknown> = (formData: FormData) => Promise<ActionResult<T>>;

export interface AuthFormState {
  error?: string;
  notice?: string;
}

export const EMPTY_AUTH_STATE: AuthFormState = {};
