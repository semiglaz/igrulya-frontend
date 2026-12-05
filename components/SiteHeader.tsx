"use client";
import Link from "next/link";
import { useShop } from "@/components/ShopProviders";
export default function SiteHeader() {
  const { user, cart } = useShop();
  return <><div className="topline">Доставка по России · Поддержка покупателей</div><header className="site-header">
    <Link className="brand" href="/" aria-label="ИГРУЛЯ — главная"><img className="brand-logo" src="/brand-logo.png" alt="" /><span>ИГРУЛЯ<small>МИР ИГРЫ И ФАНТАЗИИ</small></span></Link>
    <nav className="main-nav" aria-label="Основная навигация"><Link href="/#catalog">Каталог</Link><Link href="/about">О магазине</Link><Link href="/#footer">Контакты</Link></nav>
    <div className="header-actions"><Link className="account-link" href="/account">{user ? "Личный кабинет" : "Войти"}</Link><Link className="cart-link" href="/cart">Корзина <span>{cart?.items_count ?? 0}</span></Link></div>
  </header><nav className="mobile-nav" aria-label="Мобильная навигация"><Link href="/#catalog">Каталог</Link><Link href="/about">О магазине</Link><Link href="/#footer">Контакты</Link><Link href="/account">Кабинет</Link></nav></>;
}
