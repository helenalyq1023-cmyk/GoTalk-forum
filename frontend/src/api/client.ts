import type { Topic, AuthResponse, User } from "../types";

const TOKEN_KEY = "planner-token"

export const tokenStore = {
    get: () => localStorage.getItem(TOKEN_KEY), 
    set: (token: string) => localStorage.setItem(TOKEN_KEY, token), 
    clear: () => localStorage.removeItem(TOKEN_KEY), 
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = tokenStore.get();
    const response = await fetch(path, {
        ...options,
        headers: {
            "Content-Type": "application/json", 
            ...(token ? { Authorization: `Bearer ${token}` } : {}), 
            ...options.headers,
        }, 
    });

    if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
}

export const api = {
    register: (username: string, password: string) =>
        request<AuthResponse>("/api/auth/register", {
            method: "POST", 
            body: JSON.stringify({ username, password }),
        }),
    login: (username: string, password: string) =>
        request<AuthResponse>("/api/auth/login", {
            method: "POST", 
            body: JSON.stringify({ username, password }),
        }),
    me: () => request<User>("/api/me"), 

    listTopics: () => request<Topic[]>("/api/topics"), 
    createTopics: (name: string, description: string) => 
        request<Topic>("/api/topics", {
            method: "POST", 
            body: JSON.stringify({ name, description }),
        })
}