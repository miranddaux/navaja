import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/big-shoulders/wght.css";
import "./globals.css";
import { InstallWorker } from "@/components/agenda/InstallWorker";
import { ToastProvider } from "@/components/Toast";
import { CapturaIndicacao } from "@/components/CapturaIndicacao";

const cabinet = localFont({
  src: "../fonts/fontshare/CabinetGrotesk-Variable.woff2",
  variable: "--font-cabinet", weight: "100 900", display: "swap",
});

export const metadata: Metadata = {
  title: "Navaja",
  description: "Agenda e prova virtual de corte e cor para barbeiros.",
  icons: { apple: "/icon-192.png" },
  referrer: "no-referrer",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${cabinet.variable} h-full`}>
      <body className="flex min-h-dvh flex-col"><InstallWorker /><CapturaIndicacao /><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
