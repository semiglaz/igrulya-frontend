"use client";

import { useEffect, useRef, useState } from "react";
import { API_BASE } from "@/lib/api";
import { getRuntimeConfig } from "@/lib/runtime-config";

export type PickupPoint = {
  provider: "ozon" | "fivepost" | "cdek";
  code: string;
  id: string;
  mdm_code?: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  type?: string;
  hours?: unknown[];
  additional?: string;
  is_cluster?: boolean;
  points_count?: number;
  viewport?: { south?: number; west?: number; north?: number; east?: number };
};

type Props = {
  provider: "ozon" | "fivepost" | "cdek";
  selected: PickupPoint | null;
  onSelect: (point: PickupPoint) => void;
};

type YMaps = {
  Map: new (element: HTMLElement, options: any) => any;
  Placemark: new (coords: number[], properties?: any, options?: any) => any;
  Clusterer: new (options?: any) => any;
};

declare global {
  interface Window {
    ymaps?: any;
    __igrulyaYmapsPromise?: Promise<YMaps>;
  }
}

const DEFAULT_CENTER: [number, number] = [56.8389, 60.6057]; // Екатеринбург

function loadYandexMaps(apiKey: string): Promise<YMaps> {
  if (window.ymaps) return new Promise(resolve => window.ymaps.ready(() => resolve(window.ymaps)));
  if (window.__igrulyaYmapsPromise) return window.__igrulyaYmapsPromise;
  window.__igrulyaYmapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.async = true;
    script.onload = () => window.ymaps.ready(() => resolve(window.ymaps));
    script.onerror = () => reject(new Error("Не удалось загрузить Яндекс Карты"));
    document.head.appendChild(script);
  });
  return window.__igrulyaYmapsPromise;
}

