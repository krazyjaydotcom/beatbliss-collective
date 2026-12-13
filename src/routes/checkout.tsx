import { createFileRoute, Outlet } from "@tanstack/react-router";

// Render checkout and its return screen independently; payment logic stays in the index.
export const Route = createFileRoute("/checkout")({ component: Outlet });
