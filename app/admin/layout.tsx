import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "ИГРУЛЯ CRM — Панель управления", description: "Административная панель интернет-магазина ИГРУЛЯ", robots: { index: false, follow: false } };
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
