// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Alert } from "@/components/ui/alert";
import { Badge, StatusPill } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Progress } from "@/components/ui/progress";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

import "./setup-dom";

describe("Button", () => {
  it("is a real button that responds to Enter and Space", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveProperty("type", "button");
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("is disabled and busy while loading", async () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingLabel="Saving…" onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Saving…" });
    expect(button).toHaveProperty("disabled", true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses the primary token colours by default and supports variants", () => {
    render(
      <>
        <Button>Primary</Button>
        <Button variant="ghost">Ghost</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Primary" }).className).toContain("bg-terracotta-600");
    expect(screen.getByRole("button", { name: "Ghost" }).className).toContain("border-sage-600");
  });

  it("ButtonLink renders a link", () => {
    render(<ButtonLink href="/planner">Plan my week</ButtonLink>);
    expect(screen.getByRole("link", { name: "Plan my week" }).getAttribute("href")).toBe("/planner");
  });
});

describe("Input and Select", () => {
  it("label, hint and error are tied to the control", () => {
    render(<Input name="email" label="Email" hint="We never share it." errors={["Enter a valid email."]} />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("email-hint email-error");
    expect(document.getElementById("email-error")?.textContent).toContain("Enter a valid email.");
    expect(input.className).toContain("border-danger");
  });

  it("has no error state without errors", () => {
    render(<Input name="email" label="Email" />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();
  });

  it("Select starts on the empty option and can be changed by keyboard", async () => {
    const user = userEvent.setup();
    render(
      <Select name="currency" label="Currency" defaultValue="">
        <option value="">Choose a currency</option>
        <option value="USD">USD</option>
      </Select>,
    );
    const select = screen.getByLabelText<HTMLSelectElement>("Currency");
    expect(select.value).toBe("");
    await user.selectOptions(select, "USD");
    expect(select.value).toBe("USD");
  });
});

describe("ChoiceGroup", () => {
  const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
    { value: "c", label: "Gamma" },
  ];

  it("starts with nothing selected", () => {
    render(<ChoiceGroup name="pick" legend="Pick" options={options} multiple={false} selected={[]} />);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveProperty("checked", false);
    }
  });

  it("radios: arrow keys move the single selection", async () => {
    const user = userEvent.setup();
    render(<ChoiceGroup name="pick" legend="Pick" options={options} multiple={false} selected={[]} />);
    await user.click(screen.getByLabelText("Alpha"));
    await user.keyboard("{ArrowDown}");
    expect(screen.getByLabelText("Beta")).toHaveProperty("checked", true);
    expect(screen.getByLabelText("Alpha")).toHaveProperty("checked", false);
  });

  it("checkboxes: Space toggles and several stay checked", async () => {
    const user = userEvent.setup();
    render(<ChoiceGroup name="many" legend="Many" options={options} multiple selected={["c"]} />);
    expect(screen.getByLabelText("Gamma")).toHaveProperty("checked", true);
    await user.click(screen.getByLabelText("Alpha"));
    screen.getByLabelText("Beta").focus();
    await user.keyboard(" ");
    expect(screen.getAllByRole("checkbox").filter((c) => (c as HTMLInputElement).checked)).toHaveLength(3);
  });

  it("wires errors to the fieldset and marks the first input invalid", () => {
    render(
      <ChoiceGroup name="pick" legend="Pick" options={options} multiple={false} selected={[]} errors={["Choose one."]} />,
    );
    const group = screen.getByRole("radiogroup", { name: "Pick" });
    expect(group.getAttribute("aria-describedby")).toBe("pick-error");
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByLabelText("Alpha").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByLabelText("Beta").getAttribute("aria-invalid")).toBeNull();
  });
});

describe("Modal", () => {
  function Harness({ onClose }: { onClose?: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <Modal
          open={open}
          onClose={() => {
            onClose?.();
            setOpen(false);
          }}
          title="Remove meal?"
          description="This cannot be undone."
          footer={<Button onClick={() => setOpen(false)}>Confirm</Button>}
        />
      </>
    );
  }

  it("opens with a labelled dialog, closes on Escape and returns focus", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Open" });
    await user.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Remove meal?" });
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();

    screen.getByRole("button", { name: "Close" }).focus();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it("the close button closes it", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog", { hidden: true }).hasAttribute("open")).toBe(false);
  });
});

describe("display components", () => {
  it("Alert: errors use role=alert, others role=status", () => {
    render(
      <>
        <Alert variant="error" title="Could not save" />
        <Alert variant="success">Saved</Alert>
      </>,
    );
    expect(screen.getByRole("alert").textContent).toContain("Could not save");
    expect(screen.getByRole("status").textContent).toContain("Saved");
  });

  it("StatusPill shows text, not colour alone, with the text-safe colour", () => {
    render(<StatusPill tone="warning">Near budget</StatusPill>);
    const pill = screen.getByText("Near budget");
    expect(pill.className).toContain("text-warning-text");
    expect(pill.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("Badge renders its label", () => {
    render(<Badge variant="ai">AI suggested</Badge>);
    expect(screen.getByText("AI suggested")).toBeTruthy();
  });

  it("Progress exposes value, range and text, and clamps out-of-range values", () => {
    render(<Progress value={150} max={100} label="Budget used" valueText="150% of budget" tone="danger" />);
    const bar = screen.getByRole("progressbar", { name: "Budget used" });
    expect(bar.getAttribute("aria-valuenow")).toBe("100");
    expect(bar.getAttribute("aria-valuetext")).toBe("150% of budget");
  });

  it("Progress never divides by zero", () => {
    render(<Progress value={5} max={0} label="Empty" />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuemax")).toBe("1");
  });

  it("EmptyState has a heading, one sentence and one action", () => {
    render(
      <EmptyState
        icon={CalendarDays}
        title="No meals today"
        description="Plan your week to see today's meals here."
        action={<ButtonLink href="/planner">Plan my week</ButtonLink>}
      />,
    );
    expect(screen.getByRole("heading", { name: "No meals today" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plan my week" })).toBeTruthy();
  });

  it("Card renders a labelled section", () => {
    render(
      <Card aria-labelledby="t">
        <CardHeader title="Budget" titleId="t" />
      </Card>,
    );
    expect(screen.getByRole("region", { name: "Budget" })).toBeTruthy();
  });

  it("Skeleton is hidden from screen readers; LoadingRegion announces", () => {
    render(
      <LoadingRegion label="Loading dashboard">
        <Skeleton className="h-4" />
      </LoadingRegion>,
    );
    expect(screen.getByRole("status").textContent).toContain("Loading dashboard");
    expect(document.querySelector("[aria-hidden='true']")).toBeTruthy();
  });
});
