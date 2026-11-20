# Frontend Guide: Vite + React + TypeScript, wired to your API

Written for a backend developer (Node/TypeScript, NestJS) learning frontend. Every example uses **your** endpoints under `/api/v1`: people, cities, documents and document types. Work through it in order. Each part builds on the previous one.

---

## 0. The mental model (read this first)

If you know backend, you already know most of it. These are the translations:

| Backend idea | Frontend equivalent |
|---|---|
| Controller + route | **Page** (a component rendered for a URL) |
| DTO | **TypeScript type** for request/response |
| Use case | A **function in `api/`** that calls an endpoint |
| `ValidationPipe` | **Form validation** (zod) *and* the server's 400 (the server is the source of truth) |
| `Result` / error filter | **try/catch + error state** shown in the UI |
| Dependency injection | **Props** and **hooks** |
| Cache (Redis) | **TanStack Query cache** |

The one real shift: **the UI is a function of state.** You don't "update the page". You change data (state), and React re-renders the page from that data. All of React is built on this.

```
state changes  →  component function runs again  →  new UI is shown
```

---

## 1. Setup

You need Node 20+ (check with `node -v`).

```bash
npm create vite@latest people-app -- --template react-ts
cd people-app
npm install
npm install react-router-dom @tanstack/react-query axios react-hook-form zod @hookform/resolvers
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`).

| Package | Why |
|---|---|
| `react-router-dom` | URLs → pages |
| `@tanstack/react-query` | Fetching, caching, loading/error states, refetching |
| `axios` | HTTP client (one place to set base URL and error handling) |
| `react-hook-form` + `zod` | Forms and validation |

### Project structure

```
src/
  main.tsx              # entry: mounts the app, providers
  App.tsx               # routes
  api/
    client.ts           # axios instance + error helper
    types.ts            # types that mirror your API
    cities.ts           # one file per resource
    people.ts
    documents.ts
    documentTypes.ts
  hooks/
    useDebounce.ts
  pages/
    RegisterPage.tsx
    PeoplePage.tsx
    PersonDetailPage.tsx
  components/
    Pagination.tsx
    StateCityPicker.tsx
    ErrorMessage.tsx
```

This mirrors your backend: `api/` is your use cases, `pages/` is your controllers, `types.ts` is your DTOs.

---

## 2. React in 10 minutes

### A component is a function that returns UI

```tsx
function Greeting({ name }: { name: string }) {   // {name} is a "prop"
  return <h1>Hello, {name}</h1>;                  // {} puts JavaScript in the markup
}

// use it:
<Greeting name="Akin" />
```

### State: data that changes

```tsx
import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);          // [value, setter]
  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
}
```

Rules you must remember:
1. **Never change state directly** (`count = 5` does nothing). Always call the setter.
2. Calling the setter re-runs the function with the new value.
3. For objects/arrays, make a **new** one: `setList([...list, item])`.

### Lists and conditions

```tsx
{people.map((p) => (
  <li key={p.id}>{p.firstName}</li>      // `key` must be unique and stable (use the id)
))}

{isLoading && <p>Loading…</p>}
{error ? <p>Failed</p> : <p>OK</p>}
```

### Effects (rarely needed with TanStack Query)

`useEffect` runs code **after** render, e.g. to subscribe to something. For fetching data, **don't** use it. Use TanStack Query (section 5). It handles loading, errors, caching and refetching, which `useEffect` + `fetch` does badly.

### Controlled inputs

```tsx
const [q, setQ] = useState("");
<input value={q} onChange={(e) => setQ(e.target.value)} />
```

For real forms you'll use `react-hook-form` (section 8), which removes this boilerplate.

---

## 3. Connect to the backend

### 3.1 CORS: the first thing that breaks

The browser blocks requests from `http://localhost:5173` to `http://localhost:3000` unless the API allows it. You have two options.

**Option A: Vite proxy (recommended for development).** The browser only talks to Vite, which forwards `/api` to Nest. No CORS needed.

`vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:3000",   // your Nest port
    },
  },
});
```

