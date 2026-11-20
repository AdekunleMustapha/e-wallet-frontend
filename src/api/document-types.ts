import { api } from "./client";
import type { DocumentType } from "./types";

export const getDocumentTypes = async () => (await api.get<DocumentType[]>("/document-type")).data;