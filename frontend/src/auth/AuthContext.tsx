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

    async function authenticate(mode: "login" | "register", username: string, password: string) {
        const response = await api[mode](username, password);
        tokenStore.set(response.token);
        setUser(response.user);
    }

    function logout() {
        tokenStore.clear();
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value = {{
                user, loading, 
                login: (username, password) => authenticate("login", username, password),
                register: (username, password) => authenticate("register", username, password),
                logout, 
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// This hook belongs with its provider so they share the private context.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}
