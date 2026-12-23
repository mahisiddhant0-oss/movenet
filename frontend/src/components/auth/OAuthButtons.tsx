type OAuthProvider = "google" | "microsoft";

type OAuthButtonsProps = {
  includeMicrosoft?: boolean;
  onUnavailable: (provider: OAuthProvider) => void;
};

const GoogleMark = () => (
  <span
    aria-hidden="true"
    className="flex size-6 items-center justify-center rounded-full text-base font-extrabold text-[#4285f4]"
  >
    G
  </span>
);
const MicrosoftMark = () => (
  <span aria-hidden="true" className="grid size-5 grid-cols-2 gap-0.5">
    <span className="bg-[#f25022]" />
    <span className="bg-[#7fba00]" />
    <span className="bg-[#00a4ef]" />
    <span className="bg-[#ffb900]" />
  </span>
);

export const OAuthButtons = ({ includeMicrosoft = true, onUnavailable }: OAuthButtonsProps) => (
  <div className="grid gap-3">
    <button
      className="flex min-h-13 w-full items-center justify-center gap-3 rounded-xl border border-movenet-border bg-white px-5 text-sm font-bold text-movenet-text shadow-sm hover:border-slate-400 hover:bg-slate-50"
      onClick={() => onUnavailable("google")}
      type="button"
    >
      <GoogleMark />
      Continue with Google
    </button>
    {includeMicrosoft ? (
      <button
        className="flex min-h-13 w-full items-center justify-center gap-3 rounded-xl border border-movenet-border bg-white px-5 text-sm font-bold text-movenet-text shadow-sm hover:border-slate-400 hover:bg-slate-50"
        onClick={() => onUnavailable("microsoft")}
        type="button"
      >
        <MicrosoftMark />
        Continue with Microsoft
      </button>
    ) : null}
  </div>
);

