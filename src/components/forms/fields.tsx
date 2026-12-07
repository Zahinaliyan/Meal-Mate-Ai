import type { InputHTMLAttributes, ReactNode } from "react";

import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";

/*
 * Form helpers used by the auth, onboarding and settings forms. Since
 * Thursday they are thin wrappers over src/components/ui, so the forms keep
 * the same props, ids and aria wiring (`${name}-hint`, `${name}-error`).
 */

type TextFieldProps = {
  name: string;
  label: string;
  errors?: string[];
  hint?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">;

export function TextField(props: TextFieldProps) {
  return <Input {...props} />;
}

/** Form-level error: announced immediately (role="alert"). */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <Alert variant="error">{message}</Alert>;
}

/**
 * Form-level success message. The live region is always in the page (even
 * when empty) so screen readers announce the message when it appears.
 */
export function FormStatus({ message }: { message?: string }) {
  return (
    <div role="status" aria-live="polite">
      {message ? (
        <Alert variant="success" live={false}>
          {message}
        </Alert>
      ) : null}
    </div>
  );
}
