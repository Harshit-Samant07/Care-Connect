import { createBrowserRouter, RouterProvider } from "react-router-dom";
import App from "./Layout";
import Browse from "../pages/Browse";
import { AppError, NotFound } from "../pages/NotFound";
import { AuthProvider, Protected } from "../state/auth";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <AppError />,
    hydrateFallbackElement: <p className="page-note">Loading…</p>,
    children: [
      { index: true, element: <Browse /> },
      { path: "how-it-works", lazy: async () => ({ Component: (await import("../pages/About")).default }) },
      { path: "login", lazy: async () => ({ Component: (await import("../pages/Login")).default }) },
      { path: "item/:id", lazy: async () => ({ Component: (await import("../pages/ItemDetails")).default }) },
      {
        path: "dashboard",
        lazy: async () => {
          const { default: Page } = await import("../pages/Dashboard");
          return { element: <Protected><Page /></Protected> };
        },
      },
      {
        path: "add-medicine",
        lazy: async () => {
          const { default: Page } = await import("../pages/AddMedicine");
          return { element: <Protected><Page /></Protected> };
        },
      },
      {
        path: "profile",
        lazy: async () => {
          const { default: Page } = await import("../pages/Profile");
          return { element: <Protected><Page /></Protected> };
        },
      },
      {
        path: "admin",
        lazy: async () => {
          const { default: Page } = await import("../pages/Admin");
          return { element: <Protected admin><Page /></Protected> };
        },
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function Root() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