**Option B: enable CORS in Nest** (needed in production if the frontend is on another domain). In `main.ts`, before `listen`:

```ts
app.enableCors({ origin: ["http://localhost:5173", "https://your-frontend.com"] });
```

### 3.2 Environment variable for the base URL

`.env` (in the Vite project root):

```
VITE_API_URL=/api/v1
```

Vite only exposes variables that start with `VITE_`. In production, set it to the full API URL (e.g. `https://api.example.com/api/v1`) and remove the proxy.

### 3.3 The API client: `src/api/client.ts`

```ts
import axios, { AxiosError } from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/api/v1",
  headers: { "Content-Type": "application/json" },
});

/** Your API returns errors as { statusCode, message }. For validation, message can be a string or an array of strings. */
type ApiErrorBody = { statusCode: number; message: string | string[] };

export class ApiError extends Error {
  constructor(
    public status: number,
    public messages: string[],
  ) {
    super(messages.join(", "));
  }
}

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError<ApiErrorBody>) => {
    if (!err.response) {
      // no response at all: server down, no network, CORS blocked
      return Promise.reject(new ApiError(0, ["Cannot reach the server. Check your connection."]));
    }
    const { status, data } = err.response;
    const raw = data?.message ?? "Something went wrong";
    return Promise.reject(new ApiError(status, Array.isArray(raw) ? raw : [raw]));
  },
);
```

Why this matters: every error from every call becomes an `ApiError` with a status and readable messages, so your UI handles errors in one consistent way, like your backend's `unwrap`.

### 3.4 Types that mirror your API: `src/api/types.ts`

```ts
export type Gender = "male" | "female";
export type Country = "Nigeria";
export type Tier = 1 | 2 | 3;

export type Person = {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  dob: string;            // "YYYY-MM-DD"
  email: string;
  phoneNumber: string;
  gender: Gender;
  country: Country;
  state: string;
  city: string;
  addressLine1: string;
  postalCode?: string;
  tier: Tier;
  createdAt: string;      // JSON dates arrive as ISO strings, not Date objects
  updatedAt: string;
};

export type City = { id: string; city: string; state: string; country: string };

export type DocumentType = { id: string; name: string };

export type PersonDocument = {
  id: string;
  personId: string;
  documentType: DocumentType;
  name: string;
  link: string;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Paginated<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type CreatePersonInput = {
  firstName: string;
  lastName: string;
  middleName?: string;
  dob: string;
  email: string;
  phoneNumber: string;
  gender: Gender;
  country: Country;
  state: string;
  city: string;
  addressLine1: string;
  postalCode?: string;
  password: string;
};
```

### 3.5 One file per resource

`src/api/cities.ts`

```ts
import { api } from "./client";
import type { City, Paginated } from "./types";

export const getStates = async () =>
  (await api.get<{ states: string[] }>("/city/states")).data.states;

export const getCities = async (params: { state?: string; city?: string; page?: number; limit?: number }) =>
  (await api.get<Paginated<City>>("/city", { params })).data;
```

`src/api/people.ts`

```ts
import { api } from "./client";
import type { CreatePersonInput, Paginated, Person, Tier } from "./types";

export type PersonSearch = {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  searchQuery?: string;
  state?: string;
  city?: string;
  tier?: Tier;
};

export const searchPeople = async (params: PersonSearch) =>
  (await api.get<Paginated<Person>>("/person", { params })).data;

export const getPerson = async (id: string) => (await api.get<Person>(`/person/${id}`)).data;

export const createPerson = async (input: CreatePersonInput) =>
  (await api.post<Person>("/person", input)).data;

export const linkNin = async (id: string, nin: string) =>
  (await api.patch<Person>(`/person/${id}/link-nin`, { nin })).data;

export const linkBvn = async (id: string, bvn: string) =>
  (await api.patch<Person>(`/person/${id}/link-bvn`, { bvn })).data;

export const upgradeTier = async (id: string, tier: Tier) =>
  (await api.patch<Person>(`/person/${id}/upgrade-tier`, { tier })).data;
```

