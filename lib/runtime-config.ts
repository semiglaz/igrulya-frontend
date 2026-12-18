"use client";

export type RuntimeConfig = {
  phone: string;
  email: string;
  hours: string;
  vkUrl: string;
  maxUrl: string;
  maxSupportUrl: string;
  telegramUrl: string;
  yandexMapsApiKey: string;
  apiConfigured: boolean;
};

let configPromise: Promise<RuntimeConfig> | null = null;

export function getRuntimeConfig(): Promise<RuntimeConfig> {
  if (!configPromise) {
    configPromise = fetch("/api/store-config", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Не удалось получить настройки приложения.");
        return await response.json() as RuntimeConfig;
      })
      .catch((error) => {
        configPromise = null;
        throw error;
      });
  }
  return configPromise;
}
