"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPickupPoints } from "@/lib/api";

import { getRuntimeConfig } from "@/lib/runtime-config";
type Provider = "cdek" | "ozon" | "fivepost";
type Point = {
  code: string; service_code: Provider; service_name: string; name: string;
  address: string; city?: string; latitude: number | string; longitude: number | string;
  work_time?: string; phone?: string; description?: string; is_cluster?: boolean;
  points_count?: number; stale?: boolean;
};
type ProviderStatus = { code: Provider; name: string; available: boolean; ready?: boolean; count?: number; reason?: string; checkout_enabled?: boolean; checkout_reason?: string; stale?: boolean };
type ResponseData = { points: Point[]; services: ProviderStatus[] };
type Bounds = { north: number; east: number; south: number; west: number };
type YMap = {
  getBounds: () => number[][] | null; getZoom: () => number;
  setCenter: (coords: number[], zoom?: number, options?: Record<string, unknown>) => void;
  geoObjects: { add: (obj: unknown) => void };
  events: { add: (name: string, callback: () => void) => void; remove?: (name: string, callback: () => void) => void };
  destroy: () => void;
};
type YPlacemark = { events: { add: (name: string, callback: () => void) => void } };
type YMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => YMap;
  Clusterer: new (options: Record<string, unknown>) => { removeAll: () => void; add: (objects: unknown[]) => void };
  Placemark: new (coords: number[], properties?: Record<string, unknown>, options?: Record<string, unknown>) => YPlacemark;
  ready: (callback: () => void) => void;
};

const SERVICES: { code: Provider | "all"; title: string; logo: string }[] = [
  { code: "all", title: "Все ПВЗ", logo: "" },
  { code: "cdek", title: "СДЭК", logo: "/delivery-logos/cdek.svg" },
  { code: "ozon", title: "Ozon", logo: "/delivery-logos/ozon.svg" },
  { code: "fivepost", title: "Пятёрочка Пост", logo: "/delivery-logos/fivepost.svg" },
];
const CENTER = [56.8389, 60.6057];
let mapsPromise: Promise<YMaps> | null = null;