`src/api/documents.ts`

```ts
import { api } from "./client";
import type { Paginated, PersonDocument } from "./types";

export const searchDocuments = async (params: {
  personId: string;          // always required: the API lists one person's documents
  documentTypeId?: string;
  verified?: boolean;
  page?: number;
  limit?: number;
}) => (await api.get<Paginated<PersonDocument>>("/document", { params })).data;

export const createDocument = async (input: {
  personId: string;
  documentTypeId: string;
  documentName: string;
  documentLink: string;
}) => (await api.post<PersonDocument>("/document", input)).data;

export const editDocument = async (id: string, input: { documentName?: string; verified?: boolean }) =>
  (await api.patch<PersonDocument>(`/document/${id}`, input)).data;

export const deleteDocument = async (id: string) => {
  await api.delete(`/document/${id}`);        // 204: no body to return
};
```

`src/api/documentTypes.ts`

```ts
import { api } from "./client";
import type { DocumentType } from "./types";

export const getDocumentTypes = async () => (await api.get<DocumentType[]>("/document-type")).data;
```

> Heads up: the request payload names don't always match the response names. You **send** `documentName`/`documentLink` but **receive** `name`/`link`. Your types above reflect that.

---

## 4. TanStack Query: how data fetching works

Wrap the app once, in `src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
```

### Reading data: `useQuery`

```tsx
import { useQuery } from "@tanstack/react-query";
import { getStates } from "../api/cities";

const { data, isLoading, error } = useQuery({
  queryKey: ["states"],          // the cache key
  queryFn: getStates,            // the function that fetches
});
```

- `queryKey` identifies the data. Same key = shared cache across components.
- If the key contains variables (`["cities", state]`), changing the variable **automatically refetches**. This is how dependent dropdowns work (state → cities).
- `data` is `undefined` until the first success, so always handle `isLoading` first.

### Writing data: `useMutation`

```tsx
const mutation = useMutation({
  mutationFn: createPerson,
  onSuccess: (person) => { /* navigate, show message */ },
  onError: (err) => { /* err is an ApiError */ },
});

mutation.mutate(formValues);     // trigger it
mutation.isPending;              // true while the request runs: disable the button
```

### After a write, refresh the affected reads

```tsx
const qc = useQueryClient();
qc.invalidateQueries({ queryKey: ["people"] });   // marks it stale and refetches
```

---

## 5. Reusable pieces

### `src/hooks/useDebounce.ts` (don't hit the API on every keystroke)

```ts
import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);          // cancel if value changes again
  }, [value, delay]);
  return debounced;
}
```

### `src/components/ErrorMessage.tsx`

```tsx
import { ApiError } from "../api/client";

export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  const messages = error instanceof ApiError ? error.messages : ["Something went wrong"];
  return (
    <div role="alert" style={{ color: "#b00020" }}>
      {messages.map((m) => <div key={m}>{m}</div>)}
    </div>
  );
}
```

### `src/components/Pagination.tsx`

```tsx
type Props = { page: number; totalPages: number; onChange: (page: number) => void };

export function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}
```

### `src/components/StateCityPicker.tsx` (the dependent dropdown)

This is the core of the "cities come from the database" feature: pick a state, then the cities of that state load.

```tsx
import { useQuery } from "@tanstack/react-query";
import { getCities, getStates } from "../api/cities";

type Props = {
  state: string;
  city: string;
  onStateChange: (state: string) => void;
  onCityChange: (city: string) => void;
};

export function StateCityPicker({ state, city, onStateChange, onCityChange }: Props) {
  const states = useQuery({ queryKey: ["states"], queryFn: getStates });

  const cities = useQuery({
    queryKey: ["cities", state],
    queryFn: () => getCities({ state, limit: 100 }),   // 100 is the API's max page size
    enabled: !!state,                                    // don't fetch until a state is chosen
  });

  return (
    <>
      <label>
        State
        <select
          value={state}
          onChange={(e) => {
            onStateChange(e.target.value);
            onCityChange("");                            // old city is not valid in the new state
          }}
        >
          <option value="">Select state</option>
          {states.data?.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>

      <label>
        City
        <select value={city} onChange={(e) => onCityChange(e.target.value)} disabled={!state || cities.isLoading}>
          <option value="">{cities.isLoading ? "Loading…" : "Select city"}</option>
          {cities.data?.data.map((c) => <option key={c.id} value={c.city}>{c.city}</option>)}
        </select>
      </label>
    </>
  );
}
```

