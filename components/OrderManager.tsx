"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError, FiscalReceipt, OrderDetails, OrderPayment, OrderRow, OrderStatus, PaymentStatus } from "@/lib/admin-api";

type Props = { token: string };
const statusLabels: Record<string,string> = {
  new:"Новый", awaiting_payment:"Ожидает оплаты", paid:"Оплачен", processing:"Обработан",
  packed:"Упакован", in_transit:"В пути", ready_for_pickup:"Готов к получению",
  ready_to_ship:"Готов к отправке", shipped:"В пути", completed:"Завершён",
  cancelled:"Отменён", waiting_restock:"Ожидает пополнения",
};
const paymentLabels: Record<string,string> = {
  pending:"Ожидает", succeeded:"Успешно", canceled:"Отменён", failed:"Ошибка",
  partially_refunded:"Частичный возврат", refunded:"Возвращён",
};
const shipmentLabels: Record<string,string> = {
  created:"Запись отправления создана", label_created:"Этикетка создана", handed_over:"Передано перевозчику",
  in_transit:"В пути", ready_for_pickup:"Готово к выдаче", delivered:"Доставлено", cancelled:"Отменено",
};
const dispatchLabels: Record<string,string> = {
  manual:"Ручная регистрация", pending:"Ожидает отправки", processing:"Регистрируется у перевозчика",
  succeeded:"Зарегистрировано у перевозчика", needs_configuration:"Требуется настройка", failed:"Ошибка регистрации",
};
const refundLabels: Record<string,string> = {pending:"Ожидает",processing:"Обрабатывается",succeeded:"Успешно",canceled:"Отменён",failed:"Ошибка"};
const receiptStatusLabels: Record<string,string> = {pending:"Ожидает регистрации",succeeded:"Зарегистрирован",registered:"Зарегистрирован",canceled:"Отменён",failed:"Ошибка регистрации",processing:"Обрабатывается"};
// Mirrors the Backend transition policy. Backend remains authoritative and can reject a transition.
const transitions: Record<OrderStatus, OrderStatus[]> = {
  new:["awaiting_payment","cancelled"],
  awaiting_payment:["cancelled","waiting_restock"],
  paid:["processing","cancelled","waiting_restock"],
  processing:["packed","cancelled","waiting_restock"],
  packed:["in_transit","cancelled","waiting_restock"],
  in_transit:["ready_for_pickup","cancelled"],
  ready_for_pickup:["completed","cancelled"],
  ready_to_ship:["packed","in_transit","waiting_restock","cancelled"],
  shipped:["ready_for_pickup","completed","cancelled"],
  completed:["cancelled"], cancelled:[], waiting_restock:["processing","cancelled"],
};
const money=(v:string,currency="RUB")=>new Intl.NumberFormat("ru-RU",{style:"currency",currency,maximumFractionDigits:2}).format(Number(v));
const date=(v:string|null)=>v?new Intl.DateTimeFormat("ru-RU",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v)):"—";
const deliveryAddress=(v:unknown):string=>{
  if(typeof v==="string"){try{v=JSON.parse(v)}catch{return String(v)}}
  if(!v||typeof v!=="object")return "Не указан";
  const data=v as Record<string,unknown>;
  const point=data.pickup_point&&typeof data.pickup_point==="object"?data.pickup_point as Record<string,unknown>:{};
  const address=String(point.address||data.full_address||data.address||"").trim();
  const city=String(point.city||data.city||"").trim();
  const name=String(point.name||"").trim();
  return [city&&address&&!address.toLowerCase().startsWith(city.toLowerCase())?city:null,address].filter(Boolean).join(", ")||name||"Адрес ПВЗ не указан";
};