export default function PickupPointMap({ provider, selected, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const placemarksRef = useRef<any[]>([]);
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selected);
  const providerRef = useRef(provider);
  const [points, setPoints] = useState<PickupPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapError, setMapError] = useState("");
  const requestSeqRef = useRef(0);


  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  useEffect(() => { providerRef.current = provider; mapRef.current?.__igrulyaReload?.(); }, [provider]);

  useEffect(() => {
    let disposed = false;
    getRuntimeConfig().then(config => {
      if (!config.yandexMapsApiKey) throw new Error("Не задана переменная YANDEX_MAPS_API_KEY в Amvera.");
      return loadYandexMaps(config.yandexMapsApiKey);
    }).then(ymaps => {
      if (disposed || !containerRef.current || mapRef.current) return;
      const map = new ymaps.Map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: 11,
        controls: ["zoomControl", "searchControl", "typeSelector"],
      });
      mapRef.current = map;
      const loadVisiblePoints = async () => {
        const bounds = map.getBounds();
        if (!bounds) return;
        const [[south, west], [north, east]] = bounds;
        const requestId = ++requestSeqRef.current;
        const center = map.getCenter();
        setLoading(true);
        setError("");
        let keepLoading = false;
        try {
          const activeProvider = providerRef.current;
          const params = new URLSearchParams({
            north: String(north), east: String(east), south: String(south), west: String(west),
            center_lat: String(center[0]), center_lng: String(center[1]),
            zoom: String(map.getZoom()), services: activeProvider,
          });
          const response = await fetch(`${API_BASE}/shipping/pickup-points?${params.toString()}`, { cache: "no-store" });
          const data = await response.json();
          if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Не удалось загрузить ПВЗ");
          if (requestId !== requestSeqRef.current || activeProvider !== providerRef.current) return;
          keepLoading = data.loading === true;
          const nextPoints = Array.isArray(data.items) ? data.items as PickupPoint[] : [];
          // A loading response may contain progressively cached points. Do not
          // clear current markers when the background catalog has no new points yet.
          if (nextPoints.length > 0 || !keepLoading) {
            setPoints(nextPoints);
            map.geoObjects.removeAll();
            placemarksRef.current = [];
            const clusterer = new ymaps.Clusterer({
              preset: "islands#invertedBlueClusterIcons",
              groupByCoordinates: false,
              clusterDisableClickZoom: false,
            });
            for (const point of nextPoints) {
              const isSelected = selectedRef.current?.provider === point.provider && selectedRef.current?.code === point.code;
              const isCluster = point.is_cluster === true;
              const placemark = new ymaps.Placemark([point.lat, point.lng], {
                iconCaption: isCluster ? String(point.points_count || "") : "",
                balloonContentHeader: point.name,
                balloonContentBody: isCluster ? `${point.points_count || 0} пунктов выдачи. Приблизьте карту, чтобы раскрыть.` : point.address,
                hintContent: point.name,
              }, isCluster ? {
                preset: "islands#invertedBlueClusterIcons",
              } : {
                iconLayout: "default#image",
                iconImageHref: `/delivery-logos/${point.provider}-marker.svg`,
                iconImageSize: isSelected ? [42, 42] : [34, 34],
                iconImageOffset: isSelected ? [-21, -21] : [-17, -17],
              });
              placemark.events.add("click", () => {
                if (!isCluster) { onSelectRef.current(point); return; }
                const view = point.viewport;
                if (view && [view.south, view.west, view.north, view.east].every(Number.isFinite)
                    && Number(view.north) > Number(view.south) && Number(view.east) > Number(view.west)) {
                  map.setBounds([[Number(view.south), Number(view.west)], [Number(view.north), Number(view.east)]],
                    { checkZoomRange: true, duration: 250 });
                } else {
                  map.setCenter([point.lat, point.lng], Math.min(19, map.getZoom() + 2), { duration: 250 });
                }
              });
              placemarksRef.current.push(placemark);
            }
            if (placemarksRef.current.length) {
              clusterer.add(placemarksRef.current);
              map.geoObjects.add(clusterer);
            }
          }
          if (keepLoading) {
            setError(typeof data.message === "string" ? data.message : "Загружаем каталог ПВЗ…");
            timer = setTimeout(() => void loadVisiblePoints(), 2500);
          } else {
            setError("");
          }
        } catch (e) {
          if (requestId === requestSeqRef.current) setError(e instanceof Error ? e.message : "Ошибка загрузки пунктов выдачи");
        } finally {
          if (requestId === requestSeqRef.current) setLoading(keepLoading);
        }
      };
      let timer: ReturnType<typeof setTimeout> | undefined;
      const boundsHandler = () => {
        // Keep current markers visible while the next viewport request is pending.
        requestSeqRef.current++;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void loadVisiblePoints(), 550);
      };
      map.events.add("boundschange", boundsHandler);
      void loadVisiblePoints();
      (map as any).__igrulyaReload = loadVisiblePoints;
      (map as any).__igrulyaCleanup = () => {
        requestSeqRef.current++;
        if (timer) clearTimeout(timer);
        map.events.remove("boundschange", boundsHandler);
      };
    }).catch(e => setMapError(e instanceof Error ? e.message : "Ошибка карты"));
    return () => { disposed = true; };
  }, [provider]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selected) return;
    map.setCenter([selected.lat, selected.lng], Math.max(map.getZoom(), 15), { duration: 250 });
  }, [selected]);

  useEffect(() => () => {
    if (mapRef.current) {
      mapRef.current.__igrulyaCleanup?.();
      mapRef.current.destroy();
      mapRef.current = null;
    }
  }, []);

  const selectablePoints = points.filter(point => !point.is_cluster);

  return <div className="pickup-map-block">
    <div className="pickup-map-heading"><span>{provider === "cdek" ? "ПВЗ СДЭК · область карты" : provider === "ozon" ? "ПВЗ Ozon · область карты" : "Пункты выдачи · область карты"} </span><span>{loading ? "Загружаем…" : `Маркеров: ${points.length}`}</span></div>
    {mapError ? <div className="pickup-map-message" role="alert">{mapError}</div> : <div ref={containerRef} className="pickup-map-canvas" />}
    {error && <div className="pickup-map-message" role="alert">{error}</div>}
    {provider === "ozon" && points.some(point => point.is_cluster) && <div className="pickup-map-message">Показаны кластеры ПВЗ. Приблизьте карту или нажмите на кластер, чтобы раскрыть пункты.</div>}
    {selectablePoints.length > 0 && <div className="pickup-map-list" aria-label="Пункты выдачи на карте">
      {selectablePoints.slice(0, 80).map(point => <button type="button" key={`${point.provider}:${point.code}`}
        className={selected?.provider === point.provider && selected?.code === point.code ? "pickup-point-option selected" : "pickup-point-option"}
        onClick={() => { onSelect(point); mapRef.current?.setCenter([point.lat, point.lng], 15, { duration: 250 }); }}>
        <span><strong>{point.name}</strong><small>{point.address}</small></span>
        <span className="pickup-point-select-label">{selected?.provider === point.provider && selected?.code === point.code ? "Выбран" : "Выбрать"}</span>
      </button>)}
      {selectablePoints.length > 80 && <p className="checkout-note">Показаны первые 80 точек в текущей области. Приблизьте карту, чтобы увидеть ближайшие пункты.</p>}
    </div>}
  </div>;
}
