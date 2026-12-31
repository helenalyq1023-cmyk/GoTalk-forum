import type { Topic, AuthResponse, User, Post, Comment } from "../types";

const TOKEN_KEY = "planner-token"

export const tokenStore = {     // tokenStore manages JWT in the browser's localStorage
    get: () => localStorage.getItem(TOKEN_KEY), 
    set: (token: string) => localStorage.setItem(TOKEN_KEY, token), 
    clear: () => localStorage.removeItem(TOKEN_KEY), 
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {    // Reusable function that sends a HTTP request and returns a promise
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
    createTopic: (name: string, description: string) => 
        request<Topic>("/api/topics", {
            method: "POST", 
            body: JSON.stringify({ name, description }),
        }),
    updateTopic: (topic_id: number, name: string, description: string) =>
        request<Topic>(`/api/topics/${topic_id}`, {
            method: "PATCH",
            body: JSON.stringify({ name, description }),
        }),
    deleteTopic: (topic_id: number) =>
        request<void>(`/api/topics/${topic_id}`, {
            method: "DELETE",
        }),
    
    listPosts: (topic_id: number) => request<Post[]>(`/api/topics/${topic_id}/posts`), 
    createPost: (topic_id: number, title: string, content: string) => 
        request<Post>(`/api/topics/${topic_id}/posts`, {
            method: "POST", 
            body: JSON.stringify({ title, content }), 
        }),
    getPost: (post_id: number) => request<Post>(`/api/posts/${post_id}`),
    updatePost: (post_id: number, title: string, content: string) =>
        request<Post>(`/api/posts/${post_id}`, {
            method: "PATCH",
            body: JSON.stringify({ title, content }),
        }),
    deletePost: (post_id: number) =>
        request<void>(`/api/posts/${post_id}`, {
            method: "DELETE",
        }),
    addPostTopic: (post_id: number, topic_id: number) =>
        request<Post>(`/api/posts/${post_id}/topics/${topic_id}`, {
            method: "POST",
        }),
    removePostTopic: (post_id: number, topic_id: number) =>
        request<Post>(`/api/posts/${post_id}/topics/${topic_id}`, {
            method: "DELETE",
        }),
    
    listComments: (post_id: number) => request<Comment[]>(`/api/posts/${post_id}/comments`),
    createComment: (post_id: number, content: string) => 
        request<Comment>(`/api/posts/${post_id}/comments`, {
            method: "POST", 
            body: JSON.stringify({ content })
        }),
    updateComment: (post_id: number, comment_id: number, content: string) =>
        request<Comment>(`/api/posts/${post_id}/comments/${comment_id}`, {
            method: "PATCH", 
            body: JSON.stringify({ content })
        }), 
    deleteComment: (post_id: number, comment_id: number) => 
        request<void>(`/api/posts/${post_id}/comments/${comment_id}`, {
            method: "DELETE"
        })
}

