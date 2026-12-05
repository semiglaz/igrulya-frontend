import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "О магазине ИГРУЛЯ",
  description: "ИГРУЛЯ — интернет-магазин детских игрушек. Игрушки для маленьких открытий и радостных моментов.",
};

export default function AboutPage() {
  return (
    <main>
      <SiteHeader />
      <article className="about-page">
        <section className="about-hero">
          <div className="about-hero-copy">
            <span className="eyebrow">О МАГАЗИНЕ ИГРУЛЯ</span>
            <h1>Игрушки для <em>маленьких</em> открытий</h1>
            <p>Добро пожаловать в ИГРУЛЯ — интернет-магазин детских игрушек, где маленькие открытия становятся частью каждого дня.</p>
            <p>Мы создали магазин для родителей, которые хотят радовать детей интересными игрушками, выбирать подарки и находить идеи для весёлых игр.</p>
            <Link className="primary-button" href="/catalog">Перейти в каталог <span>→</span></Link>
          </div>
          <div className="about-illustration" aria-label="Иллюстрация детских игрушек" role="img">
            <div className="about-sun" />
            <div className="about-teddy"><i className="about-ear left"/><i className="about-ear right"/><i className="about-eye left"/><i className="about-eye right"/><i className="about-nose"/></div>
            <div className="about-cube cube-coral">И</div><div className="about-cube cube-green">★</div><div className="about-cube cube-yellow">А</div>
            <span className="about-illustration-caption">ИГРА · ФАНТАЗИЯ · РАДОСТЬ</span>
          </div>
        </section>
        <section className="about-values">
          <article><span>01</span><h2>Для игр и открытий</h2><p>В каталоге можно найти игрушки для разных интересов, игровых сюжетов и детских увлечений.</p></article>
          <article><span>02</span><h2>Подарки с заботой</h2><p>Помогаем выбрать игрушку для своего ребёнка или подготовить приятный сюрприз.</p></article>
          <article><span>03</span><h2>Покупки онлайн</h2><p>Выберите товар на сайте, оформите заказ и укажите удобный пункт выдачи из доступных вариантов.</p></article>
        </section>
        <section className="about-story">
          <div><span className="eyebrow">МИР ИГРЫ И ФАНТАЗИИ</span><h2>Детство состоит из маленьких радостей</h2></div>
          <div><p>Первая собранная игрушка, новая игра, неожиданный подарок и счастливые эмоции — такие моменты остаются в памяти.</p><p>ИГРУЛЯ стремится сделать выбор игрушек понятным, а покупку — удобной. Мы развиваем магазин и добавляем возможности, чтобы покупателям было проще выбирать товары и получать свои заказы.</p><Link className="about-text-link" href="/legal#requisites">Контакты и сведения о продавце <span>→</span></Link></div>
        </section>
        <section className="about-faq" id="faq"><span className="eyebrow">ПОМОЩЬ ПОКУПАТЕЛЯМ</span><h2>Частые вопросы</h2><div className="about-faq-list"><details><summary>Как оформить заказ?</summary><p>Добавьте товары в корзину, перейдите к оформлению, укажите данные получателя и выберите доступный способ доставки и пункт выдачи.</p></details><details><summary>Где выбрать пункт выдачи?</summary><p>Пункт выдачи выбирается на этапе оформления заказа среди доступных вариантов служб доставки.</p></details><details><summary>Где посмотреть статус заказа?</summary><p>Войдите в личный кабинет и откройте раздел «Мои заказы». Там отображаются ваши заказы и их текущие статусы.</p></details><details><summary>Где найти условия доставки и возврата?</summary><p>Условия размещены в <Link href="/legal/delivery">документах магазина</Link>.</p></details></div></section>
        <section className="about-cta"><div><h2>Выбирайте игрушки для новых историй</h2><p>Посмотрите каталог ИГРУЛЯ и найдите то, что порадует вашего ребёнка.</p></div><Link className="primary-button" href="/catalog">Открыть каталог <span>→</span></Link></section>
      </article>
    </main>
  );
}
