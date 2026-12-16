"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { demoProfile, mobile, type DemoProfile } from "./demo-auth";

const key = "venous:demo-phone";
const profileKey = (phone: string) => `venous:demo-profile:${phone}`;
type Session = { phone: string; ready: boolean; profile: DemoProfile | null };
const useAccount = create<Session>(() => ({ phone: "", ready: false, profile: null }));

export function readDemoProfile(phone: string) {
  try {
    const stored = sessionStorage.getItem(profileKey(phone));
    if (!stored) return null;
    return demoProfile.safeParse(JSON.parse(stored)).data ?? null;
  } catch {
    // Missing storage or corrupted demo data requires profile completion.
    return null;
  }
}

export function setDemoSession(phone: string, profile: DemoProfile | null) {
  try {
    if (phone && profile) {
      sessionStorage.setItem(profileKey(phone), JSON.stringify(profile));
      sessionStorage.setItem(key, phone);
    } else {
      sessionStorage.removeItem(key);
    }
  } catch {
    // The in-memory demo session still works when storage is disabled.
  }
  useAccount.setState({ phone, profile, ready: true });
}

export function profileAddresses(profile: DemoProfile) {
  return [...new Set([...(profile.address ? [profile.address] : []), ...(profile.others ?? [])])];
}

export function withAddresses(profile: DemoProfile, [address, ...others]: string[]) {
  return { ...profile, address, others };
}

export function saveDemoAddress(address: string) {
  const { phone, profile } = useAccount.getState();
  if (phone && profile && address !== profile.address) {
    const addresses = [address, ...profileAddresses(profile).filter(value => value !== address)];
    setDemoSession(phone, withAddresses(profile, addresses));
  }
}

export function useSession() {
  const session = useAccount();
  useEffect(() => {
    if (useAccount.getState().ready) return;
    let phone = "";
    try {
      phone = mobile(sessionStorage.getItem(key) ?? "");
    } catch {
      // Start signed out when storage is unavailable.
    }
    useAccount.setState({ phone, profile: phone ? readDemoProfile(phone) : null, ready: true });
  }, []);
  return session;
}
