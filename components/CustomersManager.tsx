"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, ApiError, Customer, CustomerDetails, Page } from "@/lib/admin-api";

type Props = { token: string };
const orderStatus: Record<string, string> = {
  new: "Новый", awaiting_payment: "Ожидает оплаты", paid: "Оплачен", processing: "В обработке",
  ready_to_ship: "Готов к отправке", shipped: "Отправлен", completed: "Завершён",
  cancelled: "Отменён", waiting_restock: "Ожидает пополнения",
};
const paymentStatus: Record<string, string> = {
  pending: "Ожидает", succeeded: "Успешно", canceled: "Отменён", failed: "Ошибка",
  partially_refunded: "Частичный возврат", refunded: "Возвращён",
};
const date = (value: string | null) => value
  ? new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "—";
const money = (value: string, currency: string) => new Intl.NumberFormat("ru-RU", {
  style: "currency", currency, maximumFractionDigits: 2,
}).format(Number(value));

export default function CustomersManager({ token }: Props) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Page<Customer> | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(async (nextPage = page) => {
    setLoading(true); setError("");
    try { const data = await api.customers(token, query, nextPage); setResult(data); setPage(nextPage); }
    catch (e) { setError(e instanceof ApiError && e.status === 403
      ? "У вашей учётной записи нет права customers.read. Обратитесь к владельцу магазина."
      : e instanceof Error ? e.message : "Не удалось загрузить покупателей"); }
    finally { setLoading(false); }
  }, [token, query, page]);

  useEffect(() => { void load(1); }, [load]);

  async function openCustomer(id: string) {
    setSelectedId(id); setDetail(null); setEditing(false); setDetailLoading(true); setError(""); setNotice("");
    try {
      const data = await api.customer(token, id); setDetail(data);
      setFirstName(data.first_name || ""); setLastName(data.last_name || "");
      setPhone(data.phone || ""); setEmail(data.email || ""); setIsActive(data.is_active);
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось открыть карточку покупателя"); }
    finally { setDetailLoading(false); }
  }

  function search(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void load(1); }
  const close = () => { setSelectedId(null); setDetail(null); setEditing(false); setError(""); setNotice(""); };

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!detail) return;
    if (!phone.trim() && !email.trim()) { setError("У пользователя должен остаться телефон или email."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      await api.updateCustomer(token, detail.id, {
        first_name: firstName.trim() || null, last_name: lastName.trim() || null,
        phone: phone.trim() || null, email: email.trim() || null, is_active: isActive,
      });
      const refreshed = await api.customer(token, detail.id);
      setDetail(refreshed); setFirstName(refreshed.first_name || ""); setLastName(refreshed.last_name || "");
      setPhone(refreshed.phone || ""); setEmail(refreshed.email || ""); setIsActive(refreshed.is_active);
      setNotice("Данные покупателя сохранены."); setEditing(false);
      await load(page);
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось сохранить покупателя"); }
    finally { setBusy(false); }
  }

  async function removeCustomer() {
    if (!detail) return;
    const confirmed = window.confirm("Удалить аккаунт покупателя? Аккаунт будет отключён, профильные контакты и адреса удалятся. История заказов и сохранённые в заказах данные останутся в CRM.");
    if (!confirmed) return;
    setBusy(true); setError(""); setNotice("");
    try { await api.deleteCustomer(token, detail.id); close(); setNotice("Аккаунт отключён, профильные данные удалены. История заказов сохранена."); await load(page); }
    catch (e) { setError(e instanceof Error ? e.message : "Не удалось удалить аккаунт"); }
    finally { setBusy(false); }
  }

  return <div className="customer-manager">
    {!selectedId && error && <div className="alert error">{error}</div>}
    {!selectedId && notice && <div className="alert success">{notice}</div>}
    <section className="panel">
      <div className="panel-head"><div><h2>Покупатели магазина</h2><p>Зарегистрированные клиенты, их заказы и контактные данные.</p></div><button className="secondary" onClick={() => void load(page)} disabled={loading}>↻ Обновить</button></div>
      <form className="filters" onSubmit={search}>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Имя, телефон или электронная почта" />
        <button className="primary" disabled={loading}>Найти</button>
      </form>
      {loading ? <div className="empty">Загружаем покупателей…</div> : result?.items.length ? <div className="table-wrap"><table><thead><tr><th>ПОКУПАТЕЛЬ</th><th>КОНТАКТЫ</th><th>ЗАКАЗЫ</th><th>ПОСЛЕДНИЙ ЗАКАЗ</th><th>РЕГИСТРАЦИЯ</th><th/></tr></thead><tbody>
        {result.items.map(customer => <tr key={customer.id}>
          <td><b>{customer.name || "Имя не указано"}</b><small className="subline">ID: {customer.id.slice(0, 8)}…</small></td>
          <td>{customer.phone || "Телефон не указан"}<small className="subline">{customer.email || "Email не указан"}</small></td>
          <td><b>{customer.orders_count}</b></td><td>{date(customer.last_order_at)}</td><td>{date(customer.created_at)}</td>
          <td><button className="table-action" onClick={() => void openCustomer(customer.id)}>Открыть</button></td>
        </tr>)}
      </tbody></table></div> : <div className="empty">Покупатели не найдены.</div>}
      <div className="pagination"><span>Страница {page} · {result?.total ?? 0} покупателей</span><div className="form-actions"><button className="secondary" disabled={page <= 1 || loading} onClick={() => void load(page - 1)}>Назад</button><button className="secondary" disabled={!result || page * result.page_size >= result.total || loading} onClick={() => void load(page + 1)}>Далее</button></div></div>
    </section>

    {selectedId && <section className="panel customer-detail-panel">
      <div className="panel-head"><div><p className="eyebrow">КАРТОЧКА ПОКУПАТЕЛЯ</p><h2>{detail?.name || "Покупатель"}</h2></div><div className="form-actions"><button className="secondary" disabled={!detail || busy} onClick={() => setEditing(v => !v)}>{editing ? "Отменить редактирование" : "Редактировать"}</button><button className="table-action danger-action" disabled={!detail || busy} onClick={() => void removeCustomer()}>Удалить аккаунт</button><button className="secondary" onClick={close}>Закрыть</button></div></div>
      {detailLoading ? <div className="empty">Загружаем карточку покупателя…</div> : detail && <>
        {editing && <form className="admin-form" onSubmit={saveCustomer}>
          <h3>Редактирование данных</h3>
          <div className="form-row"><label>Имя<input maxLength={100} value={firstName} onChange={e=>setFirstName(e.target.value)}/></label><label>Фамилия<input maxLength={100} value={lastName} onChange={e=>setLastName(e.target.value)}/></label></div>
          <div className="form-row"><label>Телефон<input maxLength={32} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+7…"/></label><label>Email<input type="email" maxLength={320} value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label></div>
          <label>Статус аккаунта<select value={isActive?"active":"inactive"} onChange={e=>setIsActive(e.target.value==="active")}><option value="active">Активен</option><option value="inactive">Отключён</option></select></label>
          <p className="helper-note">Должен остаться хотя бы один способ связи: телефон или email. При изменении контакта подтверждение соответствующего контакта сбрасывается.</p>
          <div className="form-actions"><button className="primary" disabled={busy}>{busy?"Сохраняем…":"Сохранить изменения"}</button><button type="button" className="secondary" disabled={busy} onClick={()=>setEditing(false)}>Отмена</button></div>
        </form>}
        <div className="customer-info-grid">
          <div className="detail-card"><h3>Контактные данные</h3><b>{detail.name || "Имя не указано"}</b><span>{detail.phone || "Телефон не указан"}</span><span>{detail.email || "Email не указан"}</span><small>Профиль: {detail.is_active ? "Активен" : "Неактивен"}</small><small>Телефон подтверждён: {detail.is_phone_verified ? "Да" : "Нет"}</small><small>Email подтверждён: {detail.is_email_verified ? "Да" : "Нет"}</small><small>Регистрация: {date(detail.created_at)}</small><small>ID: {detail.id}</small></div>
          <div className="detail-card"><h3>Сводка</h3><b>{detail.orders.length} последних заказов</b><span>В карточке показано не более 50 заказов.</span><span>Сохранённых адресов: {detail.addresses.length}</span></div>
        </div>
        <div className="detail-section"><h3>История заказов</h3>{detail.orders.length === 0 ? <p className="muted">У покупателя пока нет заказов.</p> : <div className="table-wrap"><table><thead><tr><th>ЗАКАЗ</th><th>СТАТУС</th><th>ОПЛАТА</th><th>СУММА</th><th>ДАТА</th></tr></thead><tbody>{detail.orders.map(order => <tr key={order.id}><td><b>#{order.order_number}</b></td><td><span className={`pill pill-${order.status}`}>{orderStatus[order.status] || order.status}</span></td><td><span className={`pill pill-${order.payment_status}`}>{paymentStatus[order.payment_status] || order.payment_status}</span></td><td className="money">{money(order.grand_total, order.currency)}</td><td>{date(order.created_at)}</td></tr>)}</tbody></table></div>}</div>
        <div className="detail-section"><h3>Сохранённые адреса</h3>{detail.addresses.length === 0 ? <p className="muted">Сохранённых адресов нет.</p> : <div className="customer-address-grid">{detail.addresses.map(address => <div className="detail-card" key={address.id}><div className="address-title"><b>{address.title}</b>{address.is_default && <span className="pill pill-succeeded">Основной</span>}</div><span>{address.recipient_name} · {address.phone}</span><span>{[address.postal_code, address.country, address.region, address.city, address.address_line].filter(Boolean).join(", ")}</span></div>)}</div>}</div>
      </>}
      {error && <div className="alert error customer-error">{error}</div>}
      {notice && <div className="alert success customer-error">{notice}</div>}
    </section>}
  </div>;
}
