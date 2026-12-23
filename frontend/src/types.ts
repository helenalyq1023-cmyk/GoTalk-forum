export type User = {
    id: number;
    username: string;
};

export type AuthResponse = {
    token: string;
    user: User;
};