import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Boleto Cusco ZK · Validación privada",
    template: "%s · Boleto Cusco ZK",
  },
  description:
    "Prototipo de circuitos aritméticos y pruebas de conocimiento cero aplicadas a la validación de boletos turísticos en Cusco.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className="dark">
      <body className={`${inter.className} antialiased`}>
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar />
          <main className="py-6 md:py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
