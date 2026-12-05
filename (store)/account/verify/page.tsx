"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { verifyEmail } from "@/lib/api";

export default function VerifyEmailPage() {
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("Откройте ссылку из письма, чтобы подтвердить адрес.");
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("token") || "";
    setToken(value);
    if (!value) setMessage("В ссылке отсутствует токен подтверждения.");
  }, []);

  async function confirmEmail() {
    if (!token || busy || ok) return;
    setBusy(true);
    setMessage("Подтверждаем email…");
    try {
      const result = await verifyEmail(token);
      setOk(true);
      setMessage(result.message);
      // Remove the one-time token from the visible URL after successful confirmation.
      window.history.replaceState({}, "", "/account/verify");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось подтвердить email");
    } finally {
      setBusy(false);
    }
  }

  return <main><SiteHeader/><section className="account-wrap"><div className="account-card">
    <h1>Подтверждение email</h1><p role="status">{message}</p>
    {token && !ok && <button className="primary-button" type="button" disabled={busy} onClick={() => void confirmEmail()}>{busy ? "Подтверждаем…" : "Подтвердить email"}</button>}
    {ok && <Link className="primary-button" href="/account">Перейти ко входу</Link>}
    {!token && <Link className="secondary-button" href="/account">Вернуться в личный кабинет</Link>}
  </div></section></main>;
}
