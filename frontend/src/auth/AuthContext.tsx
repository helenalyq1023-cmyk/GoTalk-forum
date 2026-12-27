// provides one shared authentication state to the entire React application
import { createContext, useContext, useEffect, type ReactNode, useState } from "react";
import { tokenStore, api } from "../api/client";
import type { User } from "../types";

type AuthContextValue = {
    user: User | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (username: string, password: string) => Promise<void>;
    logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

    useEffect(() => {
        if (!tokenStore.get()) return; 
        api.me()
            .then(setUser)
            .catch(() => tokenStore.clear())
            .finally(() => setLoading(false));
    }, []);

    async function login(username: string, password: string) {
        const response = await api.login(username, password);
        tokenStore.set(response.token);
        setUser(response.user);
    }

    async function register(username: string, password: string) {
        await api.register(username, password);
    }

    function logout() {
        tokenStore.clear();
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value = {{
                user, loading, 
                login,
                register,
                logout, 
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const context = useContext(AuthContext);    // useContext asks React to find the closest AuthContext.Provider above it and return the value
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}
