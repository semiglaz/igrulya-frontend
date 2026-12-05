"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { addCartItem, getCart, getMe, login as apiLogin, logout as apiLogout, refresh as apiRefresh, register as apiRegister } from "@/lib/api";
import type { Cart, User } from "@/lib/types";

type ShopContextValue = {
  token: string | null; user: User | null; cart: Cart | null; authLoading: boolean;
  signIn: (identifier: string, password: string) => Promise<void>;
  signUp: (payload: { email: string; phone?: string; password: string; password_confirm: string; first_name: string; last_name: string; referral_code?: string; privacy_policy_accepted: boolean; pdn_transfer_accepted: boolean; marketing_consent_accepted?: boolean }) => Promise<{registered:boolean;email:string;verification_required:boolean;message:string}>;
  signOut: () => Promise<void>; addToCart: (productId: string) => Promise<void>; reloadCart: () => Promise<void>;
};
const ShopContext = createContext<ShopContextValue | null>(null);
export function ShopProviders({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const acceptToken = useCallback(async (nextToken: string) => {
    const [profile, basket] = await Promise.all([getMe(nextToken), getCart(nextToken)]);
    setToken(nextToken); setUser(profile); setCart(basket);
  }, []);

  useEffect(() => {
    let active = true;
    apiRefresh().then(async result => {
      const [profile, basket] = await Promise.all([getMe(result.access_token), getCart(result.access_token)]);
      if (active) { setToken(result.access_token); setUser(profile); setCart(basket); }
    }).catch(() => { if (active) { setToken(null); setUser(null); setCart(null); } })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => { const result = await apiLogin(identifier, password); await acceptToken(result.access_token); }, [acceptToken]);
  const signUp = useCallback(async (payload: { email: string; phone?: string; password: string; password_confirm: string; first_name: string; last_name: string; referral_code?: string; privacy_policy_accepted: boolean; pdn_transfer_accepted: boolean; marketing_consent_accepted?: boolean }) => { return await apiRegister(payload); }, []);
  const signOut = useCallback(async () => { try { await apiLogout(); } finally { setToken(null); setUser(null); setCart(null); } }, []);
  const reloadCart = useCallback(async () => { if (token) setCart(await getCart(token)); }, [token]);
  const addToCart = useCallback(async (productId: string) => { if (!token) throw new Error("Для добавления товара войдите в аккаунт"); setCart(await addCartItem(token, productId)); }, [token]);
  const value = useMemo(() => ({ token, user, cart, authLoading, signIn, signUp, signOut, addToCart, reloadCart }), [token, user, cart, authLoading, signIn, signUp, signOut, addToCart, reloadCart]);
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
export function useShop() { const value = useContext(ShopContext); if (!value) throw new Error("useShop должен использоваться внутри ShopProviders"); return value; }
