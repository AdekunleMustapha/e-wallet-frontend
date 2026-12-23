import { api } from './client';
import type { Health, Wallet } from './types';

// The backend only exposes a wallet by its own id (no "wallet for owner" endpoint yet).
export const getWallet = async (id: string) => (await api.get<Wallet>(`/wallets/${id}`)).data;

export const getHealth = async () => (await api.get<Health>('/health')).data;
