import axios, { AxiosError } from 'axios';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
    headers: { 'Content-Type': 'application/json' },
});

// NestJS sends `message` as a string from our domain errors, but as a string[]
// when the global ValidationPipe rejects a DTO.
type ApiErrorBody = { statusCode: number; message: string | string[] };

export class ApiError extends Error {
    public readonly status: number;
    public readonly messages: string[];

    constructor(status: number, messages: string[]) {
        super(messages[0] ?? 'Something went wrong');
        this.status = status;
        this.messages = messages;
    }
}

api.interceptors.response.use(
    (res) => res,
    (err: AxiosError<ApiErrorBody>) => {
        if (!err.response) {
            return Promise.reject(new ApiError(0, ['Cannot reach the server. Is the backend running?']));
        }
        const { status, data } = err.response;
        // The Vite dev proxy answers 502/504 with no JSON body when the backend is down.
        if ([502, 504].includes(status) && !data?.message) {
            return Promise.reject(new ApiError(0, ['Cannot reach the server. Is the backend running?']));
        }
        const raw = data?.message ?? 'Something went wrong';
        return Promise.reject(new ApiError(status, Array.isArray(raw) ? raw : [raw]));
    },
);

export function errorText(error: unknown): string {
    if (error instanceof ApiError) return error.messages.join(' · ');
    if (error instanceof Error) return error.message;
    return 'Something went wrong';
}
