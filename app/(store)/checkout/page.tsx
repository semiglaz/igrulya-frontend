"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { useShop } from "@/components/ShopProviders";
import { createOrder, createOrderPayment, getMyProfile, getMyLoyaltyReferral, previewPromoCode, type PromoPreview } from "@/lib/api";
import type { CheckoutRequest, CreatedOrder } from "@/lib/types";
import PickupPointMap, { type PickupPoint } from "@/components/PickupPointMap";

const formatMoney = (value: string, currency: string) => new Intl.NumberFormat("ru-RU", {
  style: "currency", currency, maximumFractionDigits: 2,
}).format(Number(value));

type Provider = CheckoutRequest["delivery_provider"];

export default function CheckoutPage() {
  const { user, token, cart, authLoading, reloadCart } = useShop();
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [provider, setProvider] = useState<Provider>("ozon");
  const [selectedPoint, setSelectedPoint] = useState<PickupPoint | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [bonusBalance, setBonusBalance] = useState("0.00");
  const [bonusAmount, setBonusAmount] = useState("0.00");
  const [bonusLoadError, setBonusLoadError] = useState("");
  const [promoPreview, setPromoPreview] = useState<PromoPreview | null>(null);
  const [promoError, setPromoError] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setPhone(current => current || user.phone || "");
      setEmail(current => current || user.email || "");
    }
    if (token) {
      getMyLoyaltyReferral(token).then(summary => setBonusBalance(summary.bonus_balance || "0.00")).catch(e => setBonusLoadError(e instanceof Error ? e.message : "Не удалось загрузить бонусный баланс"));
      getMyProfile(token).then(profile => {
        const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
        if (fullName) setRecipientName(current => current || fullName);
      }).catch(() => undefined);
    }
  }, [user, token]);

  useEffect(() => {
    const code = promoCode.trim().toUpperCase();
    setPromoPreview(null);
    setPromoError("");
    if (!code) { setPromoLoading(false); return; }
    if (!token || !cart?.items.length) { setPromoLoading(false); return; }
    setPromoLoading(true);
    let active = true;
    const timer = window.setTimeout(() => {
      previewPromoCode(token, code)
        .then(result => { if (active) setPromoPreview(result); })
        .catch(error => { if (active) setPromoError(error instanceof Error ? error.message : "Не удалось проверить промокод"); })
        .finally(() => { if (active) setPromoLoading(false); });
    }, 350);
    return () => { active = false; window.clearTimeout(timer); };
  }, [promoCode, token, cart?.subtotal, cart?.items.length]);

  const itemsValid = useMemo(() => Boolean(cart?.items.length) && cart!.items.every(item => item.is_available), [cart]);
  const promoIsValid = Boolean(promoPreview && promoPreview.promo_code === promoCode.trim().toUpperCase());
  const amountAfterPromo = Number(promoIsValid ? promoPreview!.grand_total : cart?.subtotal || "0");
  const maxBonusSpend = Math.max(0, Math.floor(Math.min(Number(bonusBalance) || 0, amountAfterPromo * 0.99) * 100) / 100);
  const normalizedBonusAmount = Number(bonusAmount || 0);

  async function pay(order: CreatedOrder) {
    if (!token) return;
    setBusy(true); setError("");
    try {
      const payment = await createOrderPayment(token, order.order_id);
      window.location.assign(payment.confirmation_url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось создать платёж");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const enteredPromo = promoCode.trim().toUpperCase();
    if (enteredPromo && (promoLoading || !promoPreview || promoPreview.promo_code !== enteredPromo)) {
      setError(promoLoading ? "Проверяем промокод, подождите" : (promoError || "Промокод не подтверждён"));
      return;
    }
    setBusy(true); setError("");
    const payload: CheckoutRequest = {
      recipient_name: recipientName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      delivery_provider: provider,
      ...(promoCode.trim() ? { promo_code: promoCode.trim().toUpperCase() } : {}),
      ...(normalizedBonusAmount > 0 ? { bonus_amount: normalizedBonusAmount.toFixed(2) } : {}),
      ...(selectedPoint ? {
        delivery_point_code: selectedPoint.code,
        delivery_address: {
          full_address: selectedPoint.address,
          pickup_point: {
            provider: selectedPoint.provider, code: selectedPoint.code, id: selectedPoint.id,
            name: selectedPoint.name, address: selectedPoint.address, lat: selectedPoint.lat, lng: selectedPoint.lng,
            ...(selectedPoint.mdm_code ? { mdm_code: selectedPoint.mdm_code } : {}),
          },
        },
      } : {}),
    };
    try {
      const order = await createOrder(token, payload);
      setCreatedOrder(order);
      void reloadCart().catch(() => undefined);
      // Order is created and the cart is cleared by Backend. Payment is a separate operation.
      await pay(order);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось оформить заказ");
    } finally {
      setBusy(false);
    }
  }

  return <main><SiteHeader /><section className="checkout-wrap">
    <span className="eyebrow">ПОСЛЕДНИЙ ШАГ</span>
    <h1>Оформление заказа</h1>
    {authLoading ? <div className="state-panel">Проверяем сессию…</div>
      : !user ? <div className="state-panel"><strong>Войдите в аккаунт</strong><p>Для оформления заказа необходимо авторизоваться.</p><Link className="primary-button" href="/account">Войти</Link></div>
      : !user.is_email_verified ? <div className="state-panel"><strong>Подтвердите email</strong><p>Для оформления заказа необходимо подтвердить адрес электронной почты по ссылке из письма.</p><Link className="primary-button" href="/account">Перейти в личный кабинет</Link></div>
      : createdOrder ? <div className="checkout-created">
        <span className="checkout-success-mark">✓</span><h2>Заказ {createdOrder.order_number} создан</h2>
        <p>Товар зарезервирован на {createdOrder.reservation_minutes} минут. Для завершения заказа перейдите к оплате.</p>
        <div className="checkout-total"><span>К оплате</span><strong>{formatMoney(createdOrder.grand_total, createdOrder.currency)}</strong></div>{Number(createdOrder.discount_total||0)>0&&<p className="checkout-note">Промокод применён. Скидка: {formatMoney(createdOrder.discount_total||"0",createdOrder.currency)}</p>}{Number(createdOrder.bonus_spent_total||0)>0&&<p className="checkout-note">Списано бонусов: {formatMoney(createdOrder.bonus_spent_total||"0",createdOrder.currency)}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={busy} onClick={() => pay(createdOrder)}>{busy ? "Создаём платёж…" : "Повторить переход к оплате"}</button>
        <Link className="checkout-back-link" href="/account">Перейти в личный кабинет</Link>
      </div>
      : !cart?.items.length ? <div className="state-panel"><strong>Корзина пуста</strong><p>Добавьте товары перед оформлением заказа.</p><Link className="primary-button" href="/#catalog">Перейти в каталог</Link></div>
      : <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit}>
          <section className="checkout-section" data-reveal="up"><div className="checkout-section-heading"><span>01</span><div><h2>Получатель</h2><p>Контактные данные для заказа и кассового чека</p></div></div>
            <label>Фамилия и имя<input required minLength={2} maxLength={200} value={recipientName} onChange={e => setRecipientName(e.target.value)} autoComplete="name" placeholder="Как к вам обращаться" /></label>
            <div className="checkout-fields-two"><label>Телефон<input required type="tel" minLength={7} maxLength={32} value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" placeholder="Введите номер телефона" /></label>
              <label>Email<input required type="email" maxLength={320} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.ru" /></label></div>
          </section>
          <section className="checkout-section" data-reveal="up"><div className="checkout-section-heading"><span>02</span><div><h2>Доставка до ПВЗ</h2><p>Выберите службу доставки и удобный пункт выдачи</p></div></div>
            <div className="delivery-provider-label">Служба доставки</div>
            <div className="delivery-provider-grid" role="radiogroup" aria-label="Служба доставки">
              {([{"id":"ozon","name":"Ozon","logo":"ozon.svg"},{"id":"cdek","name":"СДЭК","logo":"cdek.svg"},{"id":"fivepost","name":"5Post","logo":"fivepost.svg"}] as const).map(item => <button type="button" role="radio" aria-checked={provider === item.id} key={item.id} className={`delivery-provider-card${provider === item.id ? " selected" : ""}`} onClick={() => { setProvider(item.id); setSelectedPoint(null); }}>
                <img src={`/delivery-logos/${item.logo}`} alt=""/><span>{item.name}</span>{provider === item.id && <i aria-hidden="true">✓</i>}
              </button>)}
            </div>
            <PickupPointMap provider={provider} selected={selectedPoint} onSelect={setSelectedPoint} />
            <div className="selected-pickup-point" aria-live="polite">
              {selectedPoint && selectedPoint.provider === provider ? <><strong>Пункт выбран</strong><span>{selectedPoint.name}</span><small>{selectedPoint.address}</small><small>Код: {selectedPoint.code}</small></>
                : <span>Выберите пункт выдачи на карте или в списке.</span>}
            </div>
            
          </section>
          <section className="checkout-section bonus-checkout-section" data-reveal="up">
            <div className="checkout-section-heading"><span>03</span><div><h2>Оплата бонусами</h2><p>Можно списать до 99% стоимости товаров после скидки по промокоду</p></div></div>
            <p className="checkout-note">Ваш баланс: <strong>{formatMoney(bonusBalance, "RUB")}</strong>. Бонусы бессрочные.</p>
            {bonusLoadError && <p className="checkout-note">{bonusLoadError}</p>}
            <label>Списать бонусов (максимум {formatMoney(maxBonusSpend.toFixed(2), "RUB")})
              <input type="number" min="0" max={maxBonusSpend.toFixed(2)} step="0.01" value={bonusAmount}
                onChange={e => setBonusAmount(e.target.value)} />
            </label>
            <div className="checkout-bonus-actions">
              <button type="button" className="secondary-button" onClick={() => setBonusAmount("0.00")}>Не использовать</button>
              <button type="button" className="secondary-button" disabled={maxBonusSpend <= 0} onClick={() => setBonusAmount(maxBonusSpend.toFixed(2))}>Списать максимум</button>
            </div>
            {normalizedBonusAmount > maxBonusSpend && <p className="promo-error-message" role="alert">Сумма списания превышает доступный лимит.</p>}
          </section>
          <section className="checkout-section promo-checkout-section" data-reveal="up"><label>Промокод<input value={promoCode} onChange={e=>setPromoCode(e.target.value.toUpperCase())} maxLength={40} placeholder="Введите ваш промокод" autoComplete="off"/></label>
            {promoLoading && <p className="checkout-note" aria-live="polite">Проверяем промокод…</p>}
            {promoPreview && promoPreview.promo_code === promoCode.trim().toUpperCase() && <p className="promo-valid-message" aria-live="polite">Промокод применён. Скидка {formatMoney(promoPreview.discount_total, promoPreview.currency)}.</p>}
            {promoError && !promoLoading && <p className="promo-error-message" role="alert">{promoError}</p>}
            <p className="checkout-note">Сумма и скидка пересчитываются автоматически при вводе промокода.</p></section>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button checkout-submit" disabled={busy || !itemsValid || !selectedPoint || selectedPoint.provider !== provider || normalizedBonusAmount < 0 || normalizedBonusAmount > maxBonusSpend}>{busy ? "Оформляем заказ…" : "Создать заказ и перейти к оплате"}</button>
        </form>
        <aside className="checkout-summary" data-reveal="right"><h2>Ваш заказ</h2>{cart!.items.map(item => <div className="checkout-summary-item" key={item.cart_item_id}><span>{item.name} × {item.quantity}</span><strong>{formatMoney(item.line_total, cart!.currency)}</strong></div>)}
          <hr /><div><span>Товары</span><strong>{formatMoney(cart!.subtotal, cart!.currency)}</strong></div>{promoIsValid && Number(promoPreview!.discount_total) > 0 && <div className="checkout-promo-discount"><span>Скидка по промокоду</span><strong>−{formatMoney(promoPreview!.discount_total, promoPreview!.currency)}</strong></div>}{normalizedBonusAmount > 0 && normalizedBonusAmount <= maxBonusSpend && <div className="checkout-promo-discount"><span>Списание бонусов</span><strong>−{formatMoney(normalizedBonusAmount.toFixed(2), cart!.currency)}</strong></div>}<div><span>Доставка</span><strong>Доставка включена в стоимость</strong></div><hr /><div className="checkout-grand-total"><span>Итого сейчас</span><strong>{formatMoney((amountAfterPromo - (normalizedBonusAmount > 0 && normalizedBonusAmount <= maxBonusSpend ? normalizedBonusAmount : 0)).toFixed(2), cart!.currency)}</strong></div>
          
        </aside>
      </div>}
  </section></main>;
}
