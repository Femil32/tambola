import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ThemeToggle } from "./ThemeToggle";

// Mock next-themes
const mockSetTheme = vi.fn();
vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: "light",
    resolvedTheme: "light",
    setTheme: mockSetTheme,
  }),
}));

describe("ThemeToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<ThemeToggle />);
    // Initial render is a disabled button due to mounted check
    // Need to wait for useEffect? But in test env with simple render,
    // we might need to simulate the mounted state or rely on the effect running.
    // The component sets mounted=true in useEffect.
    // Testing library's render usually runs effects.

    // Check for button presence
    const button = screen.getByRole("button");
    expect(button).toBeInTheDocument();
  });

  it("toggles theme on click", () => {
    render(<ThemeToggle />);
    const button = screen.getByRole("button");

    // Should be enabled after mount
    // Note: In real browser environment, it waits for mount.
    // In vitest/jsdom, useEffect runs synchronously or near-synchronously after render.

    fireEvent.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith("dark");
  });

  it("has accessible label", () => {
    render(<ThemeToggle />);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute(
      "aria-label",
      "Switch to dark mode",
    );
  });
});