Concepts used: dependent queries (`enabled`), query keys with variables, controlled inputs, and "lifting state up" (the parent form owns the values, and the picker just reports changes).

---

## 6. Page 1: Register a person (`POST /person`)

Install check: `react-hook-form`, `zod`, `@hookform/resolvers` (done in setup).

`src/pages/RegisterPage.tsx`

```tsx
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPerson } from "../api/people";
import { StateCityPicker } from "../components/StateCityPicker";
import { ErrorMessage } from "../components/ErrorMessage";

// Client-side validation: for fast feedback only. The server still validates everything.
const schema = z.object({
  firstName: z.string().trim().min(1, "Required").max(255),
  lastName: z.string().trim().min(1, "Required").max(255),
  middleName: z.string().trim().max(255).optional(),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  email: z.string().trim().email("Invalid email"),
  phoneNumber: z.string().trim().min(1, "Required"),
  gender: z.enum(["male", "female"]),
  state: z.string().min(1, "Select a state"),
  city: z.string().min(1, "Select a city"),
  addressLine1: z.string().trim().min(1, "Required").max(255),
  postalCode: z.string().trim().max(10).optional(),
  password: z.string().min(8, "At least 8 characters").max(64),
});
type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const {
    register, handleSubmit, control, watch, setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { gender: "male", state: "", city: "" },
  });

  const mutation = useMutation({
    mutationFn: createPerson,
    onSuccess: (person) => navigate(`/people/${person.id}`),
  });

  const onSubmit = (v: FormValues) => {
    // Your API uses forbidNonWhitelisted, and treats "" as a value, so drop empty optionals
    mutation.mutate({
      ...v,
      middleName: v.middleName || undefined,
      postalCode: v.postalCode || undefined,
      country: "Nigeria",
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1>Register</h1>

      <input placeholder="First name" {...register("firstName")} />
      {errors.firstName && <small>{errors.firstName.message}</small>}

      <input placeholder="Middle name (optional)" {...register("middleName")} />

      <input placeholder="Last name" {...register("lastName")} />
      {errors.lastName && <small>{errors.lastName.message}</small>}

      <input type="date" {...register("dob")} />          {/* gives "YYYY-MM-DD", which your API expects */}
      {errors.dob && <small>{errors.dob.message}</small>}

      <input type="email" placeholder="Email" {...register("email")} />
      {errors.email && <small>{errors.email.message}</small>}

      <input placeholder="Phone number" {...register("phoneNumber")} />
      {errors.phoneNumber && <small>{errors.phoneNumber.message}</small>}

      <select {...register("gender")}>
        <option value="male">Male</option>
        <option value="female">Female</option>
      </select>

      <Controller
        control={control}
        name="state"
        render={() => (
          <StateCityPicker
            state={watch("state")}
            city={watch("city")}
            onStateChange={(s) => setValue("state", s, { shouldValidate: true })}
            onCityChange={(c) => setValue("city", c, { shouldValidate: true })}
          />
        )}
      />
      {errors.state && <small>{errors.state.message}</small>}
      {errors.city && <small>{errors.city.message}</small>}

      <input placeholder="Address line 1" {...register("addressLine1")} />
      {errors.addressLine1 && <small>{errors.addressLine1.message}</small>}

      <input placeholder="Postal code (optional)" {...register("postalCode")} />

      <input type="password" placeholder="Password" {...register("password")} />
      {errors.password && <small>{errors.password.message}</small>}

      <ErrorMessage error={mutation.error} />      {/* server errors: 409 duplicate email, invalid city, etc. */}

      <button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Create account"}
      </button>
    </form>
  );
}
```

