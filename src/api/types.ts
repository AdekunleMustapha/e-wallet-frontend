export type Gender = 'male' | 'female';
export type Country = 'Nigeria';
export type Tier = 1 | 2 | 3;

export type Person = {
    id: string;
    firstName: string;
    lastName: string;
    middleName?: string;
    dob: string; // "YYYY-MM-DD"
    email: string;
    phoneNumber: string; // normalised by the backend to +234XXXXXXXXXX
    gender: Gender;
    country: Country;
    state: string;
    city: string;
    addressLine1: string;
    postalCode?: string;
    tier: Tier;
    createdAt: string; // JSON dates arrive as ISO strings
    updatedAt: string;
};

export type City = {
    id: string;
    city: string;
    state: string;
    country: string;
};

export type DocumentType = {
    id: string;
    documentName: string;
};

export type PersonDocument = {
    id: string;
    personId: string;
    documentType: DocumentType;
    name: string;
    documentLink: string;
    verified: boolean;
    createdAt: string;
    updatedAt: string;
};

export type WalletStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';

export type Wallet = {
    id: string;
    ownerId: string;
    currency: string;
    balance: string; // decimal string, never a float
    status: WalletStatus;
    createdAt: string;
};

export type Health = {
    status: 'ok' | 'degraded';
    pgsql: 'up' | 'down';
    redis: 'up' | 'down';
    uptimeSeconds: number;
};

export type Paginated<T> = {
    data: T[];
    page: number;
    limit: number;
    total: number;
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
