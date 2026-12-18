import ProductCatalog from "@/components/ProductCatalog";
import SiteHeader from "@/components/SiteHeader";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="home-page">
      <SiteHeader />
      <section className="hero hero-premium">
        <div className="hero-copy" data-reveal="left">
          <span className="hero-kicker">МИР ИГРЫ И ФАНТАЗИИ</span>
          <h1>Игрушки для <em>счастливого</em> детства.</h1>
          <p>Развивающие, безопасные и качественные игрушки для маленьких открытий, больших фантазий и тёплых семейных моментов.</p>
          <div className="hero-actions">
            <Link className="primary-button" href="/catalog">Выбрать игрушку <span>↗</span></Link>
            <a className="hero-secondary" href="#about">Почему ИГРУЛЯ <span>↓</span></a>
          </div>
          <div className="hero-note"><span className="note-dot" /> Подборки для разных возрастов и интересов</div>
        </div>
        <div className="hero-visual" data-reveal="right">
          <img className="hero-photo" src="/hero-toys.webp" alt="Плюшевый медведь и деревянные игрушки в тёплой детской комнате" />
          <div className="hero-photo-shade" />
          <div className="hero-float-tag hero-tag-top"><span className="hero-tag-dot" /> Маленькие радости каждый день</div>
          <div className="hero-float-tag hero-tag-bottom"><b>ИГРУЛЯ</b><span>Играть. Мечтать. Расти.</span></div>
          <span className="hero-orbit orbit-a" aria-hidden="true" />
          <span className="hero-orbit orbit-b" aria-hidden="true" />
        </div>
        <a className="scroll-cue" href="#categories" aria-label="Прокрутить к категориям"><span /> ЛИСТАЙТЕ НИЖЕ</a>
      </section>

      <section className="benefits benefits-premium" aria-label="Преимущества магазина">
        <div data-reveal="up"><b>01</b><span>Игрушки для игры<br />и развития</span></div>
        <div data-reveal="up"><b>02</b><span>Удобное оформление<br />заказа</span></div>
        <div data-reveal="up"><b>03</b><span>Доставка по России<br />до удобного пункта</span></div>
        <div data-reveal="up"><b>04</b><span>Поддержка на каждом<br />этапе покупки</span></div>
      </section>

      <section className="category-showcase" id="categories">
        <div className="section-heading category-heading" data-reveal="up">
          <div><span className="eyebrow">НАЙДИТЕ СВОЁ</span><h2>Мир увлечений начинается здесь</h2><p>Выбирайте по интересам, возрасту или настроению.</p></div>
          <Link className="catalog-new-tab" href="/catalog">Все категории <span>↗</span></Link>
        </div>

      </section>

      <section className="editorial-banners" aria-label="Подборки магазина">
        <Link href="/catalog" className="editorial-card editorial-sale" data-reveal="left"><span className="editorial-kicker">ОСОБЕННЫЕ НАХОДКИ</span><strong>Подарки, которые запоминаются</strong><small>Идеи для маленьких и больших праздников</small><span className="editorial-link">Смотреть подборку ↗</span></Link>
        <Link href="/catalog" className="editorial-card editorial-play" data-reveal="up"><span className="editorial-kicker">ИГРА С ПОЛЬЗОЙ</span><strong>Растём, играя</strong><small>Игрушки для новых навыков и открытий</small><span className="editorial-link">Найти игрушку ↗</span></Link>
        <Link href="/about" className="editorial-card editorial-gift" data-reveal="right"><span className="editorial-kicker">С ЗАБОТОЙ О ДЕТСТВЕ</span><strong>Больше, чем игрушки</strong><small>Вещи, из которых складываются истории</small><span className="editorial-link">О магазине ↗</span></Link>
      </section>

      <ProductCatalog />

      <section className="about-section about-premium" id="about" data-reveal="up">
        <div className="about-copy"><span className="eyebrow">ФИЛОСОФИЯ ИГРУЛИ</span><h2>Детство состоит из маленьких открытий.</h2><p>Мы верим, что хорошая игрушка — это не просто вещь. Это повод придумать новую историю, попробовать что-то впервые и провести время вместе.</p><Link className="text-link" href="/about">Познакомиться с ИГРУЛЕЙ <span>↗</span></Link></div>
        <div className="about-values-orbit" aria-label="Ценности ИГРУЛИ"><div><b>01</b><span>Любопытство</span></div><div><b>02</b><span>Воображение</span></div><div><b>03</b><span>Совместная игра</span></div></div>
      </section>
    </main>
  );
}