What each backend response means for this form:

| Response | Cause | What the user sees |
|---|---|---|
| 201 | Created | Redirected to the person's page |
| 400 | Invalid field, or a city that isn't in the `cities` table for that state | Server message shown by `ErrorMessage` |
| 409 | Email or phone already used | "…a record with the same unique value already exists" |

---

## 7. Page 2: People list with search and pagination (`GET /person`)

`src/pages/PeoplePage.tsx`

```tsx
import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { searchPeople } from "../api/people";
import { useDebounce } from "../hooks/useDebounce";
import { Pagination } from "../components/Pagination";
import { ErrorMessage } from "../components/ErrorMessage";

export default function PeoplePage() {
  const [page, setPage] = useState(1);
  const [text, setText] = useState("");
  const searchQuery = useDebounce(text);          // wait until the user stops typing

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["people", { page, searchQuery }],
    queryFn: () => searchPeople({ page, limit: 20, searchQuery: searchQuery || undefined, sortBy: "createdAt", sortOrder: "DESC" }),
    placeholderData: keepPreviousData,            // keep showing the old page while the next loads
  });

  return (
    <div>
      <h1>People</h1>
      <input
        placeholder="Search name, email or phone"
        value={text}
        onChange={(e) => { setText(e.target.value); setPage(1); }}   // a new search always starts at page 1
      />

      <ErrorMessage error={error} />
      {isLoading ? <p>Loading…</p> : (
        <>
          <p>{data?.total} result(s) {isFetching && "· updating…"}</p>
          <ul>
            {data?.data.map((p) => (
              <li key={p.id}>
                <Link to={`/people/${p.id}`}>{p.firstName} {p.lastName}</Link> · {p.city}, {p.state} · Tier {p.tier}
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
        </>
      )}
    </div>
  );
}
```

Key points:
- The `queryKey` contains `page` and `searchQuery`, so changing either refetches automatically.
- Reset to page 1 whenever a filter changes, otherwise you might request page 5 of a search that only has 1 page.
- Your API returns `{ data, total, page, limit, totalPages }`, which is exactly what `Pagination` needs.

---

## 8. Page 3: Person detail, KYC actions, documents

`src/pages/PersonDetailPage.tsx`

