import type { Metadata, Viewport } from "next";
import "@fontsource-variable/familjen-grotesk";
import "@fontsource/patrick-hand";
import "./globals.css";
import { Toaster } from "../components/ui/Toaster";

export const metadata: Metadata = {
  title: "Tack: a shared whiteboard",
  description: "Pin sticky notes and shapes to a shared board. Everyone in the room sees changes as they happen.",
};

export const viewport: Viewport = {
  themeColor: "#2B5748",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-vellum font-sans text-ink antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
