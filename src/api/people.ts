import { api } from './client';
import type { CreatePersonInput, Gender, Paginated, Person, Tier } from './types';

export type SearchPerson = {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    searchQuery?: string;
    gender?: Gender;
    phoneNumber?: string;
    state?: string;
    city?: string;
    dob?: string;
    // `tier` is accepted by the backend DTO, but a query string value ("2") fails its
    // @IsEnum(Tier) check without implicit conversion, so it is not sent from here.
};

/** Drop empty strings so optional filters are not sent as `?state=` */
function clean<T extends object>(params: T): Partial<T> {
    return Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null),
    ) as Partial<T>;
}

export const searchPeople = async (params: SearchPerson) =>
    (await api.get<Paginated<Person>>('/person', { params: clean(params) })).data;

export const getPerson = async (id: string) => (await api.get<Person>(`/person/${id}`)).data;

export const createPerson = async (input: CreatePersonInput) =>
    (await api.post<Person>('/person', input)).data;

export const linkNin = async (id: string, nin: string) =>
    (await api.patch<Person>(`/person/${id}/link-nin`, { nin })).data;

export const linkBvn = async (id: string, bvn: string) =>
    (await api.patch<Person>(`/person/${id}/link-bvn`, { bvn })).data;

export const upgradeTier = async (id: string, tier: Tier) =>
    (await api.patch<Person>(`/person/${id}/upgrade-tier`, { tier })).data;
