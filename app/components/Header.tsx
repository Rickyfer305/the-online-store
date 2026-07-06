import { Form, Link, NavLink, useSearchParams } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import { FOCUS_RING } from "~/lib/styles";
import { CartIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from "./Icons";

const NAV_LINKS = [{ to: "/", label: "Shop" }];

/** Pages referenced by the design that aren't part of this challenge's scope. */
const COMING_SOON_LINKS = ["About", "Contact", "Blog"];

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  `rounded-sm text-sm transition-colors ${FOCUS_RING} ${isActive ? "font-medium text-ink" : "text-ink-soft hover:text-ink"}`;

export function Header({ cartCount }: { cartCount: number }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const searchDetailsRef = useRef<HTMLDetailsElement>(null);
  const query = searchParams.get("q");

  // Close the search panel once a search navigation actually completes,
  // instead of on submit, so the browser still gets to read the field.
  useEffect(() => {
    if (searchDetailsRef.current) searchDetailsRef.current.open = false;
  }, [query]);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={`rounded-sm p-1 text-ink transition-transform active:scale-95 md:hidden ${FOCUS_RING}`}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
          <Link
            to="/"
            className={`rounded-sm font-display text-lg font-semibold uppercase tracking-wide text-ink ${FOCUS_RING}`}
            onClick={() => setMenuOpen(false)}
          >
            The Online Store
          </Link>
        </div>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.label} to={link.to} end className={navLinkClassName}>
              {link.label}
            </NavLink>
          ))}
          {COMING_SOON_LINKS.map((label) => (
            <span
              key={label}
              aria-disabled="true"
              title="Coming soon"
              className="cursor-default select-none text-sm text-ink-muted"
            >
              {label}
            </span>
          ))}
        </nav>

        <div className="flex items-center gap-4 text-ink">
          <details ref={searchDetailsRef} className="relative">
            <summary
              aria-label="Search"
              className={`list-none rounded-sm p-1 transition-colors hover:text-ink-muted [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}
            >
              <SearchIcon />
            </summary>
            <Form
              method="get"
              action="/"
              className="absolute right-0 top-full z-30 mt-2 flex w-64 max-w-[85vw] gap-2 border border-line bg-surface p-3 shadow-lg"
            >
              <label htmlFor="header-search" className="sr-only">
                Search products
              </label>
              <input
                id="header-search"
                type="search"
                name="q"
                defaultValue={query ?? ""}
                placeholder="Search products…"
                className="min-w-0 flex-1 rounded border border-line px-2 py-1.5 text-sm placeholder:text-ink-muted focus:border-ink focus:outline-none"
              />
              <button
                type="submit"
                className={`bg-ink px-3 py-1.5 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-95 ${FOCUS_RING}`}
              >
                Go
              </button>
            </Form>
          </details>
          <button
            type="button"
            aria-label="Account"
            className={`hidden rounded-sm p-1 transition-colors hover:text-ink-muted sm:block ${FOCUS_RING}`}
          >
            <UserIcon />
          </button>
          <Link
            to="/cart"
            aria-label={`Shopping cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
            className={`relative rounded-sm p-1 transition-colors hover:text-ink-muted ${FOCUS_RING}`}
            onClick={() => setMenuOpen(false)}
          >
            <CartIcon />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold leading-none text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-line bg-surface px-4 py-3 md:hidden" aria-label="Main mobile">
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.label}>
                <NavLink
                  to={link.to}
                  end
                  className={({ isActive }) =>
                    `block rounded px-2 py-2 text-sm hover:bg-surface-subtle hover:text-ink ${FOCUS_RING} ${
                      isActive ? "font-medium text-ink" : "text-ink-soft"
                    }`
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
            {COMING_SOON_LINKS.map((label) => (
              <li key={label}>
                <span
                  aria-disabled="true"
                  title="Coming soon"
                  className="block cursor-default select-none px-2 py-2 text-sm text-ink-muted"
                >
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
