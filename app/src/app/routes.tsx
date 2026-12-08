import { createBrowserRouter } from "react-router";
import { SiteLayout } from "./SiteLayout";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: SiteLayout,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("../pages/home")).default,
        }),
      },
      {
        path: "characters",
        lazy: async () => ({
          Component: (await import("../pages/characters")).default,
        }),
      },
      {
        path: "episodes",
        lazy: async () => ({
          Component: (await import("../pages/episodes")).default,
        }),
      },
      {
        path: "locations",
        lazy: async () => ({
          Component: (await import("../pages/locations")).default,
        }),
      },
      {
        path: "fan-art",
        lazy: async () => ({
          Component: (await import("../pages/fan-art")).default,
        }),
      },
      {
        path: "admin",
        lazy: async () => ({
          Component: (await import("../pages/admin")).default,
        }),
      },
      {
        path: "users/:id",
        lazy: async () => ({
          Component: (await import("../pages/user")).default,
        }),
      },
      {
        path: "profile",
        lazy: async () => ({
          Component: (await import("../pages/profile")).default,
        }),
      },
      {
        path: "login",
        lazy: async () => ({
          Component: (await import("../pages/login")).default,
        }),
      },
      {
        path: "*",
        lazy: async () => ({
          Component: (await import("../pages/not-found")).default,
        }),
      },
    ],
  },
]);
