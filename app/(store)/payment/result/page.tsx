"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { getPaymentReturnStatus } from "@/lib/api";
import type { PaymentReturnStatus } from "@/lib/types";

export default function PaymentResultPage() {
  const [orderId, setOrderId] = useState<string | null>(null);
  const [status, setStatus] = useState<PaymentReturnStatus | null>(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("order_id");
    if (value && /^[0-9a-f-]{36}$/i.test(value)) setOrderId(value);
    else {
      setError("Не удалось определить номер заказа. Откройте заказ в личном кабинете.");
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    const check = async () => {
      try {
        const result = await getPaymentReturnStatus(orderId);
        if (!active) return;
        setStatus(result);
        setError("");
        if (result.paid || result.provider_status === "canceled") {
          setChecking(false);
          return;
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Не удалось проверить платёж");
      }
      attempts += 1;
      if (active && attempts < 30) {
        timer = setTimeout(check, 2000);
      } else if (active) {
        setChecking(false);
      }
    };

    check();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [orderId]);

  const title = status?.paid
    ? status.confirmed ? "Оплата прошла успешно" : "Оплата получена"
    : status?.provider_status === "canceled" ? "Платёж не завершён"
    : checking ? "Проверяем оплату…" : "Платёж пока не подтверждён";

  const description = status?.paid
    ? status.confirmed
      ? "Оплата подтверждена ЮKassa. Статус заказа обновлён — он отображается в личном кабинете."
      : "ЮKassa подтвердила оплату, но заказ требует проверки наличия товара. Мы сохранили оплату и передали заказ на обработку."
    : status?.provider_status === "canceled"
      ? "Платёж отменён или не завершён. Вы можете вернуться в личный кабинет и повторить оплату, если заказ ещё доступен."
      : checking
        ? "Получаем актуальный статус платежа от ЮKassa. Не закрывайте страницу, пока идёт проверка."
        : "ЮKassa пока не подтвердила оплату. Статус может обновиться после уведомления от платёжной системы. Проверьте заказ позже в личном кабинете.";

  return <main><SiteHeader /><section className="payment-result-wrap">
    <span className="eyebrow">РЕЗУЛЬТАТ ОПЛАТЫ</span>
    <div className="payment-result-card" aria-live="polite">
      <span className="payment-result-mark">{status?.paid ? "✓" : status?.provider_status === "canceled" ? "×" : "…"}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {error && <p role="status" className="payment-result-error">{error}</p>}
      {orderId && <Link className="primary-button" href={`/account/orders/${orderId}`}>Открыть заказ</Link>}
      <Link className="secondary-button" href="/account">Перейти в личный кабинет</Link>
      <Link className="payment-result-home" href="/">Вернуться в магазин</Link>
    </div>
  </section></main>;
}
