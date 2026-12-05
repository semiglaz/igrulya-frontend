"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, PromoCodeAdmin, PromoCodeAdminPayload } from "@/lib/admin-api";

type Props = { token: string };
type FormState = { code:string; discount_type:"percent"|"amount"; discount_value:string; starts_at:string; ends_at:string; is_active:boolean };
const blank = ():FormState => ({code:"",discount_type:"percent",discount_value:"",starts_at:"",ends_at:"",is_active:true});
const EKB_OFFSET_MS = 5 * 60 * 60 * 1000;
function ekbToUtc(value:string){
  const m=value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if(!m) throw new Error("Укажите корректную дату и время по Екатеринбургу");
  const [,y,mo,d,h,mi]=m;
  return new Date(Date.UTC(Number(y),Number(mo)-1,Number(d),Number(h),Number(mi))-EKB_OFFSET_MS).toISOString();
}
function utcToEkb(value:string|null){
  if(!value)return "";
  return new Date(new Date(value).getTime()+EKB_OFFSET_MS).toISOString().slice(0,16);
}
function formatEkb(value:string|null){return value?new Intl.DateTimeFormat("ru-RU",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Yekaterinburg"}).format(new Date(value))+" Екб":"—";}
function promoStatus(p:PromoCodeAdmin){
 if(!p.is_active)return "Отключён";
 const now=Date.now();
 if(p.starts_at&&now<new Date(p.starts_at).getTime())return "Запланирован";
 if(p.ends_at&&now>new Date(p.ends_at).getTime())return "Истёк";
 return p.usage_count?`Активен · использован ${p.usage_count} раз`:"Активен";
}
export default function PromoCodesManager({token}:Props){
 const [items,setItems]=useState<PromoCodeAdmin[]>([]); const [form,setForm]=useState<FormState>(blank()); const [editing,setEditing]=useState<string|null>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
 const load=useCallback(async()=>{try{const result=await api.promoCodes(token);setItems(result.items);}catch(e){setError(e instanceof Error?e.message:"Не удалось загрузить промокоды");}},[token]);
 useEffect(()=>{void load();},[load]);
 function edit(p:PromoCodeAdmin){setEditing(p.id);setForm({code:p.code,discount_type:p.discount_type,discount_value:p.discount_value,starts_at:utcToEkb(p.starts_at),ends_at:utcToEkb(p.ends_at),is_active:p.is_active});setError("");setNotice("");}
 function reset(){setEditing(null);setForm(blank());}
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");setNotice("");try{
   const value=Number(form.discount_value);if(!Number.isFinite(value)||value<=0)throw new Error("Укажите положительную величину скидки");if(form.discount_type==="percent"&&value>100)throw new Error("Процент скидки не может превышать 100");
   const payload:PromoCodeAdminPayload={code:form.code.trim().toUpperCase(),discount_type:form.discount_type,discount_value:form.discount_value,starts_at:ekbToUtc(form.starts_at),ends_at:ekbToUtc(form.ends_at),is_active:form.is_active};
   if(new Date(payload.starts_at)>=new Date(payload.ends_at))throw new Error("Дата окончания должна быть позже даты начала");
   if(editing)await api.updatePromoCode(token,editing,payload);else await api.createPromoCode(token,payload);
   setNotice(editing?"Промокод обновлён":"Промокод создан");reset();await load();
 }catch(e){setError(e instanceof Error?e.message:"Не удалось сохранить промокод");}finally{setBusy(false);}}
 async function remove(p:PromoCodeAdmin){if(!window.confirm(`Удалить промокод ${p.code} без возможности восстановления?`))return;setBusy(true);setError("");try{await api.deletePromoCode(token,p.id);setNotice("Промокод удалён");await load();}catch(e){setError(e instanceof Error?e.message:"Не удалось удалить промокод");}finally{setBusy(false);}}
 async function removeExpired(){const expired=items.filter(p=>p.ends_at&&new Date(p.ends_at).getTime()<Date.now());if(expired.length===0){setNotice("Истёкших промокодов нет");return;}if(!window.confirm(`Удалить ${expired.length} истёкших промокодов? Использованные промокоды останутся в системе для сохранения истории заказов.`))return;setBusy(true);setError("");setNotice("");try{const result=await api.deleteExpiredPromoCodes(token);setNotice(`Удалено: ${result.deleted}. Сохранено использованных: ${result.skipped_used}.`);await load();}catch(e){setError(e instanceof Error?e.message:"Не удалось удалить истёкшие промокоды");}finally{setBusy(false);}}
 async function toggle(p:PromoCodeAdmin){setBusy(true);setError("");try{await api.updatePromoCode(token,p.id,{is_active:!p.is_active});await load();}catch(e){setError(e instanceof Error?e.message:"Не удалось изменить статус");}finally{setBusy(false);}}
 return <div className="catalog-stack">{error&&<div className="alert error">{error}</div>}{notice&&<div className="alert success">{notice}</div>}
  <section className="panel"><div className="panel-head"><div><h2>{editing?"Редактировать промокод":"Создать промокод"}</h2><p>Срок действия задаётся по Екатеринбургу (UTC+5). Промокод доступен всем покупателям и применяется при оформлении заказа.</p></div></div>
   <form className="admin-form" onSubmit={submit}>
    <label>Код промокода<input required minLength={3} maxLength={40} pattern="[A-Za-z0-9_-]{3,40}" value={form.code} onChange={e=>setForm({...form,code:e.target.value.toUpperCase()})} placeholder="SALE2026"/></label>
    <div className="form-row"><label>Тип скидки<select value={form.discount_type} onChange={e=>setForm({...form,discount_type:e.target.value as FormState["discount_type"]})}><option value="percent">Процент (%)</option><option value="amount">Фиксированная сумма (₽)</option></select></label><label>Размер скидки<input required type="number" min="0.01" max={form.discount_type==="percent"?100:1000000} step="0.01" value={form.discount_value} onChange={e=>setForm({...form,discount_value:e.target.value})}/></label></div>
    <div className="form-row"><label>Начало действия — Екатеринбург<input required type="datetime-local" value={form.starts_at} onChange={e=>setForm({...form,starts_at:e.target.value})}/></label><label>Окончание действия — Екатеринбург<input required type="datetime-local" value={form.ends_at} onChange={e=>setForm({...form,ends_at:e.target.value})}/></label></div>
    <label className="check-label"><input type="checkbox" checked={form.is_active} onChange={e=>setForm({...form,is_active:e.target.checked})}/> Промокод активен</label>
    <div className="form-actions"><button className="primary" disabled={busy}>{busy?"Сохраняем…":editing?"Сохранить промокод":"Создать промокод"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Отмена</button>}</div>
   </form><p className="helper-note">Процентная скидка рассчитывается от суммы товаров. Фиксированная скидка уменьшается до суммы заказа, если задана сумма больше стоимости товаров. Каждый покупатель может применить один промокод магазина один раз; код доступен нескольким покупателям.</p>
  </section>
  <section className="panel"><div className="panel-head"><div><h2>Промокоды магазина</h2><p>{items.length} промокодов</p></div><div className="form-actions"><button className="secondary" disabled={busy||!items.some(p=>p.ends_at&&new Date(p.ends_at).getTime()<Date.now())} onClick={()=>void removeExpired()}>Удалить истёкшие</button><button className="secondary" disabled={busy} onClick={()=>void load()}>↻ Обновить</button></div></div>
   {items.length===0?<div className="empty">Промокодов пока нет.</div>:<div className="table-wrap"><table><thead><tr><th>КОД</th><th>СКИДКА</th><th>ПЕРИОД (ЕКБ)</th><th>СТАТУС</th><th>ДЕЙСТВИЯ</th></tr></thead><tbody>{items.map(p=><tr key={p.id}><td><b>{p.code}</b></td><td>{p.discount_type==="percent"?`${p.discount_value}%`:`${p.discount_value} ₽`}</td><td><small>С {formatEkb(p.starts_at)}</small><br/><small>По {formatEkb(p.ends_at)}</small></td><td>{promoStatus(p)}</td><td><button className="table-action" disabled={busy||p.usage_count>0} onClick={()=>edit(p)}>Изменить</button><button className="table-action" disabled={busy} onClick={()=>void toggle(p)}>{p.is_active?"Отключить":"Включить"}</button><button className="table-action danger-action" disabled={busy||p.usage_count>0} onClick={()=>void remove(p)}>Удалить</button></td></tr>)}</tbody></table></div>}
  </section>
 </div>;
}
