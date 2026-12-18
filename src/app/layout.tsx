import type { Metadata } from "next";
import { Familjen_Grotesk } from "next/font/google";
import "./globals.css";

const familjen = Familjen_Grotesk({ variable: "--font-familjen", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TOP",
  description: "Tu calendario de eventos y tareas",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${familjen.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
