export interface User {
    id: number;
    name?: string;
    email?: string;
    password?: string;
    role?: string;
    auth_provider?: string;
    profile?: string | null;
    status?: string;
    created_at?: string;
    updated_at?: string;
}

export interface AuthResponse {
    token: string;
    user: User;
}

export interface GoogleAuthResponse {
    access_token: string;
    token_type: string;
    user: User;
    is_new_user: boolean;
}

export interface Login {
    email: string;
    password: string;
}
