import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ThemePicker } from "@/modules/identity/presentation/theme";

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

it("starts from the document theme and stores an explicit selection", async () => {
  document.documentElement.dataset.theme = "dark";
  render(<ThemePicker />);
  const picker = screen.getByRole("combobox", { name: "Tema" });
  expect(screen.getByText("Tema").getAttribute("aria-hidden")).toBe("true");
  expect(picker.textContent).toContain("Escuro");
  fireEvent.click(picker);
  fireEvent.click(await screen.findByRole("option", { name: "Claro" }));
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(localStorage.getItem("finance-theme")).toBe("light");
});

it("defaults to the system and still applies the choice when storage is denied", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("storage denied");
  });
  render(<ThemePicker />);
  const picker = screen.getByRole("combobox", { name: "Tema" });
  expect(picker.textContent).toContain("Sistema");
  fireEvent.click(picker);
  fireEvent.click(await screen.findByRole("option", { name: "Escuro" }));
  expect(document.documentElement.dataset.theme).toBe("dark");
});
