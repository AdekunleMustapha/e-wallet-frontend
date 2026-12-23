import { api } from './client';
import type { Paginated, PersonDocument } from './types';

export type SearchDocumentsParams = {
    personId?: string;
    documentTypeId?: string;
    documentName?: string;
    page?: number;
    limit?: number;
    // `verified` is left out on purpose: the backend parses it with Boolean("false") === true,
    // so `verified=false` would return verified documents. Filter on the client instead.
};

export const searchDocuments = async (params: SearchDocumentsParams) =>
    (await api.get<Paginated<PersonDocument>>('/document', { params })).data;

export const createDocument = async (input: {
    personId: string;
    documentTypeId: string;
    documentName: string;
    documentLink: string;
}) => (await api.post<PersonDocument>('/document', input)).data;

export const editDocument = async (id: string, input: { documentName?: string; verified?: boolean }) =>
    (await api.patch<PersonDocument>(`/document/${id}`, input)).data;

export const deleteDocument = async (id: string) => {
    await api.delete(`/document/${id}`); // 204: no body
};
