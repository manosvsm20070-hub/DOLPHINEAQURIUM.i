import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dolphin Aquarium | Discover the Underwater World",
  description: "Explore beautiful aquarium fish, tanks, food and accessories at Dolphin Aquarium.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}