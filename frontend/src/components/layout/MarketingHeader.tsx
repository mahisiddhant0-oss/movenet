import { ArrowLeft, Menu, Route, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useState } from "react";

const navigationItems = [
  { label: "How it works", to: "/how-it-works" },
  { label: "For shippers", to: "/solutions/shippers" },
  { label: "For agencies", to: "/solutions/agencies" },
  { label: "About", to: "/about" }
] as const;

const publicPaths = [
  "/",
  "/how-it-works",
  "/solutions/shippers",
  "/solutions/agencies",
  "/about"
];

const Brand = () => {
  return (
    <Link className="flex items-center gap-3" to="/">
      <span className="flex size-10 items-center justify-center border-2 border-movenet-forest bg-movenet-forest text-white">
        <Route aria-hidden="true" className="size-5" />
      </span>

      <span className="min-w-0">
        <span className="block text-base font-bold tracking-[-0.04em] text-movenet-forest">
          MoveNet
        </span>
        <span className="block text-xs font-medium text-movenet-muted">
          Better loads. Fewer empty miles.
        </span>
      </span>
    </Link>
  );
};

export const MarketingHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const isPublicPage = publicPaths.includes(location.pathname);

  const closeMobileNavigation = () => {
    setIsMenuOpen(false);
  };

  if (!isPublicPage) {
    return (
      <header className="border-b-2 border-movenet-forest bg-white">
        <div className="movenet-site-container flex items-center justify-between py-4">
          <Brand />

          <Link
            className="inline-flex items-center gap-2 border-b-2 border-transparent px-1 py-2 text-sm font-semibold text-movenet-forest hover:border-movenet-emerald"
            to="/"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to home
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b-2 border-movenet-forest bg-white">
      <div className="movenet-site-container flex items-center justify-between py-4">
        <Brand />

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {navigationItems.map((item) => (
            <NavLink
              className={({ isActive }) =>
                [
                  "border-b-2 border-transparent px-3 py-2 text-sm font-medium",
                  isActive
                    ? "border-movenet-emerald text-movenet-forest"
                    : "text-movenet-muted hover:border-movenet-border hover:text-movenet-forest"
                ].join(" ")
              }
              key={item.to}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            className="border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-movenet-forest hover:border-movenet-emerald"
            to="/login"
          >
            Sign in
          </Link>

          <Link
            className="border-2 border-movenet-forest bg-movenet-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-movenet-emerald"
            to="/register"
          >
            Get started
          </Link>
        </div>

        <button
          aria-controls="mobile-navigation"
          aria-expanded={isMenuOpen}
          aria-label={
            isMenuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex size-10 items-center justify-center border-2 border-movenet-forest text-movenet-forest hover:bg-movenet-mint md:hidden"
          onClick={() => setIsMenuOpen((currentValue) => !currentValue)}
          type="button"
        >
          {isMenuOpen ? (
            <X aria-hidden="true" className="size-5" />
          ) : (
            <Menu aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>

      <div
        className={
          isMenuOpen
            ? "border-t-2 border-movenet-forest bg-white px-6 py-4 md:hidden"
            : "hidden"
        }
        id="mobile-navigation"
      >
        <nav
          aria-label="Mobile navigation"
          className="mx-auto grid max-w-7xl gap-2"
        >
          {navigationItems.map((item) => (
            <NavLink
              className={({ isActive }) =>
                [
                  "border-l-2 border-transparent px-4 py-3 text-sm font-semibold",
                  isActive
                    ? "border-movenet-emerald bg-movenet-mint text-movenet-forest"
                    : "text-movenet-forest hover:border-movenet-border hover:bg-movenet-mint"
                ].join(" ")
              }
              key={item.to}
              onClick={closeMobileNavigation}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}

          <Link
            className="mt-2 border-2 border-movenet-forest px-4 py-3 text-center text-sm font-semibold text-movenet-forest hover:bg-movenet-mint"
            onClick={closeMobileNavigation}
            to="/login"
          >
            Sign in
          </Link>

          <Link
            className="border-2 border-movenet-forest bg-movenet-forest px-4 py-3 text-center text-sm font-semibold text-white hover:bg-movenet-emerald"
            onClick={closeMobileNavigation}
            to="/register"
          >
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
};
