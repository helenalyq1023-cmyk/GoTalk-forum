import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import type { Post } from "../types";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Box, Button, TextField, Typography, Alert, Paper } from "@mui/material"

export function TopicPage() {
    const { logout } = useAuth();
    const { topicId: topicIdParameter } = useParams<{ topicId: string }>();
    const topicId = Number(topicIdParameter);
    const validTopicId = Number.isInteger(topicId) && topicId > 0;

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [posts, setPosts] = useState<Post[]>([]);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!validTopicId) {
            return;
        }
        api.listPosts(topicId)
            .then(setPosts)
            .catch((reason) => {
                setError(reason instanceof Error ? reason.message : "Could not load posts", );
            });
    }, [topicId, validTopicId]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if(!validTopicId) {
            setError("Invalid topic ID");
            return;
        }
        setError("");
        setSubmitting(true);

        try {
            const post = await api.createPost(
                topicId, title, content
            );
            setPosts((currentPosts) => [post, ...currentPosts]);
            setTitle("");
            setContent("");
        } catch (reason) {
            setError(
                reason instanceof Error ? reason.message : "Could not create post", 
            );
        } finally {
            setSubmitting(false);
        }
    }

    if(!validTopicId) {
        return (
            <Alert severity="error">
                Invalid topic ID
            </Alert>
        );
    }
    return (
        <Box component = "main">
            <Button component = {Link} to = "/">
                Back to topics
            </Button>
            <Button type = "button" onClick={logout}>
                Log out
            </Button>
            <Typography variant="h1">
                Topic {topicId}
            </Typography>

            <Box component = "form" onSubmit={submit}>
                <Typography variant = "h2">
                    Create a post
                </Typography>
                {
                    error && (<Alert severity = "error">{error}</Alert>)
                }
                <TextField 
                    label = "Post title"
                    value = {title}
                    onChange = {(event) => setTitle(event.target.value)}
                    required
                />
                <TextField 
                    label = "Content"
                    value = {content}
                    onChange = {(event) => setContent(event.target.value)}
                    multiline
                />
                <Button type = "submit" disabled = {submitting}>
                    {submitting ? "Creating..." : "Create post"}
                </Button>
            </Box>
            <Box component = "section">
                <Typography variant = "h2">
                    Existing posts under the topic
                </Typography>
                {
                    posts.length === 0 ? 
                        (<Typography>No posts yet</Typography>) : 
                        (posts.map((post) => (
                            <Paper component = "article" key = {post.id}>
                                <Typography variant="h3">
                                    {post.title}
                                </Typography>
                                {post.content && (
                                    <Typography>
                                        {post.content}
                                    </Typography>
                                )}
                            </Paper>
                        )))
                }
            </Box>
        </Box>
    )
}
