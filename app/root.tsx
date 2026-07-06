import type { LinksFunction, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useRouteError,
  useRouteLoaderData,
} from "@remix-run/react";
import { Header } from "~/components/Header";
import { getCart } from "~/lib/cart.server";
import { FOCUS_RING } from "~/lib/styles";
import styles from "~/tailwind.css?url";

export const links: LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Oswald:wght@500;600&display=swap",
  },
  { rel: "stylesheet", href: styles },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const cart = await getCart(request);
  return json({ cartCount: cart.count });
}

function Document({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { cartCount } = useLoaderData<typeof loader>();
  return (
    <Document>
      <Header cartCount={cartCount} />
      <Outlet />
    </Document>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const rootData = useRouteLoaderData<typeof loader>("root");

  const heading = isRouteErrorResponse(error)
    ? error.status === 404
      ? "Page not found"
      : "Something went wrong"
    : "Something went wrong";
  const message = isRouteErrorResponse(error)
    ? typeof error.data === "string" && error.data
      ? error.data
      : "The page you are looking for does not exist."
    : "An unexpected error occurred. Please try again.";

  return (
    <Document>
      <Header cartCount={rootData?.cartCount ?? 0} />
      <main className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-20 sm:px-6">
        <h1 className="font-display text-3xl font-semibold uppercase tracking-wide">{heading}</h1>
        <p className="text-ink-soft">{message}</p>
        <Link
          to="/"
          className={`bg-ink px-6 py-2.5 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-95 ${FOCUS_RING}`}
        >
          Back to the store
        </Link>
      </main>
    </Document>
  );
}
