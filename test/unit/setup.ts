import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

class MockResizeObserver {
  observe() {
    // No-op in jsdom.
  }
  unobserve() {
    // No-op in jsdom.
  }
  disconnect() {
    // No-op in jsdom.
  }
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = MockResizeObserver;
}
Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
  value: () => undefined,
  configurable: true,
});
Object.defineProperty(HTMLElement.prototype, "hasPointerCapture", {
  value: () => false,
  configurable: true,
});
Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
  value: () => undefined,
  configurable: true,
});
Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", {
  value: () => undefined,
  configurable: true,
});
if (typeof document !== "undefined" && !("elementFromPoint" in document)) {
  Object.defineProperty(document, "elementFromPoint", {
    value: () => null,
    configurable: true,
  });
}

afterEach(cleanup);
