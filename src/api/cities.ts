import { api } from "./client";
import type { City, Paginated } from "./types";

export type SearchCity = { 
    state?: string, 
    city?: string, 
    country?: string, 
    page?: number, 
    limit?: number,
    sortBy?: string,
    sortOrder?: "ASC" | "DESC"
}

export const getStates = async() => 
    (await api.get<{states: string[]}>("/city/states")).data.states;

export const getCities = async(params: SearchCity) => 
    (await api.get<Paginated<City>>("/city", {params})).data;