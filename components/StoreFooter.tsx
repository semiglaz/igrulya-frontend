"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRuntimeConfig } from "@/lib/runtime-config";

type StoreConfig = {
  phone: string;
  email: string;
  hours: string;
  vkUrl: string;
  maxUrl: string;
  telegramUrl: string;
};

const emptyConfig: StoreConfig = {
  phone: "",
  email: "",
  hours: "",
  vkUrl: "",
  maxUrl: "",
  telegramUrl: "",
};

export default function StoreFooter() {
  const [config, setConfig] = useState<StoreConfig>(emptyConfig);

  useEffect(() => {
    let active = true;
    getRuntimeConfig()
      .then((data: StoreConfig) => {
        if (active) {
          setConfig({
            phone: data.phone?.trim() || "",
            email: data.email?.trim() || "",
            hours: data.hours?.trim() || "",
            vkUrl: data.vkUrl?.trim() || "",
            maxUrl: data.maxUrl?.trim() || "",
            telegramUrl: data.telegramUrl?.trim() || "",
          });
        }
      })
      .catch((error) => {
        // Не выводим контакты продавца вместо контактов поддержки при ошибке конфигурации.
        console.error("Store footer config error:", error);
      });
    return () => {
      active = false;
    };
  }, []);

  const { phone, email, hours, vkUrl, maxUrl, telegramUrl } = config;

  return (
    <footer id="footer" className="store-footer">
      <div className="footer-main">
        <Link className="footer-brand" href="/" aria-label="ИГРУЛЯ — главная">ИГРУЛЯ</Link>
        <span>Игрушки для маленьких открытий</span>
        <p>Яркие игрушки, идеи для игр и подарки для детства.</p>
        {(phone || email || hours) ? (
          <div className="footer-contact">
            {phone ? <p><a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></p> : null}
            {email ? <p><a href={`mailto:${email}`}>{email}</a></p> : null}
            {hours ? <p>График работы: {hours}</p> : null}
          </div>
        ) : null}
        <small>© {new Date().getFullYear()} ИГРУЛЯ</small>
      </div>
      <div className="footer-column">
        <strong>Покупателям</strong>
        <Link href="/catalog">Каталог</Link>
        <Link href="/checkout">Оформить заказ и выбрать ПВЗ</Link>
        <Link href="/account">Личный кабинет</Link>
        <Link href="/account">Мои заказы и отслеживание</Link>
        <Link href="/catalog">Отзывы о товарах</Link>
        <Link href="/about#faq">Частые вопросы</Link>
        <Link href="/legal/delivery">Доставка и оплата</Link>
        <Link href="/legal/returns">Возврат и обмен</Link>
      </div>
      <div className="footer-column">
        <strong>О магазине</strong>
        <Link href="/about">О магазине ИГРУЛЯ</Link>
        <Link href="/legal#requisites">Контакты и реквизиты</Link>
        <Link href="/legal">Документы магазина</Link>
        <Link href="/legal/privacy">Политика обработки персональных данных</Link>
        <Link href="/legal/offer">Публичная оферта</Link>
        <Link href="/legal/personal-data">Согласие на обработку ПДн</Link>
        <Link href="/legal/marketing">Согласие на рекламные сообщения</Link>
        <Link href="/legal/dissemination">Согласие на распространение ПДн</Link>
        <Link href="/legal/terms">Пользовательское соглашение</Link>
        <Link href="/legal/loyalty">Правила бонусной программы</Link>
        <Link href="/legal/returns">Возврат и обмен</Link>
        <Link href="/legal/delivery">Оплата и доставка</Link>
        <Link href="/legal/return-memo">Памятка о возврате товара</Link>
      </div>
      {(vkUrl || maxUrl || telegramUrl) ? (
        <div className="footer-communities">
          <strong>Присоединяйтесь к нам</strong>
          <p>Новости магазина, новинки и идеи для игр — в наших сообществах</p>
          <div className="footer-community-buttons">
            {vkUrl ? (
              <a className="community-button community-vk" href={vkUrl} target="_blank" rel="noopener noreferrer">
                <span className="community-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" role="img"><path d="M3.2 7.1h3.1c.2 0 .4.2.5.4.7 2.1 1.6 3.7 2.5 4.5.4.4.7.3.7-.3V7.8c0-.5-.2-.7-.7-.8h-.9V5.8h5.2v1.1h-.6c-.4 0-.6.2-.6.6v3.7c0 .4.2.5.5.2 1.1-.9 2-2.5 2.7-4.3.1-.3.3-.4.6-.4h2.9c.4 0 .5.2.4.6-.5 1.5-1.6 3.2-2.9 4.6-.3.3-.3.6 0 .9 1.4 1.2 2.5 2.5 3.1 3.8.2.4 0 .6-.4.6h-3.1c-.3 0-.5-.1-.7-.4-.7-1.1-1.5-2.1-2.4-2.8-.4-.3-.7-.2-.7.3v2.1c0 .5-.2.7-.7.7h-1.1c-3.6 0-6.5-2.6-8.5-7.5-.2-.4 0-.6.4-.6Z"/></svg>
                </span>
                <span className="community-copy"><b>ВКонтакте</b><small>Перейти в сообщество</small></span>
                <span className="community-arrow" aria-hidden="true">↗</span>
              </a>
            ) : null}
            {maxUrl ? (
              <a className="community-button community-max" href={maxUrl} target="_blank" rel="noopener noreferrer">
                <span className="community-icon community-max-mark" aria-hidden="true"><svg viewBox="0 0 24 24" role="img"><path d="M12 3.2c-5 0-8.8 3.5-8.8 8.1 0 2.2.9 4.1 2.5 5.5l-.8 3.8 4-2.1c1 .3 2 .5 3.1.5 5 0 8.8-3.5 8.8-8.1S17 3.2 12 3.2Zm-4 9.2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm4 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm4 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Z"/></svg></span>
                <span className="community-copy"><b>MAX</b><small>Подписаться на канал</small></span>
                <span className="community-arrow" aria-hidden="true">↗</span>
              </a>
            ) : null}
            {telegramUrl ? (
              <a className="community-button community-telegram" href={telegramUrl} target="_blank" rel="noopener noreferrer">
                <span className="community-icon" aria-hidden="true"><svg viewBox="0 0 24 24" role="img"><path d="m21.4 4.1-3.2 15c-.2 1.1-.9 1.3-1.8.8l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.3L5.6 12.5.7 11c-1.1-.3-1.1-1 .2-1.5L20 2.1c.9-.3 1.7.2 1.4 2Z"/></svg></span>
                <span className="community-copy"><b>Telegram</b><small>Перейти в канал</small></span>
                <span className="community-arrow" aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </footer>
  );
}
