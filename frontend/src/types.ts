export type User = {
    id: number;
    username: string;
};

export type AuthResponse = {
    token: string;
    user: User;
};

export type Topic = {
    id: number;
    creator_id: number;
    name: string;
    description: string;
};

export type Post = {
    id: number;
    creator_id: number;
    username: string;
    title: string;
    content: string;
    topics: Topic[];
};

export type Comment = {
    id: number;
    post_id: number;
    creator_id: number;
    username: string;
    content: string;
    created_at: string;
}