export default function OrderManager({token}:Props){
  const [items,setItems]=useState<OrderRow[]>([]); const [total,setTotal]=useState(0); const [page,setPage]=useState(1);
  const [query,setQuery]=useState(""); const [status,setStatus]=useState(""); const [paymentStatus,setPaymentStatus]=useState("");
  const [loading,setLoading]=useState(false); const [error,setError]=useState(""); const [selectedId,setSelectedId]=useState<string|null>(null);
  const [detail,setDetail]=useState<OrderDetails|null>(null); const [payments,setPayments]=useState<OrderPayment[]>([]); const [receipts,setReceipts]=useState<FiscalReceipt[]>([]);
  const [detailLoading,setDetailLoading]=useState(false); const [canCancel,setCanCancel]=useState(false); const [nextStatus,setNextStatus]=useState<OrderStatus|"">(""); const [comment,setComment]=useState(""); const [actionBusy,setActionBusy]=useState(false); const [message,setMessage]=useState(""); const [receiptsError,setReceiptsError]=useState("");
  const [carrierBusy,setCarrierBusy]=useState(false);
  const [fivepostSupplyDates,setFivepostSupplyDates]=useState<Record<string,string>>({});
  const load=useCallback(async(p=page)=>{setLoading(true);setError("");try{const r=await api.orders(token,query,status,paymentStatus,p);setItems(r.items);setTotal(r.total);setPage(r.page);}catch(e){setError(e instanceof Error?e.message:"Не удалось загрузить заказы");}finally{setLoading(false);}},[token,query,status,paymentStatus,page]);
  useEffect(()=>{void load(1);},[token]);
  useEffect(()=>{let active=true;api.canCancelOrders(token).then(r=>{if(active)setCanCancel(r.allowed);}).catch(()=>{if(active)setCanCancel(false);});return()=>{active=false;};},[token]);
  const open=useCallback(async(id:string)=>{setSelectedId(id);setDetail(null);setMessage("");setReceiptsError("");setDetailLoading(true);setError("");try{const [d,p,r]=await Promise.allSettled([api.order(token,id),api.orderPayments(token,id),api.orderReceipts(token,id)]);if(d.status==="rejected")throw d.reason;setDetail(d.value);if(p.status==="fulfilled")setPayments(p.value);else setPayments([]);if(r.status==="fulfilled")setReceipts(r.value);else{setReceipts([]);setReceiptsError(r.reason instanceof Error?r.reason.message:"Нет доступа к фискальным чекам");}setNextStatus("");setComment("");}catch(e){setError(e instanceof Error?e.message:"Не удалось загрузить заказ");}finally{setDetailLoading(false);}},[token]);
  const allowed=useMemo(()=>detail?(transitions[detail.status as OrderStatus]||[]).filter(s=>(s!=="cancelled"||canCancel)&&!( ["processing","packed","in_transit","ready_for_pickup","ready_to_ship","shipped"].includes(s)&&detail.payment_status!=="succeeded")):[],[detail,canCancel]);
  async function changeStatus(){if(!detail||!nextStatus)return;setActionBusy(true);setError("");setMessage("");try{await api.changeOrderStatus(token,detail.id,nextStatus,comment.trim()||undefined);setMessage("Статус заказа обновлён.");await open(detail.id);await load(page);}catch(e){setError(e instanceof ApiError?e.message:e instanceof Error?e.message:"Не удалось изменить статус");}finally{setActionBusy(false);}}
  async function retryCarrierDispatch(){
    if(!detail)return;
    setCarrierBusy(true);setError("");setMessage("");
    try{
      const result=await api.retryCarrierDispatch(token,detail.id);
      await open(detail.id);
      setMessage(result.status==="succeeded"?"Отправление зарегистрировано у перевозчика.":result.error||"Повторная регистрация выполнена. Проверьте статус отправления.");
    }catch(e){setError(e instanceof Error?e.message:"Не удалось повторить регистрацию отправления");}
    finally{setCarrierBusy(false);}
  }
  async function createFivepostSupply(shipment:{id:string;provider:string}){
    if(!detail)return;
    const localDate=fivepostSupplyDates[shipment.id];
    if(!localDate){setError("Укажите дату и время сдачи поставки 5Post.");return;}
    const parsedDate=new Date(localDate);
    if(Number.isNaN(parsedDate.getTime())||parsedDate.getTime()<=Date.now()){setError("Дата сдачи 5Post должна быть в будущем.");return;}
    setCarrierBusy(true);setError("");setMessage("");
    try{
      const result=await api.createFivepostSupply(token,[shipment.id],parsedDate.toISOString());
      await open(detail.id);
      setMessage(`Поставка 5Post ${result.number?`№ ${result.number}`:result.supply_id} создана. Проверьте её детали в кабинете 5Post.`);
    }catch(e){setError(e instanceof Error?e.message:"Не удалось создать поставку 5Post");}
    finally{setCarrierBusy(false);}
  }
  async function refreshCarrierShipment(shipment:{id:string;provider:string}){
    if(!detail)return;
    setCarrierBusy(true);setError("");setMessage("");
    try{await api.refreshCarrierShipment(token,shipment.id,shipment.provider);await open(detail.id);setMessage("Статус перевозчика обновлён.");}
    catch(e){setError(e instanceof Error?e.message:"Не удалось обновить статус отправления");}
    finally{setCarrierBusy(false);}
  }
  async function refreshReceipt(receipt:FiscalReceipt){if(!detail)return;setActionBusy(true);setError("");try{await api.refreshReceipt(token,detail.id,receipt.id);const r=await api.orderReceipts(token,detail.id);setReceipts(r);setMessage("Статус фискального чека обновлён.");}catch(e){setError(e instanceof Error?e.message:"Не удалось обновить чек");}finally{setActionBusy(false);}}
  const close=()=>{setSelectedId(null);setDetail(null);setPayments([]);setReceipts([]);setMessage("");};
  return <div className="order-manager">
    {error&&!selectedId&&<div className="alert error">{error}</div>}
    <section className="panel"><div className="panel-head"><div><h2>Заказы магазина</h2><p>Всего заказов: {total}. Откройте заказ для подробностей и управления.</p></div><button className="secondary" onClick={()=>void load(page)} disabled={loading}>↻ Обновить</button></div>
      <form className="filters" onSubmit={e=>{e.preventDefault();void load(1);}}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Номер заказа или телефон"/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Все статусы заказа</option>{Object.entries(statusLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value)}><option value="">Все оплаты</option>{Object.entries(paymentLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button className="primary" disabled={loading}>Найти</button></form>
      {loading?<div className="empty">Загружаем заказы…</div>:items.length===0?<div className="empty">Заказы не найдены или у сотрудника нет права orders.read.</div>:<div className="table-wrap"><table><thead><tr><th>ЗАКАЗ</th><th>ПОКУПАТЕЛЬ</th><th>СТАТУС</th><th>ОПЛАТА</th><th>СУММА</th><th>ДАТА</th><th/></tr></thead><tbody>{items.map(o=><tr key={o.id}><td><b>#{o.order_number}</b><small className="subline">{o.id.slice(0,8)}…</small></td><td>{o.customer_name}<small className="subline">{o.customer_phone}</small></td><td><span className={`pill pill-${o.status}`}>{statusLabels[o.status]||o.status}</span></td><td><span className={`pill pill-${o.payment_status}`}>{paymentLabels[o.payment_status]||o.payment_status}</span></td><td className="money">{money(o.grand_total,o.currency)}</td><td>{date(o.created_at)}</td><td><button className="table-action" onClick={()=>void open(o.id)}>Открыть</button></td></tr>)}</tbody></table></div>}
      <div className="pagination"><span>Страница {page} · {total} заказов</span><div className="form-actions"><button className="secondary" disabled={page<=1||loading} onClick={()=>void load(page-1)}>Назад</button><button className="secondary" disabled={page*25>=total||loading} onClick={()=>void load(page+1)}>Далее</button></div></div>
    </section>
    {selectedId&&<section className="panel order-detail-panel"><div className="panel-head"><div><p className="eyebrow">КАРТОЧКА ЗАКАЗА</p><h2>{detail?`Заказ № ${detail.order_number}`:"Загрузка заказа"}</h2></div><button className="secondary" onClick={close}>Закрыть</button></div>
      {detailLoading?<div className="empty">Загружаем подробности заказа…</div>:detail&&<>
        <div className="order-status-strip"><span className={`pill pill-${detail.status}`}>{statusLabels[detail.status]}</span><span className={`pill pill-${detail.payment_status}`}>Оплата: {paymentLabels[detail.payment_status]}</span><span className="muted">Создан: {date(detail.created_at)}</span></div>
        <div className="order-detail-grid">
          <div className="detail-card"><h3>Покупатель</h3><b>{detail.customer.name}</b><span>{detail.customer.phone}</span><span>{detail.customer.email||"Email не указан"}</span><small>ID пользователя: {detail.user_id}</small></div>
          <div className="detail-card"><h3>Доставка</h3><b>{detail.delivery.provider||"Не указана"}</b><span>Пункт выдачи: {detail.delivery.point_code||"—"}</span><span>{deliveryAddress(detail.delivery.address)}</span><small>Срок резерва: {date(detail.reservation_expires_at)}</small></div>
        </div>
        {detail.promo_code&&<div className="detail-card"><h3>Промокод</h3><b>{detail.promo_code}</b></div>}
        <div className="detail-section"><h3>Состав заказа</h3><div className="table-wrap"><table><thead><tr><th>ТОВАР</th><th>АРТИКУЛ</th><th>ЦЕНА</th><th>КОЛ-ВО</th><th>СУММА</th></tr></thead><tbody>{detail.items.map((x,i)=><tr key={`${x.product_id||x.name}-${i}`}><td>{x.name}</td><td>{x.article||"—"}</td><td>{money(x.unit_price,detail.currency)}</td><td>{x.quantity}</td><td className="money">{money(x.line_total,detail.currency)}</td></tr>)}</tbody></table></div>
          <div className="totals"><span>Товары <b>{money(detail.subtotal,detail.currency)}</b></span><span>Скидка <b>−{money(detail.discount_total,detail.currency)}</b></span><span>Доставка <b>{money(detail.delivery_total,detail.currency)}</b></span><strong>Итого <b>{money(detail.grand_total,detail.currency)}</b></strong></div>
        </div>
        <div className="detail-section"><h3>Отправления и отслеживание</h3>
          {detail.shipments.length===0?<p className="muted">После подтверждения оплаты система автоматически зарегистрирует заказ у выбранного перевозчика. Здесь появится результат регистрации.</p>:detail.shipments.map(sh=><div className="payment-card" key={sh.id}>
            <div className="payment-card-head"><div><b>{sh.provider.toUpperCase()} · {sh.tracking_number||"Трек-номер ожидается"}</b><small>{sh.provider_shipment_id?`ID отправления: ${sh.provider_shipment_id}`:`Внутренний ID: ${sh.id}`}</small></div><span className="pill">{shipmentLabels[sh.status]||sh.status}</span></div>
            <small>Автоматическая регистрация: {dispatchLabels[sh.auto_dispatch_status||"manual"]||sh.auto_dispatch_status||"неизвестно"}</small>
            {sh.auto_dispatch_error&&<div className="alert error" style={{marginTop:8}}>{sh.auto_dispatch_error}</div>}
            {sh.sender_pickup_point_snapshot&&<small>Способ сдачи: {String(sh.sender_pickup_point_snapshot.description||sh.sender_pickup_point_snapshot.mode||"настроен")}</small>}
            {sh.fivepost_supply_id?<div className="alert success" style={{marginTop:8}}>Поставка 5Post создана {sh.fivepost_supply_number?`№ ${sh.fivepost_supply_number}`:""}. Статус: {sh.fivepost_supply_status||"не указан"}.</div>:null}
            {sh.provider==="5post"&&sh.auto_dispatch_status==="succeeded"&&!sh.fivepost_supply_id&&<div className="status-change-form" style={{marginTop:12}}><label>Дата и время самостоятельной сдачи в 5Post<input type="datetime-local" value={fivepostSupplyDates[sh.id]||""} onChange={e=>setFivepostSupplyDates(prev=>({...prev,[sh.id]:e.target.value}))}/></label><button type="button" className="secondary" disabled={carrierBusy||!fivepostSupplyDates[sh.id]} onClick={()=>void createFivepostSupply(sh)}>{carrierBusy?"Создаём поставку…":"Создать поставку 5Post"}</button><small className="helper-note">Сначала регистрируется заказ 5Post после оплаты. Поставка для самопривоза создаётся отдельно на выбранную дату.</small></div>}
            <div className="form-actions" style={{marginTop:10}}>
              {(sh.auto_dispatch_status==="failed"||sh.auto_dispatch_status==="needs_configuration"||sh.auto_dispatch_status==="pending")&&<button type="button" className="primary" disabled={carrierBusy||detail.payment_status!=="succeeded"} onClick={()=>void retryCarrierDispatch()}>Повторить регистрацию</button>}
              <button type="button" className="secondary" disabled={carrierBusy||!sh.provider_shipment_id||!["cdek","ozon","fivepost"].includes(sh.provider)} onClick={()=>void refreshCarrierShipment(sh)}>Обновить статус у перевозчика</button>
            </div>
            {sh.events.length>0&&<div className="refund-list"><b>События доставки</b>{sh.events.map((ev,i)=><div key={`${ev.event_time||"event"}-${i}`}><span>{ev.description||shipmentLabels[ev.status]||ev.status}</span><small>{ev.location||"Местоположение не указано"} · {date(ev.event_time)}</small></div>)}</div>}
          </div>)}
          <p className="helper-note">Ozon и СДЭК регистрируют отправление после оплаты. 5Post регистрирует заказ после оплаты, а отдельную поставку для самостоятельной сдачи нужно сформировать на дату поездки в пункт приёма.</p>
        </div>
        <div className="detail-section"><h3>Изменение статуса заказа</h3>{allowed.length===0?<p className="muted">Для текущего статуса нет доступных ручных переходов.</p>:<div className="status-change-form"><select value={nextStatus} onChange={e=>setNextStatus(e.target.value as OrderStatus)}><option value="">Выберите новый статус</option>{allowed.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select><input value={comment} onChange={e=>setComment(e.target.value)} placeholder="Комментарий (необязательно)"/><button className="primary" disabled={!nextStatus||actionBusy} onClick={()=>void changeStatus()}>{actionBusy?"Сохраняем…":"Изменить статус"}</button></div>}<p className="helper-note">Отменять заказ при любом статусе может только владелец или администратор. Отмена статуса не отменяет отправление у перевозчика и не возвращает деньги автоматически; перевозку и возврат оплаты нужно обработать отдельно. Для заказов в пути/ПВЗ складской остаток не восстанавливается автоматически — товар должен физически вернуться на склад.</p></div>
        <div className="detail-section"><h3>История статусов</h3>{detail.status_history.length===0?<p className="muted">История пока пуста.</p>:<div className="timeline">{detail.status_history.map((h,i)=><div className="timeline-item" key={`${h.created_at}-${i}`}><b>{h.old_status?statusLabels[h.old_status]||h.old_status+" → ":"Создан → "}{statusLabels[h.new_status]||h.new_status}</b><span>{h.comment||"Без комментария"}</span><small>{date(h.created_at)}</small></div>)}</div>}</div>
        <div className="detail-section"><h3>Платежи и возвраты</h3>{payments.length===0?<p className="muted">Платёжные попытки не найдены.</p>:payments.map(p=><div className="payment-card" key={p.id}><div className="payment-card-head"><div><b>{p.provider.toUpperCase()} · {money(p.amount,p.currency)}</b><small>{p.provider_payment_id?`ID ЮKassa: ${p.provider_payment_id}`:`Внутренний ID: ${p.id}`}</small></div><span className={`pill pill-${p.status}`}>{paymentLabels[p.status]||p.status}</span></div><small>Создан: {date(p.created_at)}</small>{p.refunds.length>0&&<div className="refund-list"><b>Возвраты</b>{p.refunds.map(r=><div key={r.id}><span>{money(r.amount,p.currency)} · {refundLabels[r.status]||r.status}</span><small>{r.reason||"Причина не указана"} · {date(r.created_at)}</small></div>)}</div>}</div>)}</div>
        <div className="detail-section"><h3>Фискальные чеки</h3>{receiptsError?<div className="alert error">Не удалось получить чеки: {receiptsError}</div>:receipts.length===0?<p className="muted">Фискальные чеки пока не зарегистрированы.</p>:<div className="table-wrap"><table><thead><tr><th>ТИП</th><th>СТАТУС</th><th>ДАТА</th><th>ССЫЛКА</th><th/></tr></thead><tbody>{receipts.map(r=><tr key={r.id}><td>{receiptType(r.receipt_type)}</td><td>{receiptStatusLabels[r.status]||r.status}</td><td>{date(r.created_at)}</td><td>{r.receipt_url?<a href={r.receipt_url} target="_blank" rel="noreferrer">Открыть чек ↗</a>:"—"}</td><td><button className="table-action" disabled={actionBusy||!r.provider_receipt_id} onClick={()=>void refreshReceipt(r)}>Обновить</button></td></tr>)}</tbody></table></div>}<p className="helper-note">Обновление статуса чека обращается к ЮKassa. Если у сотрудника нет права fiscal.read, Backend вернёт отказ.</p></div>
      </>}
      {message&&<div className="alert success order-message">{message}</div>}
      {error&&<div className="alert error order-message">{error}</div>}
    </section>}
  </div>;
}
function receiptType(v:string){return ({income:"Приход",income_return:"Возврат прихода",prepayment_offset:"Зачёт предоплаты"} as Record<string,string>)[v]||v;}