function loadMaps(key: string): Promise<YMaps> {
  if (window.ymaps) return Promise.resolve(window.ymaps as YMaps);
  if (mapsPromise) return mapsPromise;
  if (!key.trim()) return Promise.reject(new Error("Не задана переменная YANDEX_MAPS_API_KEY в Amvera."));
  mapsPromise = new Promise<YMaps>((resolve, reject) => {
    const script = document.createElement("script");
    const url = new URL("https://api-maps.yandex.ru/2.1/");
    url.searchParams.set("apikey", key); url.searchParams.set("lang", "ru_RU");
    script.src = url.toString(); script.async = true;
    script.onload = () => {
      if (!window.ymaps) { reject(new Error("API Яндекс Карт не загрузилось.")); return; }
      window.ymaps.ready(() => resolve(window.ymaps as YMaps));
    };
    script.onerror = () => reject(new Error("Не удалось загрузить Яндекс Карты."));
    document.head.appendChild(script);
  });
  return mapsPromise;
}
export default function PickupMapModal({ onSelect, onClose }: { onSelect: (point: Point) => void; onClose: () => void }) {
  const mapDiv = useRef<HTMLDivElement>(null);
  const mapRef = useRef<YMap | null>(null);
  const clusterRef = useRef<{ removeAll: () => void; add: (objects: unknown[]) => void } | null>(null);
  const serial = useRef(0);
  const loadRef = useRef<(force?: boolean) => Promise<void>>(async () => {});
  const timer = useRef<number | null>(null);
  const boundsKey = useRef("");
  const [service, setService] = useState<Provider | "all">("all");
  const [points, setPoints] = useState<Point[]>([]);
  const [statuses, setStatuses] = useState<ProviderStatus[]>([]);
  const [selected, setSelected] = useState<Point | null>(null);
  const [message, setMessage] = useState("Загружаем карту Екатеринбурга…");
  const [error, setError] = useState("");
  const [mapReady, setMapReady] = useState(false);

  const load = useCallback(async (force = false) => {
    const map = mapRef.current; if (!map) return;
    const b = map.getBounds(); if (!b?.[0] || !b?.[1]) return;
    const bounds: Bounds = { south: +b[0][0], west: +b[0][1], north: +b[1][0], east: +b[1][1] };
    if (!Object.values(bounds).every(Number.isFinite)) return;
    const key = Object.values(bounds).map(v => v.toFixed(4)).join(":") + ":" + service;
    if (!force && key === boundsKey.current) return;
    boundsKey.current = key;
    const requestId = ++serial.current;
    setError(""); setMessage("Загружаем пункты выдачи…");
    try {
      const data = (await getPickupPoints({ ...bounds, zoom: Math.round(map.getZoom()), services: service })) as ResponseData;
      if (requestId !== serial.current) return;
      setPoints(data.points || []); setStatuses(data.services || []);
      const count = (data.services || []).filter(s => s.available).reduce((sum, s) => sum + Number(s.count || 0), 0);
      setMessage(count ? `Пункты выдачи в области карты: ${count}` : "В этой области ПВЗ не найдены. Передвиньте карту или измените масштаб.");
    } catch (e) {
      if (requestId !== serial.current) return;
      setError(e instanceof Error ? e.message : "Не удалось загрузить ПВЗ");
      setMessage("Ошибка загрузки пунктов выдачи");
    }
  }, [service]);

  useEffect(() => {
    let disposed = false; let instance: YMap | null = null; let handler: (() => void) | null = null;
    getRuntimeConfig().then(config => {
      if (!config.yandexMapsApiKey) throw new Error("Не задана переменная YANDEX_MAPS_API_KEY в Amvera.");
      return loadMaps(config.yandexMapsApiKey);
    }).then(ymaps => {
      if (disposed || !mapDiv.current) return;
      instance = new ymaps.Map(mapDiv.current, { center: CENTER, zoom: 11, controls: ["zoomControl"] });
      const cluster = new ymaps.Clusterer({ preset: "islands#invertedBlueClusterIcons", groupByCoordinates: false });
      instance.geoObjects.add(cluster); mapRef.current = instance; clusterRef.current = cluster;
      handler = () => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = window.setTimeout(() => void loadRef.current(true), 350); };
      instance.events.add("boundschange", handler); setMapReady(true); setMessage("Карта готова. Загружаем ПВЗ…");
      window.setTimeout(() => void loadRef.current(true), 150);
    }).catch(e => { if (!disposed) { setError(e instanceof Error ? e.message : "Карта недоступна"); setMessage("Не удалось открыть карту"); } });
    return () => { disposed = true; serial.current++; if (timer.current !== null) window.clearTimeout(timer.current); if (instance && handler) instance.events.remove?.("boundschange", handler); instance?.destroy(); mapRef.current = null; clusterRef.current = null; };
  }, [load]);

  useEffect(() => { boundsKey.current = ""; if (mapReady) void load(true); }, [service, mapReady, load]);

  useEffect(() => {
    const ymaps = window.ymaps; const cluster = clusterRef.current;
    if (!ymaps || !cluster || !mapReady) return;
    cluster.removeAll(); setSelected(null);
    const visible = service === "all" ? points : points.filter(p => p.service_code === service);
    const marks = visible.map(point => {
      const lat = Number(point.latitude), lon = Number(point.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      const code = point.service_code;
      const marker = new ymaps.Placemark([lat, lon], {
        iconCaption: point.is_cluster ? String(point.points_count || "") : "",
        balloonContent: point.is_cluster ? `${point.service_name}: ${point.points_count || 0} ПВЗ` : `${point.service_name}<br>${point.name}<br>${point.address}`,
      }, point.is_cluster ? { preset: "islands#invertedBlueClusterIcons" } : {
        iconLayout: "default#image", iconImageHref: `/delivery-logos/${code}-marker.svg`,
        iconImageSize: [34, 34], iconImageOffset: [-17, -17],
      });
      marker.events.add("click", () => {
        if (point.is_cluster) {
          const map = mapRef.current; map?.setCenter([lat, lon], Math.min(19, (map?.getZoom() || 10) + 2), { duration: 250 });
        } else setSelected(point);
      });
      return marker;
    }).filter((m): m is YPlacemark => m !== null);
    if (marks.length) cluster.add(marks);
  }, [points, service, mapReady]);

  const status = statuses.find(s => s.code === service);
  const activeService = selected ? statuses.find(s => s.code === selected.service_code) : undefined;

  return <div className="pickup-modal-backdrop" role="dialog" aria-modal="true" aria-label="Выбор пункта выдачи" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="pickup-modal">
      <header className="pickup-modal-head"><div><span className="eyebrow">ДОСТАВКА</span><h2>Выберите пункт выдачи</h2><p>Екатеринбург · ПВЗ на карте</p></div><button type="button" className="pickup-modal-close" aria-label="Закрыть карту" onClick={onClose}>×</button></header>
      <div className="pickup-service-tabs" role="group" aria-label="Фильтр службы доставки">
        {SERVICES.map(item => <button type="button" key={item.code} className={service === item.code ? "active" : ""} onClick={() => setService(item.code)}>{item.logo && <img src={item.logo} alt="" />}{item.title}</button>)}
      </div>
      <div className="pickup-map-wrap"><div ref={mapDiv} className="pickup-map-canvas" />{!mapReady && !error && <div className="pickup-map-loading">Загружаем карту…</div>}</div>
      <div className="pickup-map-message" aria-live="polite">{message}</div>
      {status && !status.available && <p className="pickup-map-warning">{status.name}: {status.reason || "Служба временно недоступна"}</p>}
      {error && <p className="form-error">{error}</p>}
      {selected && <article className="pickup-point-card">
        <div className="pickup-point-card-top"><img src={`/delivery-logos/${selected.service_code}.svg`} alt={selected.service_name} /><div><strong>{selected.name || "Пункт выдачи"}</strong><span>{selected.service_name}</span></div></div>
        <p className="pickup-point-address">{selected.address}</p>
        {selected.work_time && <p className="pickup-point-hours"><b>Режим работы:</b> {selected.work_time}</p>}
        {selected.phone && <p className="pickup-point-extra"><b>Телефон:</b> {selected.phone}</p>}
        {selected.description && <p className="pickup-point-extra">{selected.description}</p>}
        {selected.stale && <p className="pickup-map-warning">Каталог устарел. Выбор временно недоступен.</p>}
        {activeService?.checkout_enabled === false && <p className="pickup-map-warning">{activeService.checkout_reason || "Оформление этой службы пока недоступно."}</p>}
        <button type="button" className="primary-button pickup-select-btn" disabled={selected.stale || activeService?.checkout_enabled === false} onClick={() => onSelect(selected)}>Выбрать этот пункт</button>
      </article>}
      <footer className="pickup-modal-footer"><button type="button" className="secondary-btn full" onClick={onClose}>Вернуться к оформлению</button></footer>
    </section>
  </div>;
}
