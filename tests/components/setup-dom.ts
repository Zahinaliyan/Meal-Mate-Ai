import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/*
 * jsdom does not implement <dialog>.showModal()/close(). These minimal
 * stand-ins set the `open` state so Modal can be tested; focus trapping is
 * the browser's job and is covered by Playwright.
 */
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

afterEach(() => cleanup());
