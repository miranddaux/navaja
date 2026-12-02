import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

// Estados: Default · Hover · Active (pressed) · Disabled · Loading.
// Cor de marca só para a ação principal; o resto usa a paleta neutra (surface/cinzas).
const VARIANTES = {
  primary:
    "text-button bg-brand border border-brand-pressed text-bg hover:brightness-110 active:bg-brand-pressed active:brightness-100 disabled:bg-surface-3 disabled:border-line disabled:text-text-off disabled:brightness-100",
  secondary:
    "text-button bg-surface-3 border border-line text-text hover:bg-surface-4 hover:border-border-strong active:bg-surface-4 disabled:bg-transparent disabled:text-text-off",
  danger:
    "text-button bg-error-bg border border-error-line text-error hover:brightness-125 active:brightness-90 disabled:text-text-off disabled:bg-transparent disabled:border-line",
  // Sobre superfície verde de sucesso: verde cheio + texto escuro (7,6:1).
  success:
    "text-button bg-ok border border-ok-pressed text-bg hover:brightness-110 active:bg-ok-pressed active:brightness-100 disabled:bg-surface-3 disabled:border-line disabled:text-text-off disabled:brightness-100",
  // Ação principal em painel verde com ícone e texto brancos: verde mais escuro para dar 5:1 com o branco.
  successSolid:
    "text-button bg-ok-strong border border-ok text-text hover:brightness-110 active:bg-ok-deep active:brightness-100 disabled:bg-surface-3 disabled:border-line disabled:text-text-off disabled:brightness-100",
  // Segunda ação em painel verde: contorno verde, texto branco e um fundo verde bem leve (nunca cinza sobre verde).
  successOutline:
    "text-button border border-ok bg-ok/10 text-text hover:bg-ok/20 active:bg-ok/25 disabled:border-line disabled:bg-transparent disabled:text-text-off",
  // Confirmação destrutiva: vermelho cheio + texto claro (4,8:1).
  dangerSolid:
    "text-button bg-error-strong border border-error-pressed text-text hover:brightness-110 active:bg-error-pressed active:brightness-100 disabled:bg-surface-3 disabled:border-line disabled:text-text-off disabled:brightness-100",
  // Alternativa segura dentro de painel vermelho: contorno vermelho + texto claro (17:1).
  dangerOutline:
    "text-button border border-error/60 bg-transparent text-text hover:bg-error/10 hover:border-error active:bg-error/20 disabled:border-line disabled:text-text-off",
  // Botão de texto: sublinhado + peso 500 + cor de texto (não cinza) = parece clicável sem competir com o principal.
  ghost:
    "text-link-btn text-text underline underline-offset-4 decoration-text-3 hover:decoration-text active:text-text-2 disabled:text-text-off disabled:no-underline",
} as const;

// Todos os botões têm a MESMA altura (40px). `size` é aceito só por compatibilidade.
// A área de toque real é 48px (pseudo-elemento invisível), acima dos 44px recomendados.
const ALTURA = "h-10";
const PX_PADRAO = { primary: "px-4", secondary: "px-4", danger: "px-4", success: "px-4", successSolid: "px-4", successOutline: "px-4", dangerSolid: "px-4", dangerOutline: "px-4", ghost: "px-2" } as const;

type Estilo = { variant?: keyof typeof VARIANTES; size?: "sm" | "md" | "lg"; className?: string };

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-md select-none transition active:scale-[0.99] disabled:cursor-not-allowed before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']";

function classes({ variant = "primary", className = "" }: Estilo) {
  const px = /(^|\s)px-/.test(className) ? "" : PX_PADRAO[variant];
  return `${base} ${VARIANTES[variant]} ${ALTURA} ${px} ${className}`;
}

export function Spinner() {
  return <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export function Button({
  variant,
  size,
  className,
  loading,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & Estilo & { loading?: boolean; children: ReactNode }) {
  void size;
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes({ variant, className })}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
  ...rest
}: { href: string; children: ReactNode; target?: string; rel?: string } & Estilo) {
  void size;
  return (
    <Link href={href} {...rest} className={classes({ variant, className })}>
      {children}
    </Link>
  );
}
