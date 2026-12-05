"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError, StaffMember, StaffRole } from "@/lib/admin-api";

type Props = { token: string };
const roleNames: Record<string,string> = {
  owner:"Владелец", administrator:"Администратор", manager:"Менеджер",
  storekeeper:"Кладовщик", accountant:"Бухгалтер", marketer:"Маркетолог",
};

export default function StaffManager({ token }: Props) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [newRoles, setNewRoles] = useState<string[]>(["manager"]);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [showPermissions, setShowPermissions] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [s, r] = await Promise.all([api.staff(token), api.staffRoles(token)]);
      setStaff(s); setRoles(r);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 403
        ? "У вашей учётной записи нет права staff.read. Обратитесь к владельцу магазина."
        : e instanceof Error ? e.message : "Не удалось загрузить сотрудников");
    } finally { setLoading(false); }
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  const activeCount = useMemo(() => staff.filter(x => x.is_active).length, [staff]);
  function toggleRole(value: string, selected: string[], setter: (v:string[])=>void) {
    setter(selected.includes(value) ? selected.filter(x=>x!==value) : [...selected, value]);
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    if (!email.trim() && !phone.trim()) { setError("Укажите электронную почту или телефон."); return; }
    if (newRoles.length === 0) { setError("Назначьте сотруднику хотя бы одну роль."); return; }
    setBusy(true);
    try {
      await api.createStaff(token, { email: email.trim() || null, phone: phone.trim() || null, password, role_names: newRoles });
      setEmail(""); setPhone(""); setPassword(""); setNewRoles(["manager"]);
      setNotice("Сотрудник создан. Передайте ему логин и временный пароль безопасным способом.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось создать сотрудника"); }
    finally { setBusy(false); }
  }
  function beginEdit(member: StaffMember) { setEditing(member); setEditRoles([...member.roles]); setError(""); setNotice(""); }
  async function saveRoles() {
    if (!editing || editRoles.length === 0) { setError("У сотрудника должна остаться хотя бы одна роль."); return; }
    setBusy(true); setError(""); setNotice("");
    try { await api.updateStaffRoles(token, editing.staff_id, editRoles); setEditing(null); setNotice("Роли сотрудника обновлены."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Не удалось обновить роли"); }
    finally { setBusy(false); }
  }
  async function changeStatus(member: StaffMember) {
    const action = member.is_active ? "заблокировать" : "разблокировать";
    if (!window.confirm(`Вы действительно хотите ${action} сотрудника ${member.email || member.phone}?`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await api.updateStaffStatus(token, member.staff_id, !member.is_active); setNotice(member.is_active ? "Доступ сотрудника заблокирован, активные сессии отозваны." : "Доступ сотрудника восстановлен."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Не удалось изменить доступ"); }
    finally { setBusy(false); }
  }

  return <div className="staff-manager">
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert success">{notice}</div>}
    <div className="stats-grid staff-stats">
      <div className="stat-card"><div className="stat-top"><span>Всего сотрудников</span><i>♙</i></div><strong>{staff.length}</strong><small>Все учётные записи персонала</small></div>
      <div className="stat-card"><div className="stat-top"><span>Активные</span><i>●</i></div><strong>{activeCount}</strong><small>Имеют доступ к CRM</small></div>
      <div className="stat-card"><div className="stat-top"><span>Роли</span><i>▦</i></div><strong>{roles.length}</strong><small>Системные роли и права</small></div>
    </div>

    <div className="staff-grid">
      <section className="panel">
        <div className="panel-head"><div><h2>Добавить сотрудника</h2><p>Создание отдельной учётной записи для CRM</p></div></div>
        <form className="admin-form" onSubmit={create}>
          <label>Электронная почта<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="employee@example.ru" /></label>
          <label>Телефон<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Введите номер телефона" /></label>
          <label>Временный пароль<input type="password" minLength={12} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Не менее 12 символов" /></label>
          <div className="staff-role-picker"><b>Роли сотрудника</b>{roles.map(role=><label className="staff-role-option" key={role.name}><input type="checkbox" checked={newRoles.includes(role.name)} onChange={()=>toggleRole(role.name,newRoles,setNewRoles)} /><span><b>{roleNames[role.name] || role.name}</b><small>{role.description || "Без описания"}</small></span></label>)}</div>
          <p className="helper-note">Роль «Владелец» можно назначить только из учётной записи действующего владельца.</p>
          <div className="form-actions"><button className="primary" disabled={busy || roles.length===0}>{busy ? "Сохраняем…" : "Создать сотрудника"}</button></div>
        </form>
      </section>

      <section className="panel staff-directory">
        <div className="panel-head"><div><h2>Сотрудники</h2><p>Управление ролями и доступом</p></div><button className="table-action" onClick={()=>void load()} disabled={loading||busy}>Обновить</button></div>
        {loading ? <div className="empty">Загрузка сотрудников…</div> : staff.length===0 ? <div className="empty">Сотрудники не найдены</div> : <div className="table-wrap"><table><thead><tr><th>СОТРУДНИК</th><th>РОЛИ</th><th>СТАТУС</th><th>ДЕЙСТВИЯ</th></tr></thead><tbody>{staff.map(member=><tr key={member.staff_id}><td><b>{member.email || "Email не указан"}</b><span className="subline">{member.phone || "Телефон не указан"}</span><span className="subline">Создан: {member.created_at ? new Date(member.created_at).toLocaleDateString("ru-RU") : "—"}</span></td><td><div className="staff-role-tags">{member.roles.map(role=><span className="pill" key={role}>{roleNames[role] || role}</span>)}</div></td><td><span className={`pill ${member.is_active ? "pill-succeeded" : "pill-failed"}`}>{member.is_active ? "Активен" : "Заблокирован"}</span></td><td><button className="table-action" onClick={()=>beginEdit(member)} disabled={busy}>Роли</button><button className={`table-action ${member.is_active?"danger-action":""}`} onClick={()=>void changeStatus(member)} disabled={busy}>{member.is_active?"Заблокировать":"Разблокировать"}</button></td></tr>)}</tbody></table></div>}
      </section>
    </div>

    <section className="panel"><div className="panel-head"><div><h2>Матрица ролей и разрешений</h2><p>Права назначаются через роли; отдельные права сотруднику напрямую не выдаются</p></div></div>
      <div className="role-matrix">{roles.map(role=><article className="role-card" key={role.name}><button className="role-card-head" onClick={()=>setShowPermissions(showPermissions===role.name?null:role.name)}><span><b>{roleNames[role.name] || role.name}</b><small>{role.description || ""}</small></span><strong>{role.permissions.length} прав {showPermissions===role.name?"−":"+"}</strong></button>{showPermissions===role.name&&<ul>{role.permissions.map(p=><li key={p.code}><code>{p.code}</code><span>{p.description || ""}</span></li>)}</ul>}</article>)}</div>
    </section>

    {editing && <div className="staff-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setEditing(null);}}><section className="panel staff-modal" role="dialog" aria-modal="true" aria-labelledby="staff-edit-title"><div className="panel-head"><div><h2 id="staff-edit-title">Изменение ролей</h2><p>{editing.email || editing.phone}</p></div><button className="table-action" onClick={()=>setEditing(null)}>Закрыть</button></div><div className="staff-role-picker">{roles.map(role=><label className="staff-role-option" key={role.name}><input type="checkbox" checked={editRoles.includes(role.name)} onChange={()=>toggleRole(role.name,editRoles,setEditRoles)} /><span><b>{roleNames[role.name] || role.name}</b><small>{role.description || ""}</small></span></label>)}</div><p className="helper-note">Нельзя снять роль с последнего активного владельца. Назначение роли владельца доступно только владельцу.</p><div className="form-actions"><button className="primary" onClick={()=>void saveRoles()} disabled={busy||editRoles.length===0}>{busy?"Сохраняем…":"Сохранить роли"}</button><button className="table-action" onClick={()=>setEditing(null)}>Отмена</button></div></section></div>}
  </div>;
}
