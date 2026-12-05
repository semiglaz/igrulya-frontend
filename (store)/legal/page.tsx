import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import legalDocuments from "@/lib/legal-documents.json";

const documents = Object.entries(legalDocuments).map(([slug, doc]) => ({ slug, title: doc.title }));
export default function LegalIndexPage() {
  return <main><SiteHeader/><article className="legal-page"><span className="eyebrow">ИНФОРМАЦИЯ ПОКУПАТЕЛЯМ</span><h1>Документы магазина</h1><p>Полные тексты документов интернет-магазина «ИГРУЛЯ».</p><section><h2>Юридические документы</h2><ul className="legal-document-list">{documents.map((doc)=><li key={doc.slug}><Link href={`/legal/${doc.slug}`}>{doc.title}</Link></li>)}</ul></section><section id="requisites"><h2>Реквизиты продавца</h2><dl><dt>Продавец</dt><dd>Индивидуальный предприниматель Зиннатова Айгуль Рашидовна</dd><dt>ИНН</dt><dd>860315435132</dd><dt>ОГРНИП</dt><dd>318861700004023</dd><dt>Адрес регистрации</dt><dd>628611, Тюменская область, Ханты-Мансийский автономный округ — Югра, г. Нижневартовск, ул. Омская, д. 25, кв. 64</dd><dt>Email</dt><dd><a href="mailto:zinnatova81@bk.ru">zinnatova81@bk.ru</a></dd><dt>Телефон</dt><dd><a href="tel:+79044833134">8-9044-8331-34</a></dd></dl></section><Link className="back-to-catalog" href="/">Вернуться в магазин</Link></article></main>;
}