```tsx
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPerson, linkBvn, linkNin, upgradeTier } from "../api/people";
import { createDocument, deleteDocument, editDocument, searchDocuments } from "../api/documents";
import { getDocumentTypes } from "../api/documentTypes";
import { ErrorMessage } from "../components/ErrorMessage";

export default function PersonDetailPage() {
  const { id = "" } = useParams();                    // the :id from the URL
  const qc = useQueryClient();

  const person = useQuery({ queryKey: ["person", id], queryFn: () => getPerson(id) });
  const docs = useQuery({ queryKey: ["documents", id], queryFn: () => searchDocuments({ personId: id, limit: 100 }) });
  const types = useQuery({ queryKey: ["document-types"], queryFn: getDocumentTypes });

  // After any person change, refresh the cached person
  const refreshPerson = () => qc.invalidateQueries({ queryKey: ["person", id] });

  const nin = useMutation({ mutationFn: (v: string) => linkNin(id, v), onSuccess: refreshPerson });
  const bvn = useMutation({ mutationFn: (v: string) => linkBvn(id, v), onSuccess: refreshPerson });
  const tier = useMutation({ mutationFn: (t: 1 | 2 | 3) => upgradeTier(id, t), onSuccess: refreshPerson });

  const addDoc = useMutation({
    mutationFn: createDocument,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents", id] }),
  });
  const verifyDoc = useMutation({
    mutationFn: (docId: string) => editDocument(docId, { verified: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents", id] }),
  });
  const removeDoc = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents", id] }),
  });

  const [ninValue, setNinValue] = useState("");
  const [bvnValue, setBvnValue] = useState("");

  if (person.isLoading) return <p>Loading…</p>;
  if (person.error) return <ErrorMessage error={person.error} />;   // 404 → "Person not found"
  const p = person.data!;

  return (
    <div>
      <h1>{p.firstName} {p.middleName} {p.lastName}</h1>
      <p>{p.email} · {p.phoneNumber}</p>
      <p>{p.addressLine1}, {p.city}, {p.state}, {p.country}</p>
      <p>Born {p.dob} · Tier {p.tier}</p>

      <h2>Verification</h2>
      <form onSubmit={(e) => { e.preventDefault(); nin.mutate(ninValue); }}>
        <input value={ninValue} onChange={(e) => setNinValue(e.target.value)} placeholder="NIN (11 digits)" maxLength={11} inputMode="numeric" />
        <button disabled={nin.isPending}>Link NIN</button>
      </form>
      <ErrorMessage error={nin.error} />               {/* 409 if already linked */}

      <form onSubmit={(e) => { e.preventDefault(); bvn.mutate(bvnValue); }}>
        <input value={bvnValue} onChange={(e) => setBvnValue(e.target.value)} placeholder="BVN (11 digits)" maxLength={11} inputMode="numeric" />
        <button disabled={bvn.isPending}>Link BVN</button>
      </form>
      <ErrorMessage error={bvn.error} />

      {p.tier < 3 && (
        <button disabled={tier.isPending} onClick={() => tier.mutate((p.tier + 1) as 2 | 3)}>
          Upgrade to tier {p.tier + 1}
        </button>
      )}
      <ErrorMessage error={tier.error} />

      <h2>Documents</h2>
      <ErrorMessage error={docs.error} />
      <ul>
        {docs.data?.data.map((d) => (
          <li key={d.id}>
            {d.documentType.name}: <a href={d.link} target="_blank" rel="noreferrer">{d.name}</a>
            {d.verified ? " ✓ verified" : (
              <button onClick={() => verifyDoc.mutate(d.id)}>Mark verified</button>
            )}
            <button onClick={() => { if (confirm("Delete this document?")) removeDoc.mutate(d.id); }}>Delete</button>
          </li>
        ))}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          addDoc.mutate({
            personId: id,
            documentTypeId: String(f.get("documentTypeId")),
            documentName: String(f.get("documentName")),
            documentLink: String(f.get("documentLink")),
          });
          e.currentTarget.reset();
        }}
      >
        <select name="documentTypeId" required>
          <option value="">Document type</option>
          {types.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input name="documentName" placeholder="Name" required maxLength={255} />
        <input name="documentLink" placeholder="Link (URL)" required maxLength={255} />
        <button disabled={addDoc.isPending}>Add document</button>
      </form>
      <ErrorMessage error={addDoc.error} />
    </div>
  );
}
```

Patterns to notice:
- `useParams` reads `:id` from the URL, like `@Param` in your controller.
- After each write, `invalidateQueries` refreshes only the affected data. You never manually "update the list".
- Each mutation has its own `.error`, so each form shows its own server error.
- You can't link a NIN twice (409) or downgrade a tier (400). Those messages come straight from your backend.

---

## 9. Routing: `src/App.tsx`

```tsx
import { Link, Route, Routes } from "react-router-dom";
import PeoplePage from "./pages/PeoplePage";
import RegisterPage from "./pages/RegisterPage";
import PersonDetailPage from "./pages/PersonDetailPage";

export default function App() {
  return (
    <>
      <nav style={{ display: "flex", gap: 16 }}>
        <Link to="/people">People</Link>
        <Link to="/register">Register</Link>
      </nav>
      <Routes>
        <Route path="/" element={<PeoplePage />} />
        <Route path="/people" element={<PeoplePage />} />
        <Route path="/people/:id" element={<PersonDetailPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<p>Page not found</p>} />
      </Routes>
    </>
  );
}
```

Use `<Link>` instead of `<a>` for in-app navigation, so the page doesn't fully reload.

---

## 10. Handling errors well

Your API returns a status code and a message. Decide in the UI by status:

