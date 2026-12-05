"use client";

import { useState } from "react";
import { useShop } from "@/components/ShopProviders";

export default function ProductDetailActions({ productId, productName }: { productId: string; productName: string }) {
  const { user, addToCart } = useShop();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleAdd() {
    setBusy(true);
    setMessage("");
    try {
      await addToCart(productId);
      setMessage(`«${productName}» добавлен в корзину.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось добавить товар в корзину.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="product-detail-actions">
      <button className="primary-button" type="button" onClick={handleAdd} disabled={busy}>
        {busy ? "Добавляем…" : "Добавить в корзину"}
      </button>
      <p className="product-action-message" role="status" aria-live="polite">{message}</p>
      {!user && <small>Для оформления заказа потребуется войти или зарегистрироваться.</small>}
    </div>
  );
}
