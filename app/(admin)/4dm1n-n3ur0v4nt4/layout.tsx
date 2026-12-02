import type { Metadata } from "next";
import { headers } from "next/headers";
import "../../../app/globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Neuro Vanta | Backend Console",
  description: "Neuro Vanta",
  // the admin console must never appear in search results
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Render per request so Next can stamp the CSP nonce (set in proxy.ts) on its scripts.
  await headers();
  return (
    <html lang="en">
      <body className={`antialiased overflow-hidden`}>
        <Toaster />
        {children}
      </body>
    </html>
  );
}