| Status | Meaning in your API | What to do in the UI |
|---|---|---|
| 0 | Server unreachable or CORS blocked | "Cannot reach the server" |
| 400 | Validation failed | Show the message next to the form |
| 401 | Wrong current password | Show message |
| 404 | Not found | "Not found" page or message |
| 409 | Duplicate or already linked | Show message ("email already used") |
| 500 | Server bug | Generic message, don't show internals |

Server message for 400 can be an array (Nest's `ValidationPipe`), e.g. `["email must be an email", "dob must be in the format \"YYYY-MM-DD\""]`. `ApiError.messages` already handles this.

To map a server error onto a specific field, use `setError` from react-hook-form in `onError`:

```tsx
onError: (err) => {
  if (err instanceof ApiError && err.status === 409) setError("email", { message: "Email or phone already in use" });
}
```

---

## 11. Debugging checklist (in order)

1. **Browser DevTools → Network tab.** Is the request going to the right URL? What's the status and response body? This answers most problems.
2. **Status 0 / "Network Error" and a red CORS message in Console.** Fix CORS (section 3.1).
3. **404 on every call.** The base URL is wrong: check `VITE_API_URL`, and the Vite proxy path. (`/api` must match your global prefix.)
4. **400 `property X should not exist`.** You're sending a field the API doesn't accept (it uses `forbidNonWhitelisted`). Check your payload.
5. **Data shows `undefined`.** You rendered before the data arrived. Check `isLoading` first, or use `data?.`.
6. **Changing `.env` has no effect.** Restart `npm run dev`.
7. **Install React Query Devtools** (`npm i @tanstack/react-query-devtools`) to see every query, its key and its state.

---

## 12. Next steps for learning (in this order)

1. Build the three pages above end to end. Don't skip the debugging.
2. Add a **login** flow once you have auth (store the token, add it in an axios request interceptor, redirect on 401).
3. Add **editing a person** and **changing a password** when those endpoints exist.
4. Learn **basic CSS layout** (flexbox, grid), then try a UI library (Tailwind, or a component set like shadcn/ui or Mantine) so you stop hand-writing styles.
5. Learn **React's rules**: don't call hooks inside conditions or loops, keep components small, lift state up only when two components need it.
6. Write a few tests with **Vitest** and **React Testing Library**, then **Playwright** for one full flow (register → view → upload document).

## 13. Build and deploy

```bash
npm run build        # outputs static files to dist/
npm run preview      # test the production build locally
```

`dist/` is plain static files. Host it on any static host (Vercel, Netlify, Cloudflare Pages, Nginx). In production:
- Set `VITE_API_URL` to your real API URL **at build time** (Vite bakes it into the bundle).
- Allow the frontend's origin in the API with `app.enableCors({ origin: [...] })`.
- Single-page apps need a fallback so refreshing `/people/123` serves `index.html`. Static hosts have a setting for this ("SPA fallback" or a `_redirects` / `rewrites` rule).
- **Never put secrets in a Vite app.** Everything in the bundle is public.

---

## Quick reference: endpoint → function → page

| Endpoint | API function | Used in |
|---|---|---|
| `GET /city/states` | `getStates` | `StateCityPicker` |
| `GET /city?state=` | `getCities` | `StateCityPicker` |
| `POST /person` | `createPerson` | `RegisterPage` |
| `GET /person` | `searchPeople` | `PeoplePage` |
| `GET /person/:id` | `getPerson` | `PersonDetailPage` |
| `PATCH /person/:id/link-nin` | `linkNin` | `PersonDetailPage` |
| `PATCH /person/:id/link-bvn` | `linkBvn` | `PersonDetailPage` |
| `PATCH /person/:id/upgrade-tier` | `upgradeTier` | `PersonDetailPage` |
| `GET /document?personId=` | `searchDocuments` | `PersonDetailPage` |
| `POST /document` | `createDocument` | `PersonDetailPage` |
| `PATCH /document/:id` | `editDocument` | `PersonDetailPage` |
| `DELETE /document/:id` | `deleteDocument` | `PersonDetailPage` |
| `GET /document-type` | `getDocumentTypes` | `PersonDetailPage` |
