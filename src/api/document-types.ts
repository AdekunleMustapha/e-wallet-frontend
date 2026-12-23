import { api } from './client';
import type { DocumentType } from './types';

export const getDocumentTypes = async () => (await api.get<DocumentType[]>('/document-type')).data;

export const createDocumentType = async (documentTypeName: string) =>
    (await api.post<DocumentType>('/document-type', { documentTypeName })).data;

export const editDocumentType = async (id: string, documentTypeName: string) =>
    (await api.patch<DocumentType>(`/document-type/${id}`, { documentTypeName })).data;

export const deleteDocumentType = async (id: string) => {
    await api.delete(`/document-type/${id}`);
};
