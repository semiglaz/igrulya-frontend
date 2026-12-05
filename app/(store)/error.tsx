"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Storefront route error:", error); }, [error]);
  return <main className="system-page"><span className="eyebrow">НЕ УДАЛОСЬ ОТКРЫТЬ СТРАНИЦУ</span><h1>Что-то пошло <em>не так.</em></h1><p>Попробуйте загрузить страницу ещё раз. Если проблема повторится, вернитесь в каталог позже.</p><div className="system-page-actions"><button className="primary-button" onClick={() => reset()} type="button">Повторить</button><Link className="secondary-button" href="/">На главную</Link></div></main>;
}
