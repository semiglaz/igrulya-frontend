import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "ИГРУЛЯ",
  description: "Интернет-магазин ИГРУЛЯ",
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/apple-icon.png",
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ru"><body>{children}</body></html>; }
