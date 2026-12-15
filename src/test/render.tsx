import type { ReactElement, ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AuthProvider } from "../core/auth/AuthContext";
import { ThemeProvider } from "../core/theme/ThemeContext";
import { routes } from "../routes";
import { makeTestQueryClient } from "./renderHook";

/** render() wrapped in a fresh QueryClientProvider (for components that use
 *  react-query hooks). Returns the client alongside RTL's result. */
export function renderWithClient(ui: ReactElement) {
  const client = makeTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...render(ui, { wrapper }) };
}

/** Mount the real route tree under a memory router + the app's providers. */
export function renderApp(initialEntries: string[]) {
  const client = makeTestQueryClient();
  const router = createMemoryRouter(routes, { initialEntries });
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return { router };
}
