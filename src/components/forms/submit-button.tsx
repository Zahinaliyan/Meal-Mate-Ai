"use client";

import { useFormStatus } from "react-dom";

import { Button, type ButtonVariant } from "@/components/ui/button";

/** Submit button that shows a pending state while its form's action runs. */
export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  fullWidth,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: ButtonVariant;
  fullWidth?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} fullWidth={fullWidth} loading={pending} loadingLabel={pendingLabel ?? "Working…"}>
      {children}
    </Button>
  );
}
