import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    register: vi.fn(),
    user: null,
    loading: false,
  }),
}));

describe("Auth UI Smoke Tests (#10, #12)", () => {
  it("renders Google sign-in button and toggles password visibility on LoginPage", () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /google/i })).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password/i) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const toggleBtn = screen.getByRole("button", { name: /show password|toggle password/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe("text");
  });

  it("renders Google sign-in button and toggles password visibility on RegisterPage", () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /google/i })).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password/i) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const toggleBtn = screen.getByRole("button", { name: /show password|toggle password/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe("text");
  });
});
