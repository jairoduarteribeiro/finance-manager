import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ThemePicker } from "@/modules/identity/presentation/theme";

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

it("starts from the document theme and stores an explicit selection", () => {
  document.documentElement.dataset.theme = "dark";
  render(<ThemePicker />);
  const picker = screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Tema",
  });
  expect(picker.value).toBe("dark");
  fireEvent.change(picker, { target: { value: "light" } });
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(localStorage.getItem("finance-theme")).toBe("light");
});

it("defaults to the system and still applies the choice when storage is denied", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("storage denied");
  });
  render(<ThemePicker />);
  const picker = screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Tema",
  });
  expect(picker.value).toBe("system");
  fireEvent.change(picker, { target: { value: "dark" } });
  expect(document.documentElement.dataset.theme).toBe("dark");
});
