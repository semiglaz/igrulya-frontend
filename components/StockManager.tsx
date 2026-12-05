"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError, Product, StockBalance, StockMovement, Warehouse } from "@/lib/admin-api";

type Props = { token: string };

export default function StockManager({ token }: Props) {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [rows, setRows] = useState<StockBalance[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [productId, setProductId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [delta, setDelta] = useState("1");
  const [direction, setDirection] = useState<"increase"|"decrease">("increase");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [warehouseRows, productPage, stockRows, movementRows] = await Promise.all([
        api.warehouses(token), api.products(token), api.stock(token, warehouseFilter || undefined),
        api.stockMovements(token, warehouseFilter || undefined),
      ]);
      setWarehouses(warehouseRows);
      setProducts(productPage.items);
      setRows(stockRows);
      setMovements(movementRows);
      setWarehouseId(current => current || warehouseRows.find(w => w.is_active)?.id || "");
      setProductId(current => current || productPage.items[0]?.id || "");
    } catch (e) {
      setError(e instanceof ApiError && e.status === 403
        ? "Недостаточно прав для просмотра складских остатков (warehouse.read / products.read)."
        : e instanceof Error ? e.message : "Не удалось загрузить складские данные.");
    } finally { setLoading(false); }
  }, [token, warehouseFilter]);

  useEffect(() => { void load(); }, [load]);

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ru-RU");
    if (!needle) return rows;
    return rows.filter(row => row.product.toLocaleLowerCase("ru-RU").includes(needle)
      || row.warehouse.toLocaleLowerCase("ru-RU").includes(needle));
  }, [rows, query]);

  async function submitAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    const entered = Number(delta);
    if (!Number.isSafeInteger(entered) || entered <= 0) { setError("Укажите положительное целое количество."); return; }
    const amount = direction === "decrease" ? -entered : entered;
    if (!warehouseId || !productId) { setError("Выберите склад и товар."); return; }
    if (comment.trim().length < 3) { setError("Комментарий должен содержать не менее 3 символов."); return; }
    setSaving(true);
    try {
      const result = await api.adjustStock(token, { warehouse_id: warehouseId, product_id: productId, quantity_delta: amount, comment: comment.trim() });
      setSuccess(`Остаток обновлён. Всего: ${result.quantity}, резерв: ${result.reserved_quantity}, доступно: ${result.available_quantity}.`);
      setDelta("1"); setDirection("increase"); setComment("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось изменить остаток.");
    } finally { setSaving(false); }
  }

  return <div className="stock-stack">
    <section className="panel">
      <div className="panel-head"><div><h2>Остатки на складах</h2><p>Доступный остаток рассчитывается как количество минус резерв.</p></div><button className="secondary" onClick={() => void load()} disabled={loading}>↻ Обновить</button></div>
      <div className="filters stock-filters">
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Поиск по товару или складу" />
        <select value={warehouseFilter} onChange={e => setWarehouseFilter(e.target.value)}><option value="">Все склады</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}{w.is_active ? "" : " (неактивен)"}</option>)}</select>
      </div>
      {error && <div className="alert error stock-message">{error}</div>}
      {success && <div className="alert success stock-message">{success}</div>}
      {loading ? <div className="empty">Загружаем складские остатки…</div> : filteredRows.length === 0 ? <div className="empty">Остатков по выбранным условиям нет. Можно создать запись через корректировку ниже.</div> :
        <div className="table-wrap"><table><thead><tr><th>ТОВАР</th><th>СКЛАД</th><th>ФИЗИЧЕСКИЙ ОСТАТОК</th><th>В РЕЗЕРВЕ</th><th>ДОСТУПНО</th></tr></thead><tbody>{filteredRows.map((row, index) => <tr key={`${row.warehouse_id}:${row.product_id}:${index}`}><td><b>{row.product}</b></td><td>{row.warehouse}</td><td>{row.quantity}</td><td>{row.reserved_quantity}</td><td><b className="stock-available">{row.available_quantity}</b></td></tr>)}</tbody></table></div>}
    </section>

    <section className="panel stock-adjust-panel">
      <div className="panel-head"><div><h2>Корректировка остатка</h2><p>Выберите увеличение или уменьшение и укажите количество.</p></div></div>
      <form className="admin-form stock-form" onSubmit={submitAdjustment}>
        <label>Склад<select value={warehouseId} onChange={e => setWarehouseId(e.target.value)} required><option value="">Выберите склад</option>{warehouses.filter(w => w.is_active).map(w => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}</select></label>
        <label>Товар<select value={productId} onChange={e => setProductId(e.target.value)} required><option value="">Выберите товар</option>{products.filter(p => !p.is_archived).map(p => <option key={p.id} value={p.id}>{p.name}{p.article ? ` · ${p.article}` : ""}</option>)}</select></label>
        <label>Операция<select value={direction} onChange={e=>setDirection(e.target.value as "increase"|"decrease")}><option value="increase">Увеличить остаток</option><option value="decrease">Уменьшить остаток</option></select></label><label>Количество<input type="number" min="1" step="1" value={delta} onChange={e => setDelta(e.target.value)} required /></label>
        <label>Комментарий к операции<textarea value={comment} onChange={e => setComment(e.target.value)} minLength={3} maxLength={500} required placeholder="Например: приёмка товара по накладной №…" /></label>
        <p className="helper-note stock-note">Система не позволит уменьшить физический остаток ниже уже зарезервированного количества. Каждая корректировка сохраняется в журнале складских движений Backend.</p>
        <div className="form-actions"><button className="primary" disabled={saving || loading || !warehouses.some(w => w.is_active) || products.length === 0}>{saving ? "Сохраняем…" : "Сохранить корректировку"}</button></div>
      </form>
    </section>

    <section className="panel">
      <div className="panel-head"><div><h2>История складских операций</h2><p>Последние 100 движений остатков, зарегистрированных Backend.</p></div></div>
      {loading ? <div className="empty">Загружаем историю…</div> : movements.length === 0 ? <div className="empty">Складских операций пока нет.</div> :
        <div className="table-wrap"><table><thead><tr><th>ДАТА</th><th>ТОВАР</th><th>СКЛАД</th><th>ОПЕРАЦИЯ</th><th>ИЗМЕНЕНИЕ</th><th>КОММЕНТАРИЙ</th></tr></thead><tbody>{movements.map(m => <tr key={m.id}><td>{m.created_at ? formatDate(m.created_at) : "—"}</td><td>{m.product}</td><td>{m.warehouse}</td><td>{movementLabel(m.movement_type)}</td><td><b className={m.quantity_delta > 0 ? "stock-positive" : "stock-negative"}>{m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}</b></td><td className="stock-comment">{m.comment || "—"}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}

function formatDate(value: string) { return new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function movementLabel(value: string) { return value === "manual_adjustment" ? "Ручная корректировка" : value; }
