import type { Metadata } from "next";
import "./globals.css";
import "./store-redesign.css";
import { ShopProviders } from "@/components/ShopProviders";
import StoreFooter from "@/components/StoreFooter";
import ScrollMotion from "@/components/ScrollMotion";
export const metadata: Metadata = {
  metadataBase: new URL("https://igrulyashop.ru"),
  title: { default: "ИГРУЛЯ — магазин игрушек", template: "%s" },
  description: "Интернет-магазин детских игрушек ИГРУЛЯ. Игрушки для больших открытий.",
  applicationName: "ИГРУЛЯ",
  openGraph: { type: "website", locale: "ru_RU", siteName: "ИГРУЛЯ", title: "ИГРУЛЯ — магазин игрушек", description: "Игрушки для больших открытий." },
};
export default function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <ShopProviders><ScrollMotion />{children}<StoreFooter/></ShopProviders>; }
