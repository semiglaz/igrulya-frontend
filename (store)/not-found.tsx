import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export default function NotFound() {
  return <main><SiteHeader /><section className="system-page"><span className="eyebrow">404 · СТРАНИЦА НЕ НАЙДЕНА</span><h1>Кажется, эта игрушка <em>потерялась.</em></h1><p>Страница могла быть удалена или адрес указан неверно.</p><Link className="primary-button" href="/">Вернуться на главную <span>↗</span></Link></section></main>;
}
