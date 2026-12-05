"use client";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { getOrderReviewedProducts, submitOrderReview, uploadReviewMedia, withdrawReviewPublication } from "@/lib/api";

type Item = { product_id: string | null; name: string; article: string | null; unit_price: string; quantity: number; line_total: string };
type ReviewMedia = { url: string; type: "image" | "video" };
type PublicationPermissions = { display_name: boolean; review_text: boolean; photos: boolean; videos: boolean };
const emptyPermissions: PublicationPermissions = { display_name: false, review_text: false, photos: false, videos: false };

export default function OrderReviewSection({ orderId, token, items }: { orderId: string; token: string; items: Item[] }) {
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [media, setMedia] = useState<Record<string, ReviewMedia[]>>({});
  const [rating, setRating] = useState<Record<string, number>>({});
  const [text, setText] = useState<Record<string, string>>({});
  const [displayName, setDisplayName] = useState<Record<string, string>>({});
  const [permissions, setPermissions] = useState<Record<string, PublicationPermissions>>({});
  const [disseminationAccepted, setDisseminationAccepted] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    let active = true;
    getOrderReviewedProducts(token, orderId)
      .then(result => { if (active) setReviewed(result.reviewed_product_ids); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Не удалось загрузить отзывы"); });
    return () => { active = false; };
  }, [token, orderId]);

  async function handleUpload(productId: string, event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []) as File[];
    input.value = "";
    if (files.length + (media[productId] || []).length > 5) { setError("Можно прикрепить не более 5 файлов"); return; }
    setBusy(productId); setError("");
    try {
      const uploaded: ReviewMedia[] = [];
      for (const file of files) {
        const result = await uploadReviewMedia(token, orderId, productId, file);
        uploaded.push({ url: result.url, type: file.type.startsWith("video/") ? "video" : "image" });
      }
      setMedia(v => ({ ...v, [productId]: [...(v[productId] || []), ...uploaded] }));
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось загрузить медиа"); }
    finally { setBusy(null); }
  }

  async function submit(event: FormEvent, productId: string) {
    event.preventDefault(); setBusy(productId); setError(""); setDone("");
    try {
      await submitOrderReview(token, orderId, {
        product_id: productId, rating: rating[productId] || 5, text: (text[productId] || "").trim(),
        media_urls: (media[productId] || []).map(x => x.url),
        publication_consent: permissions[productId] || emptyPermissions,
        dissemination_consent_accepted: !!disseminationAccepted[productId],
        public_display_name: (displayName[productId] || "").trim() || null,
      });
      setReviewed(v => [...v, productId]); setDone("Отзыв отправлен на модерацию");
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось отправить отзыв"); }
    finally { setBusy(null); }
  }

  async function withdraw(productId: string) {
    setBusy(productId); setError(""); setDone("");
    try { await withdrawReviewPublication(token, orderId, productId); setDone("Разрешение на распространение данных отозвано"); }
    catch (e) { setError(e instanceof Error ? e.message : "Не удалось отозвать разрешение"); }
    finally { setBusy(null); }
  }

  const products = items.filter(item => item.product_id);
  return <section className="account-panel order-review-section">
    <h2>Отзывы о товарах</h2>
    <p className="account-sub">После завершения заказа можно оставить отзыв на каждый приобретённый товар. Отзыв появится после проверки.</p>
    {products.map(item => {
      const id = item.product_id!;
      const currentPermissions = permissions[id] || emptyPermissions;
      return <article className="order-review-item" key={id}>
        <strong>{item.name}</strong>
        {reviewed.includes(id) ? <div><span className="review-done">Отзыв уже отправлен</span><button type="button" className="secondary-button" disabled={busy === id} onClick={() => void withdraw(id)}>Отозвать разрешение на публикацию</button></div> :
          <form onSubmit={event => void submit(event, id)}>
            <label>Оценка<select value={rating[id] || 5} onChange={e => setRating(v => ({ ...v, [id]: Number(e.target.value) }))}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} — {n === 5 ? "Отлично" : n === 4 ? "Хорошо" : n === 3 ? "Нормально" : n === 2 ? "Плохо" : "Очень плохо"}</option>)}</select></label>
            <label>Отображаемое имя или псевдоним (необязательно)<input maxLength={80} value={displayName[id] || ""} onChange={e => setDisplayName(v => ({ ...v, [id]: e.target.value }))} placeholder="Например, Гость" /></label>
            <label>Ваш отзыв<textarea required minLength={3} maxLength={2000} value={text[id] || ""} onChange={e => setText(v => ({ ...v, [id]: e.target.value }))} placeholder="Расскажите о товаре" /></label>
            <label className="legal-consent"><input type="checkbox" required checked={!!disseminationAccepted[id]} onChange={e => setDisseminationAccepted(v => ({ ...v, [id]: e.target.checked }))} /><span>Предоставляю отдельное согласие на распространение выбранных персональных данных. <a href="/legal/dissemination" target="_blank" rel="noreferrer">Прочитать согласие</a>.</span></label>
            <fieldset className="review-publication-consent"><legend>Что разрешаете опубликовать?</legend>
              {([ ["display_name", "Отображаемое имя"], ["review_text", "Текст отзыва"], ["photos", "Фотографии"], ["videos", "Видеозаписи"] ] as const).map(([key, label]) => <label key={key}><input type="checkbox" checked={currentPermissions[key]} onChange={e => setPermissions(v => ({ ...v, [id]: { ...(v[id] || emptyPermissions), [key]: e.target.checked } }))} />{label}</label>)}
            </fieldset>
            <label>Фото или видео (до 5 файлов)<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple disabled={busy === id} onChange={e => void handleUpload(id, e)} /></label>
            {(media[id] || []).length > 0 && <div className="review-media-preview">{media[id].map((m, index) => <div key={m.url}><span>{m.type === "video" ? "Видео" : "Фото"} {index + 1}</span><button type="button" onClick={() => setMedia(v => ({ ...v, [id]: (v[id] || []).filter(x => x.url !== m.url) }))}>Убрать</button></div>)}</div>}
            <button className="primary-button" disabled={busy === id}>{busy === id ? "Загружаем…" : "Отправить отзыв"}</button>
          </form>}
      </article>;
    })}
    {error && <p className="form-error">{error}</p>}{done && <p className="notice-line">{done}</p>}
  </section>;
}
