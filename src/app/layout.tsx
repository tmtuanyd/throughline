import type { Metadata } from "next";
import { Bricolage_Grotesque, Schibsted_Grotesk, Sofia_Sans_Extra_Condensed } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["wdth", "opsz"] });
const sofia = Sofia_Sans_Extra_Condensed({ variable: "--font-sofia", subsets: ["latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: { default: "Throughline", template: "%s | Throughline" },
  description: "A creative strategist that shows its evidence: why ads tire, what to make next, and the proof behind each idea.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} ${bricolage.variable} ${sofia.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
