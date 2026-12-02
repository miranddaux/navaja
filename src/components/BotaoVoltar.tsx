import Link from "next/link";

const classe = "flex size-[44px] shrink-0 items-center justify-center rounded-full border border-line bg-surface text-text transition hover:bg-surface-3 active:scale-95";
const seta = (
  <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M19 12H5m0 0l6-6m-6 6l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Botão "voltar" do Figma: círculo de 44 px com seta. Link (href) ou botão (onClick), sempre o mesmo visual.
export function BotaoVoltar({ href, onClick, disabled }: { href?: string; onClick?: () => void; disabled?: boolean }) {
  return href
    ? <Link href={href} aria-label="Voltar" className={classe}>{seta}</Link>
    : <button type="button" aria-label="Voltar" onClick={onClick} disabled={disabled} className={`${classe} disabled:opacity-50`}>{seta}</button>;
}
