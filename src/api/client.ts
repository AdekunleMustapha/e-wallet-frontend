import axios, {AxiosError} from 'axios';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? 'http:localhost:5000/api/v1',
    headers: { "Content-Type": "application-type" }
});

type ApiErrorBody = {statusCode: number, message: string};

export class ApiError extends Error {
    public readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status
    }
}

api.interceptors.response.use(
    (res) => res,
    (err: AxiosError<ApiErrorBody>) => {
        if(!err.response) {
            return Promise.reject(new ApiError(0, "Cannot reach the server. Check your connection"));
        }
        const {status, data} = err.response;
        const raw = data?.message ?? "Something went wrong";
        return Promise.reject(new ApiError(status, raw));
    }
)

