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
    title: string;
    content: string;
}

export type Topic_post = {
    post_id: number;
    topic_id: number;
}