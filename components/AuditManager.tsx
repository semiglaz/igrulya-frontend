"use client";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError, AuditActor, AuditEntry } from "@/lib/admin-api";

type Props = { token: string };
const actionNames: Record<string,string> = {
  "auth.login_succeeded":"Успешный вход сотрудника",
  "staff.created":"Создание сотрудника",
  "staff.roles_updated":"Изменение ролей",
  "staff.status_changed":"Изменение доступа",
  "stock.adjusted":"Корректировка склада",
  "order.created":"Создание заказа",
  "order.status_changed":"Изменение статуса заказа",
  "payment.succeeded":"Успешная оплата",
  "refund.created":"Создание возврата",
};
const entityNames: Record<string,string> = { staff:"Сотрудник", stock_balance:"Остаток склада", order:"Заказ", refund:"Возврат", staff_session:"Сессия сотрудника", payment:"Платёж" };
const dateText = (value:string|null) => value ? new Date(value).toLocaleString("ru-RU") : "—";
export default function AuditManager({token}:Props) {
 const [items,setItems]=useState<AuditEntry[]>([]),[actors,setActors]=useState<AuditActor[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[q,setQ]=useState(""),[action,setAction]=useState(""),[entity,setEntity]=useState(""),[actor,setActor]=useState(""),[from,setFrom]=useState(""),[to,setTo]=useState(""),[selected,setSelected]=useState<AuditEntry|null>(null),[loading,setLoading]=useState(false),[exporting,setExporting]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const [result,actorRows]=await Promise.all([api.audit(token,{q,action,entity_type:entity,actor_user_id:actor,date_from:from,date_to:to,page,page_size:50}),api.auditActors(token)]);setItems(result.items);setActors(actorRows);setTotal(result.total);if(selected&&!result.items.some(x=>x.id===selected.id))setSelected(null);}catch(e){setError(e instanceof ApiError&&e.status===403?"Недостаточно прав для просмотра журнала аудита.":e instanceof Error?e.message:"Не удалось загрузить журнал");}finally{setLoading(false)}},[token,q,action,entity,actor,from,to,page]);
 useEffect(()=>{void load()},[load]);
 async function exportXlsx(){setExporting(true);setError("");try{const blob=await api.exportAudit(token,{q,action,entity_type:entity,actor_user_id:actor,date_from:from,date_to:to});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="igrulya-audit-log.xlsx";a.click();URL.revokeObjectURL(url);}catch(e){setError(e instanceof Error?e.message:"Не удалось сформировать Excel");}finally{setExporting(false)}}
 return <div className="audit-manager">
  <section className="panel"><div className="panel-head"><div><h2>Журнал действий</h2><p>История операций сотрудников и событий безопасности. Выгрузка Excel — максимум 20 000 событий.</p></div><span className="pill">{total.toLocaleString("ru-RU")} записей</span></div>
   <div className="audit-filters"><input value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} placeholder="Поиск: сотрудник, действие, ID, подробности"/><select value={action} onChange={e=>{setAction(e.target.value);setPage(1)}}><option value="">Все действия</option>{Object.entries(actionNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select value={entity} onChange={e=>{setEntity(e.target.value);setPage(1)}}><option value="">Все объекты</option>{Object.entries(entityNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select value={actor} onChange={e=>{setActor(e.target.value);setPage(1)}}><option value="">Все сотрудники</option>{actors.map(a=><option key={a.user_id} value={a.user_id}>{a.email||a.phone||a.user_id} ({a.events_count})</option>)}</select><label>С даты<input type="date" value={from} onChange={e=>{setFrom(e.target.value);setPage(1)}}/></label><label>По дату<input type="date" value={to} onChange={e=>{setTo(e.target.value);setPage(1)}}/></label><button className="secondary" onClick={()=>void load()} disabled={loading}>{loading?"Загрузка…":"Обновить"}</button><button className="primary" onClick={()=>void exportXlsx()} disabled={exporting}>{exporting?"Формируем…":"Экспорт Excel"}</button></div>
   {error&&<div className="alert error">{error}</div>}
   <div className="table-wrap"><table><thead><tr><th>Дата и время</th><th>Сотрудник</th><th>Действие</th><th>Объект</th><th>IP-адрес</th><th></th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td>{dateText(x.created_at)}</td><td><b>{x.actor_email||x.actor_phone||"Системное событие"}</b><small>{x.actor_user_id||"Без пользователя"}</small></td><td>{actionNames[x.action]||x.action}</td><td>{entityNames[x.entity_type]||x.entity_type}<small>{x.entity_id||"—"}</small></td><td>{x.ip_address||"—"}</td><td><button className="small-button" onClick={()=>setSelected(x)}>Подробнее</button></td></tr>)}</tbody></table></div>
   {!items.length&&!loading&&<p className="muted">Записей по выбранным условиям нет.</p>}
   <div className="audit-pagination"><span>Страница {page} · всего {total}</span><div><button className="secondary" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Назад</button><button className="secondary" disabled={page*50>=total||loading} onClick={()=>setPage(p=>p+1)}>Далее</button></div></div>
  </section>
  {selected&&<div className="staff-modal-backdrop" onClick={()=>setSelected(null)}><section className="panel audit-detail" onClick={e=>e.stopPropagation()}><div className="panel-head"><div><h2>Подробности операции</h2><p>{actionNames[selected.action]||selected.action}</p></div><button className="secondary" onClick={()=>setSelected(null)}>Закрыть</button></div><dl><dt>Дата</dt><dd>{dateText(selected.created_at)}</dd><dt>Сотрудник</dt><dd>{selected.actor_email||selected.actor_phone||"Системное событие"}</dd><dt>Действие</dt><dd>{selected.action}</dd><dt>Объект</dt><dd>{entityNames[selected.entity_type]||selected.entity_type}</dd><dt>ID объекта</dt><dd>{selected.entity_id||"—"}</dd><dt>IP-адрес</dt><dd>{selected.ip_address||"—"}</dd></dl><h3>Данные операции</h3><pre>{JSON.stringify(selected.details,null,2)}</pre></section></div>}
 </div>;
}
