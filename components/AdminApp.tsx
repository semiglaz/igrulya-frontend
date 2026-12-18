"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, ApiError, Dashboard, TokenResponse } from "@/lib/admin-api";
import CatalogManager from "@/components/CatalogManager";
import StockManager from "@/components/StockManager";
import OrderManager from "@/components/OrderManager";
import CustomersManager from "@/components/CustomersManager";
import StaffManager from "@/components/StaffManager";
import FinanceManager from "@/components/FinanceManager";
import RefundManager from "@/components/RefundManager";
import AuditManager from "@/components/AuditManager";
import LoyaltyManager from "@/components/LoyaltyManager";
import SupportTickets from "@/components/SupportTickets";
import ReviewsManager from "@/components/ReviewsManager";

type View = "overview" | "products" | "orders" | "categories" | "stock" | "customers" | "staff" | "finance" | "refunds" | "audit" | "loyalty" | "reviews" | "support";
const nav: { id: View; label: string; icon: string; note: string }[] = [
  { id: "overview", label: "Обзор", icon: "◫", note: "Показатели магазина" },
  { id: "orders", label: "Заказы", icon: "▤", note: "Покупки и статусы" },
  { id: "support", label: "Обращения", icon: "◉", note: "Журнал обращений из поддержки MAX" },
  { id: "reviews", label: "Отзывы", icon: "☆", note: "Модерация отзывов покупателей" },
  { id: "products", label: "Товары", icon: "◇", note: "Каталог и ассортимент" },
  { id: "categories", label: "Категории", icon: "▦", note: "Структура каталога" },
  { id: "stock", label: "Склад", icon: "▣", note: "Остатки и резервы" },
  { id: "customers", label: "Покупатели", icon: "♙", note: "Клиенты и история покупок" },
  { id: "loyalty", label: "Бонусы и рефералы", icon: "★", note: "Ставки, бонусы и приглашения" },
  { id: "staff", label: "Сотрудники", icon: "♟", note: "Персонал, роли и права доступа" },
  { id: "finance", label: "Финансы", icon: "₽", note: "Платежи и отчётность" },
  { id: "refunds", label: "Возвраты", icon: "↩", note: "Оформление и контроль возвратов" },
  { id: "audit", label: "Журнал аудита", icon: "◷", note: "История действий и безопасность" },
];

