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
}

export type City = {
    id: string; 
    city: string; 
    state: string; 
    country: string; 
}

export type DocumentType = {
    id: string; 
    documentName: string;
}

export type PersonDocument = {
    id: string,
    personId: string,
    documentType: DocumentType,
    name: string,
    documentLink: string,
    verified: boolean,
    createdAt: Date,
    updatedAt: Date
}

export type Paginated<T> = {
    data: T[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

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
}