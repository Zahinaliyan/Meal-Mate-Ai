"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, type ButtonSize } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { ActionResult } from "@/lib/validation/form";

/**
 * A button that opens a confirmation dialog, then runs `action` (a server
 * action bound to the item's id). On success the action redirects; a
 * returned error is shown inside the dialog.
 */
export function ConfirmDeleteButton({
  action,
  label,
  title,
  description,
  confirmLabel,
  size = "md",
}: {
  action: () => Promise<ActionResult>;
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  size?: ButtonSize;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState<ActionResult | null>(() => action(), null);
  const error = state && !state.ok ? state.formError : undefined;

  return (
    <>
      <Button
        variant="ghost"
        size={size}
        onClick={() => setOpen(true)}
        icon={<Trash2 aria-hidden="true" className="size-5" strokeWidth={1.5} />}
      >
        {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <form action={formAction}>
              <Button type="submit" variant="danger" loading={isPending} loadingLabel="Deleting…">
                {confirmLabel}
              </Button>
            </form>
          </>
        }
      >
        {error ? <Alert variant="error">{error}</Alert> : null}
      </Modal>
    </>
  );
}
