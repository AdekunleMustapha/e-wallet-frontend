import { api } from "./client";
import type { CreatePersonInput, Paginated, Person, Tier } from "./types";

export type SearchPerson = {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: "ASC" | "DESC";
    searchQuery?: string;
    state?: string;
    city?: string;
    tier?: Tier;    
}

export const searchPeople = async (params: SearchPerson) =>
    (await api.get<Paginated<Person>>("/person", { params })).data;

export const getPerson = async (id: string) => 
    (await api.get<Person>(`/person/${id}`)).data;

export const createPerson = async (input: CreatePersonInput) =>
    (await api.post<Person>("/person", input)).data;

export const linkNin = async (id: string, nin: string) =>
    (await api.post<Person>(`/person/${id}/link-nin`, { nin })).data;

export const linkBvn = async (id: string, bvn: string) =>
    (await api.post<Person>(`/person/${id}/link-bvn`, { bvn })).data;

export const upgradeTier = async (id: string, tier: Tier) => 
    (await api.post<Person>(`/person/${id}/upgrade-tier`, { tier })).data;