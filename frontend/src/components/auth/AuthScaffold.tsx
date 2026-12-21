import {
  BadgeCheck,
  Layers3,
  MapPin,
  Navigation,
  ShieldCheck
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

type AuthScaffoldProps = {
  children: ReactNode;
};

const trustPoints = [
  {
    description: "Trusted shippers and carriers, business-verified.",
    Icon: BadgeCheck,
    title: "Verified participants"
  },
  {
    description: "Compare competitive, upfront pricing.",
    Icon: Layers3,
    title: "Transparent bids"
  },
  {
    description: "Real-time updates from pickup to delivery.",
    Icon: MapPin,
    title: "Live shipment tracking"
  }
];

export const MoveNetBrand = ({ inverse = false }: { inverse?: boolean }) => (
  <Link
    aria-label="MoveNet home"
    className="inline-flex items-center gap-3 rounded-lg"
    to="/"
  >
    <span className="relative flex h-9 w-12 items-center" aria-hidden="true">
      <span className="absolute left-0 h-5 w-5 rotate-45 border-r-[7px] border-t-[7px] border-movenet-emerald" />
      <span className="absolute left-3 h-5 w-5 rotate-45 border-r-[7px] border-t-[7px] border-movenet-emerald" />
    </span>
    <span
      className={`text-2xl font-extrabold tracking-[-0.045em] ${
        inverse ? "text-white" : "text-movenet-forest"
      }`}
    >
      MoveNet
    </span>
  </Link>
);
export const AuthScaffold = ({ children }: AuthScaffoldProps) => (
  <main className="grid min-h-screen bg-movenet-surface lg:grid-cols-[44%_56%]">
    <aside className="movenet-auth-grid relative hidden min-h-screen overflow-hidden bg-movenet-forest px-12 py-11 text-white lg:flex lg:flex-col xl:px-16 xl:py-14">
      <div className="relative z-10">
        <MoveNetBrand inverse />

        <h1 className="mt-20 max-w-lg text-5xl font-extrabold leading-[1.04] tracking-[-0.05em] xl:text-6xl">
          Freight moves
          <span className="block">better together.</span>
        </h1>

        <div className="mt-7 h-1 w-48 rounded-full bg-movenet-emerald" />

        <div className="mt-12 space-y-7">
          {trustPoints.map(({ description, Icon, title }) => (
            <div className="flex items-start gap-4" key={title}>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-movenet-emerald">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <div>
                <h2 className="text-lg font-bold">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-300">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="relative mt-auto h-48">
        <div className="absolute inset-x-[-6rem] bottom-12 h-px rotate-[-9deg] bg-slate-600/60" />
        <div className="movenet-route-line absolute bottom-10 left-3 h-1.5 w-[88%] -rotate-6 rounded-full" />
        <span className="absolute bottom-[4.2rem] left-6 size-4 rounded-full border-4 border-white bg-movenet-emerald shadow-lg" />
        <span className="absolute bottom-[7.1rem] right-10 size-4 rounded-full border-4 border-white bg-movenet-emerald shadow-lg" />
        <span className="absolute bottom-[4.8rem] left-[48%] flex size-10 items-center justify-center rounded-lg border border-white/15 bg-movenet-forest text-white shadow-xl">
          <Navigation className="size-5 rotate-90" />
        </span>
      </div>

      <p className="relative z-10 mt-5 flex items-center gap-2 text-xs text-slate-400">
        <ShieldCheck aria-hidden="true" className="size-4" />
        Secure logistics workspace
      </p>
    </aside>

    <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-12 xl:px-20">
      <div className="w-full max-w-2xl">
        <div className="mb-8 lg:hidden">
          <MoveNetBrand />
        </div>
        {children}
      </div>
    </section>
  </main>
);

