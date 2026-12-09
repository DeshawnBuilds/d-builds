import type { Metadata } from "next";
import "./atlas.css";

export const metadata: Metadata = {
  title: "ATLAS Ledger",
  description: "The private working side of ATLAS.",
  robots: { index: false, follow: false },
};

export default function AtlasLayout({ children }: { children: React.ReactNode }) {
  return children;
}
