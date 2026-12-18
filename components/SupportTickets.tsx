"use client";

import { useEffect, useState } from "react";
import { api, type SupportTicketPage } from "@/lib/admin-api";

export default function SupportTickets({ token }: { token: string }) {
  const [before, setBefore] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState<SupportTicketPage | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.supportTickets(token, before, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Не удалось загрузить обращения.");
      });
    return () => controller.abort();
  }, [before, token, version]);

  function load(cursor: number | null) {
    setData(null);
    setError("");
    setBefore(cursor);
    setVersion(value => value + 1);
  }

  return <section className="panel" aria-label="Обращения MAX">
    <div className="panel-head">
      <div><h2>Обращения из MAX</h2><p>Здесь только регистрация. Операторы отвечают в боте MAX.</p></div>
      <button className="secondary" onClick={() => load(null)}>Обновить</button>
    </div>
    {error ? <div className="alert error" role="alert">{error}</div> :
      !data ? <div className="empty" role="status">Загружаем обращения…</div> :
      data.items.length === 0 ? <div className="empty">Обращений пока нет.</div> :
      <div className="table-wrap">
        <table>
          <thead><tr><th>Номер</th><th>Дата</th><th>Первое сообщение</th><th>Статус</th></tr></thead>
          <tbody>{data.items.map(ticket => <tr key={ticket.id}>
            <td>{ticket.number}</td>
            <td>{new Date(ticket.created_at).toLocaleString("ru-RU")}</td>
            <td style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap", minWidth: "15rem" }}>{ticket.first_message}</td>
            <td>{ticket.status === "closed" ? "Закрыто" : "Открыто"}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    {data?.next_before_id != null && <button className="secondary" onClick={() => load(data.next_before_id)}>Более ранние</button>}
  </section>;
}
