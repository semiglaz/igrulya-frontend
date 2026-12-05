"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { API_BASE, api, ApiError, FinanceSummary } from "@/lib/admin-api";

type Props = { token: string };
const money = (value: string, currency = "RUB") => new Intl.NumberFormat("ru-RU", { style: "currency", currency: currency === "MIXED" ? "RUB" : currency, maximumFractionDigits: 2 }).format(Number(value || 0));
const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

export default function FinanceManager({ token }: Props) {
  const today = useMemo(() => new Date(), []);
  const monthStart = useMemo(() => new Date(today.getFullYear(), today.getMonth(), 1), [today]);
  const [dateFrom, setDateFrom] = useState(isoDate(monthStart));
  const [dateTo, setDateTo] = useState(isoDate(today));
  const [data, setData] = useState<FinanceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await api.financeSummary(token, dateFrom, dateTo)); }
    catch (e) { setError(e instanceof ApiError && e.status === 403 ? "У вашей учётной записи нет права finance.read. Обратитесь к владельцу магазина." : e instanceof Error ? e.message : "Не удалось загрузить отчёт"); }
    finally { setLoading(false); }
  }, [token, dateFrom, dateTo]);
  useEffect(() => { void load(); }, [load]);

  async function exportXlsx() {
    setExporting(true); setError("");
    try {
      const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo, currency: "RUB" });
      const response = await fetch(`${API_BASE}/admin/finance/export.xlsx?${params}`, { headers: { Authorization: `Bearer ${token}` }, credentials: "include", cache: "no-store" });
      if (!response.ok) { let message = `Ошибка экспорта (${response.status})`; try { const body = await response.json(); if (body.detail) message = body.detail; } catch {} throw new Error(message); }
      const blob = await response.blob(); const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = `igrulya-finance-${dateFrom}-${dateTo}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось выгрузить отчёт"); }
    finally { setExporting(false); }
  }

  const maxDaily = Math.max(1, ...(data?.daily.map(x => Number(x.amount)) ?? [1]));
  return <div className="finance-manager">
    <div className="panel finance-filter"><div className="finance-filter-fields">
      <label>Период с<input type="date" value={dateFrom} max={dateTo} onChange={e=>setDateFrom(e.target.value)}/></label>
      <label>Период по<input type="date" value={dateTo} min={dateFrom} onChange={e=>setDateTo(e.target.value)}/></label>
      <button className="primary" onClick={()=>void load()} disabled={loading}>{loading?"Загружаем…":"Обновить отчёт"}</button>
      <button className="secondary" onClick={()=>void exportXlsx()} disabled={exporting||!data}>{exporting?"Формируем…":"Выгрузить Excel"}</button>
    </div></div>
    {error && <div className="alert error">{error}</div>}
    {loading && !data ? <div className="panel muted">Загружаем финансовые показатели…</div> : data && <>
      <div className="stats-grid finance-stats">
        <Metric label="Успешные платежи" value={money(data.gross_payments,data.currency)} hint={`${data.successful_payments_count} платежей`} />
        <Metric label="Оплаченные заказы" value={data.paid_orders_count.toLocaleString("ru-RU")} hint="Уникальные заказы с успешным платежом" />
        <Metric label="Возвраты" value={money(data.refunds_total,data.currency)} hint={`${data.successful_refunds_count} успешных возвратов`} />
        <Metric label="Чистые поступления" value={money(data.net_received,data.currency)} hint="Платежи минус успешные возвраты" />
      </div>
      <div className="finance-grid">
        <section className="panel"><div className="panel-head"><div><h2>Поступления по дням</h2><p>Сумма успешных платежей по дате создания записи</p></div></div>
          {data.daily.length ? <div className="finance-bars">{data.daily.map(day=><div className="finance-bar-item" key={day.date} title={`${day.date}: ${money(day.amount,data.currency)}`}><div className="finance-bar-track"><i style={{height:`${Math.max(3,Number(day.amount)/maxDaily*100)}%`}}/></div><small>{day.date.slice(5)}</small></div>)}</div> : <p className="muted">За выбранный период успешных платежей нет.</p>}
        </section>
        <section className="panel"><div className="panel-head"><div><h2>По платёжным провайдерам</h2><p>Только успешно завершённые платежи</p></div></div>
          {data.by_provider.length ? <div className="finance-provider-list">{data.by_provider.map(x=><div key={x.provider}><span>{x.provider}</span><b>{money(x.amount,data.currency)}</b></div>)}</div> : <p className="muted">Нет данных за выбранный период.</p>}
        </section>
      </div>
      <section className="panel"><div className="panel-head"><div><h2>Статусы фискальных чеков</h2><p>Чеки, связанные с платежами, созданными в выбранном периоде</p></div></div>
        {data.receipts.length ? <div className="finance-provider-list">{data.receipts.map((r,i)=><div key={`${r.type}-${r.status}-${i}`}><span>{receiptType(r.type)} · {receiptStatus(r.status)}</span><b>{r.count}</b></div>)}</div> : <p className="muted">Фискальные чеки в этом периоде не найдены.</p>}
      </section>
      <section className="panel finance-limitations"><h2>Методика расчёта</h2><ul>{data.limitations.map(x=><li key={x}>{x}</li>)}</ul></section>
    </>}
  </div>;
}
function Metric({label,value,hint}:{label:string;value:string;hint:string}){return <div className="stat-card"><div className="stat-top"><span>{label}</span></div><strong>{value}</strong><small>{hint}</small></div>}
function receiptType(v:string){return ({income:"Приход",income_return:"Возврат прихода",expense:"Расход",expense_return:"Возврат расхода"} as Record<string,string>)[v]??v}
function receiptStatus(v:string){return ({pending:"Ожидает",succeeded:"Успешно",registered:"Зарегистрирован",failed:"Ошибка",canceled:"Отменён"} as Record<string,string>)[v]??v}
