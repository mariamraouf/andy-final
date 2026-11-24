import { useCallback, useState } from "react";

/**
 * Submit a plain HTML form to one of our own JSON endpoints.
 *
 * A deliberately small stand-in for Formspree's `useForm`, shaped so the markup
 * around it barely changes: the inputs stay uncontrolled and are read with
 * FormData on submit.
 */
export type FormPostState = {
  submitting: boolean;
  succeeded: boolean;
  /**
   * A sentence fit to show a visitor. Our endpoints return their own wording,
   * so this is never a raw framework or provider error.
   */
  error: string | null;
};

const FALLBACK =
  "Something went wrong sending that. Please try again, or call us on +1 888-619-3580.";

export const useFormPost = (
  endpoint: string,
): [FormPostState, (e: React.FormEvent<HTMLFormElement>) => void] => {
  const [state, setState] = useState<FormPostState>({
    submitting: false,
    succeeded: false,
    error: null,
  });

  const submit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      // Read synchronously. `currentTarget` is only valid during dispatch, so
      // reaching for it after the first await would find null.
      const form = e.currentTarget;
      const data = new FormData(form);

      setState((prev) => {
        if (prev.submitting) return prev;
        return { submitting: true, succeeded: false, error: null };
      });

      const payload: Record<string, unknown> = {};
      data.forEach((value, key) => {
        if (typeof value === "string") payload[key] = value;
      });

      // An unchecked box is simply absent from FormData, which would read as
      // "not provided" rather than "declined". Send the answer either way.
      if (form.querySelector('input[name="marketingOptIn"]')) {
        payload.marketingOptIn = data.has("marketingOptIn");
      }

      void (async () => {
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok || body?.ok !== true) {
            setState({
              submitting: false,
              succeeded: false,
              error: typeof body?.error === "string" && body.error ? body.error : FALLBACK,
            });
            return;
          }
          setState({ submitting: false, succeeded: true, error: null });
        } catch {
          // Offline, or the request never arrived. The visitor is given the
          // phone number rather than a retry that may fail the same way.
          setState({ submitting: false, succeeded: false, error: FALLBACK });
        }
      })();
    },
    [endpoint],
  );

  return [state, submit];
};
