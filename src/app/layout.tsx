import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = { title: "AR Scripts Documentation", description: "Documentation for AR Scripts" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" suppressHydrationWarning><body>{children}</body></html>; }

