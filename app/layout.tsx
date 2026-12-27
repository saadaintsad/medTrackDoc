import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
});

export const metadata: Metadata = {
  title: "MedTrack · Doctor website",
  description: "Doctor website for MedTrack (NHN simulator)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={ibmPlexSans.variable}>
      {/* The design uses a white page on phones and a grey page on PC (md and wider). */}
      <body className="bg-surface text-ink antialiased md:bg-background">
        {children}
      </body>
    </html>
  );
}