export default function AdminApp() {
  const [token, setToken] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [mfaPrompt, setMfaPrompt] = useState(false);
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [loginError, setLoginError] = useState("");
  const [view, setView] = useState<View>("overview");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const acceptToken = useCallback(async (data: TokenResponse) => {
    setToken(data.access_token);
    const stats = await api.dashboard(data.access_token); // also verifies active staff access + dashboard.read permission
    setDashboard(stats);
  }, []);

  const signOut = useCallback(async () => {
    try { await api.logout(); } catch { /* local session is still cleared */ }
    setToken(null); setDashboard(null); setView("overview");
  }, []);

  useEffect(() => {
    let active = true;
    api.refresh().then(async (data) => {
      if (!active) return;
      try { await acceptToken(data); } catch { if (active) { setToken(null); setDashboard(null); } }
    }).catch(() => { if (active) setToken(null); }).finally(() => { if (active) setBooting(false); });
    return () => { active = false; };
  }, [acceptToken]);


  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoginError(""); setLoading(true);
    try {
      const data = await api.login(login.trim(), password, totpCode.trim() || undefined);
      await acceptToken(data);
      setPassword("");
      setTotpCode("");
      setMfaPrompt(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 428) {
        setMfaPrompt(true);
        setLoginError(e.message);
      }
      else if (e instanceof ApiError && e.status === 403) setLoginError("Учётная запись не имеет доступа к CRM или отсутствует право dashboard.read.");
      else setLoginError(e instanceof Error ? e.message : "Не удалось выполнить вход");
      if (!(e instanceof ApiError && e.status === 428)) { setToken(null); setDashboard(null); }
    } finally { setLoading(false); }
  }

  async function beginMfaSetup() {
    setLoading(true); setLoginError("");
    try { setMfaSetup(await api.startMfaSetup(login.trim(), password)); }
    catch (e) { setLoginError(e instanceof Error ? e.message : "Не удалось начать настройку MFA"); }
    finally { setLoading(false); }
  }

  async function confirmMfaSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setLoginError("");
    try {
      const result = await api.confirmMfaSetup(login.trim(), password, setupCode.trim());
      setRecoveryCodes(result.recovery_codes);
      setMfaSetup(null);
      await acceptToken(result);
      setPassword(""); setSetupCode("");
    } catch (e) { setLoginError(e instanceof Error ? e.message : "Не удалось подтвердить MFA"); }
    finally { setLoading(false); }
  }

  if (booting) return <div className="boot"><div className="spinner"/><span>Проверяем сессию…</span></div>;
  if (!token) return <main className="login-screen"><div className="login-card"><div className="brand-mark">и</div><p className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</p><h1>ИГРУЛЯ <span>CRM</span></h1><p className="muted">Войдите под учётной записью сотрудника магазина.</p><form onSubmit={handleLogin} className="login-form"><label>Электронная почта или телефон<input autoComplete="username" value={login} onChange={e=>setLogin(e.target.value)} required placeholder="name@example.ru"/></label><label>Пароль<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Введите пароль"/></label>{mfaPrompt && !mfaSetup && <label>Код MFA или recovery-код<input autoComplete="one-time-code" inputMode="text" value={totpCode} onChange={e=>setTotpCode(e.target.value)} placeholder="Код из приложения"/></label>}{loginError && <div className="alert error">{loginError}</div>}<button className="primary full" disabled={loading}>{loading ? "Проверяем…" : "Войти в CRM"}</button></form>{mfaPrompt && !mfaSetup && <button className="secondary full" onClick={()=>void beginMfaSetup()} disabled={loading}>Настроить MFA на этом аккаунте</button>}{mfaSetup && <form className="login-form" onSubmit={confirmMfaSetup}><p>Добавьте этот ключ в приложение-аутентификатор, затем введите код из приложения.</p><code>{mfaSetup.secret}</code><label>Код подтверждения<input autoComplete="one-time-code" inputMode="numeric" value={setupCode} onChange={e=>setSetupCode(e.target.value)} required minLength={6} maxLength={6} pattern="[0-9]{6}"/></label>{loginError && <div className="alert error">{loginError}</div>}<button className="primary full" disabled={loading}>{loading ? "Подтверждаем…" : "Включить MFA"}</button></form>}<p className="login-foot">Доступ предоставляется администратором магазина.</p></div></main>;

  if (recoveryCodes.length > 0) return <main className="login-screen"><div className="login-card"><p className="eyebrow">ЗАЩИТА УЧЁТНОЙ ЗАПИСИ</p><h1>Сохраните recovery-коды</h1><p className="muted">Каждый код действует один раз. После закрытия повторно посмотреть коды нельзя.</p><pre>{recoveryCodes.join("\n")}</pre><button className="secondary full" onClick={()=>void navigator.clipboard?.writeText(recoveryCodes.join("\n"))}>Скопировать коды</button><button className="primary full" onClick={()=>setRecoveryCodes([])}>Я сохранил коды</button></div></main>;

  const current = nav.find(x => x.id === view)!;
  return <div className="shell"><aside className="sidebar"><div className="side-brand"><div className="brand-mark small">и</div><div><b>ИГРУЛЯ</b><small>УПРАВЛЕНИЕ МАГАЗИНОМ</small></div></div><div className="side-label">РАБОЧЕЕ ПРОСТРАНСТВО</div><nav>{nav.map(item=><button key={item.id} className={`nav-item ${view===item.id?"active":""}`} onClick={()=>{setView(item.id);setError("");}}><span className="nav-icon">{item.icon}</span><span>{item.label}</span>{item.id==="overview"&&<i/>}</button>)}</nav><div className="sidebar-bottom"><div className="secure"><span>●</span><div><b>Защищённая сессия</b><small>Доступ сотрудника</small></div></div><button className="logout" onClick={signOut}>↪ Выйти из системы</button></div></aside><main className="main"><header className="topbar"><div className="crumb">ИГРУЛЯ <span>/</span> {current.label}</div><div className="top-right"><span className="live-dot"/>Подключено к API<div className="avatar">CRM</div></div></header><section className="content"><div className="page-heading"><div><p className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ / {current.label.toUpperCase()}</p><h1>{view === "overview" ? "Добро пожаловать" : current.label}</h1><p className="muted">{view === "overview" ? "Сводная информация о состоянии магазина ИГРУЛЯ." : current.note}</p></div><div className="date-chip">● Рабочая область</div></div>{error&&<div className="alert error">{error}</div>}
{view === "overview" && <Overview dashboard={dashboard} onNavigate={setView}/>}
{view === "support" && <SupportTickets token={token}/> }
{view === "orders" && <OrderManager token={token}/> }
{view === "reviews" && <ReviewsManager token={token}/> }
{view === "products" && <CatalogManager token={token} section="products"/>}
{view === "categories" && <CatalogManager token={token} section="categories"/>}
{view === "stock" && <StockManager token={token}/>}
{view === "customers" && <CustomersManager token={token}/> }
{view === "loyalty" && <LoyaltyManager token={token}/> }
{view === "staff" && <StaffManager token={token}/>}
{view === "finance" && <FinanceManager token={token}/>}
{view === "refunds" && <RefundManager token={token}/> }
{view === "audit" && <AuditManager token={token}/> }
<div className="footer-note">ИГРУЛЯ CRM <span>•</span> Данные загружаются из Backend API. Доступные действия ограничены правами сотрудника.</div></section></main></div>;
}

function Overview({dashboard,onNavigate}:{dashboard:Dashboard|null;onNavigate:(v:View)=>void}){return <><div className="stats-grid"><Stat label="Активные товары" value={dashboard?.products_total??"—"} hint="Неархивные позиции" icon="◇"/><Stat label="Категории" value={dashboard?.active_categories??"—"} hint="Активные категории" icon="▦"/><Stat label="Склады" value={dashboard?.active_warehouses??"—"} hint="Активные склады" icon="▣"/></div><div className="overview-grid"><div className="panel welcome-panel"><div className="welcome-art">и</div><p className="eyebrow">РАБОЧЕЕ МЕСТО</p><h2>Всё под контролем</h2><p>Управляйте заказами, ассортиментом, складскими остатками и покупателями из единой панели.</p><button className="primary" onClick={()=>onNavigate("orders")}>Перейти к заказам <span>→</span></button></div><div className="panel quick-panel"><div className="panel-head"><div><h2>Быстрый доступ</h2><p>Основные разделы управления</p></div></div>{nav.filter(x=>x.id!=="overview").map(x=><button className="quick-link" key={x.id} onClick={()=>onNavigate(x.id)}><span className="quick-icon">{x.icon}</span><span><b>{x.label}</b><small>{x.note}</small></span><strong>→</strong></button>)}</div></div></>;}
function Stat({label,value,hint,icon}:{label:string;value:number|string;hint:string;icon:string}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{hint}</small></div>;}
function Placeholder({title,description}:{title:string;description:string}){return <div className="panel placeholder"><div className="placeholder-icon">✧</div><h2>{title}</h2><p>{description}</p><span className="soon">СЛЕДУЮЩИЙ ЭТАП РАЗРАБОТКИ</span></div>;}
