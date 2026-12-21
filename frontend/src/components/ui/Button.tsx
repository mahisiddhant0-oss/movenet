import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: ButtonVariant;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-2 border-movenet-emerald bg-movenet-emerald text-white hover:border-movenet-forest hover:bg-movenet-forest",
  secondary:
    "border-2 border-movenet-forest bg-white text-movenet-forest hover:bg-movenet-mint",
  ghost:
    "border border-transparent text-movenet-forest hover:border-movenet-border hover:bg-movenet-mint"
};

export const Button = ({
  children,
  className,
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) => {
  const classes = [
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-none px-5 py-3 text-sm font-bold whitespace-nowrap focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
    variantClasses[variant],
    className
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ");

  return (
    <button className={classes} type={type} {...props}>
      {children}
    </button>
  );
};  
