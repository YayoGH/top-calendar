import type { Metadata } from "next";
import { Familjen_Grotesk } from "next/font/google";
import "./globals.css";

const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"] });

// On Vercel, Next.js completes the address of the shared image (opengraph-image.png) by itself.
export const metadata: Metadata = {
  title: { default: "TOP, calendario de eventos y tareas", template: "%s | TOP" },
  description: "Un calendario de eventos y tareas que deja a la vista lo que falta, no lo que ya pasó. Pruébalo sin registrarte.",
  openGraph: { type: "website", locale: "es_ES", siteName: "TOP" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${familjen.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
