import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StudentDashboard from "../pages/StudentDashboard";
import EventDetailsPage from "../pages/EventDetailsPage";
import * as eventsApi from "../api/events";

vi.mock("../api/events", () => ({
  getAllEvents: vi.fn(),
  getMyRegistrations: vi.fn(),
  getEventById: vi.fn(),
  registerForEvent: vi.fn(),
  unregisterFromEvent: vi.fn(),
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 10, name: "Rohan Verma", email: "rohan@campus.edu", role: "student", is_approved: true },
    logout: vi.fn(),
  }),
}));

const openEvent = {
  id: 1,
  title: "AI & Cloud Summit",
  description: "Learn cloud architecture",
  event_type: "Workshop",
  venue: "Main Hall",
  event_date: new Date(Date.now() + 86400_000 * 5).toISOString(),
  registration_deadline: new Date(Date.now() + 86400_000 * 2).toISOString(),
  max_participants: 100,
  registered_count: 25,
  custom_fields: [
    { name: "github_url", label: "GitHub Profile", field_type: "text" as const, required: true, options: [] },
  ],
  created_by: 1,
};

const closedEvent = {
  ...openEvent,
  id: 2,
  title: "Expired Legacy Workshop",
  registration_deadline: new Date(Date.now() - 86400_000).toISOString(),
};

describe("Events Search, Closed Filtering & Registration UX (#7, #10, #15, #18)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventsApi.getAllEvents).mockResolvedValue([openEvent, closedEvent]);
    vi.mocked(eventsApi.getMyRegistrations).mockResolvedValue([]);
    vi.mocked(eventsApi.getEventById).mockResolvedValue(openEvent);
    vi.mocked(eventsApi.registerForEvent).mockResolvedValue({
      id: 99,
      event_id: 1,
      user_id: 10,
      registered_at: new Date().toISOString(),
      custom_responses: { github_url: "https://github.com/rohan" },
    });
  });

  it("separates closed events and triggers search query filtering on StudentDashboard", async () => {
    render(
      <MemoryRouter>
        <StudentDashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText("AI & Cloud Summit")).toBeInTheDocument();
    expect(screen.getByText("Expired Legacy Workshop")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: "Cloud" } });
    fireEvent.submit(searchInput.closest("form") || searchInput);

    await waitFor(() => {
      expect(eventsApi.getAllEvents).toHaveBeenCalledWith(
        expect.objectContaining({ q: "Cloud" })
      );
    });
  });

  it("renders custom registration fields and submits confirmation on EventDetailsPage", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={["/events/1"]}>
        <Routes>
          <Route path="/events/:id" element={<EventDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("AI & Cloud Summit")).toBeInTheDocument();
    const customInput = screen.getByLabelText(/GitHub Profile/i);
    fireEvent.change(customInput, { target: { value: "https://github.com/rohan" } });

    const registerBtn = screen.getByRole("button", { name: /register/i });
    fireEvent.click(registerBtn);

    await waitFor(() => {
      expect(eventsApi.registerForEvent).toHaveBeenCalledWith(1, {
        github_url: "https://github.com/rohan",
      });
    });
  });
});
