import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import type { Post } from "../types";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Box, Button, TextField, Typography, Alert, Paper, Container, Stack, Chip } from "@mui/material"

export function TopicPage() {
    const { logout } = useAuth();
    const { topicId: topicIdParameter } = useParams<{ topicId: string }>();     // useParams reads direct parameters from current React Router URL
    const topicId = Number(topicIdParameter);
    const validTopicId = Number.isInteger(topicId) && topicId > 0;
    const [topicName, setTopicName] = useState("");

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [posts, setPosts] = useState<Post[]>([]);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!validTopicId) {
            return;
        }
        setTopicName("");
        Promise.all([api.listPosts(topicId), api.listTopics()])
            .then(([postData, topics]) => {
                const topic = topics.find((item) => item.id === topicId);
                if (!topic) throw new Error("Topic not found");
                setPosts(postData);
                setTopicName(topic.name);
            })
            .catch((reason) => {
                setError(reason instanceof Error ? reason.message : "Could not load topic")
            });
    }, [topicId, validTopicId]);

    async function submit(event: FormEvent) {   // FormEvent tells .ts event is a react form event and has access to functions like preventDefault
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
        <Container 
            component = "main" 
            maxWidth = "md" 
            sx = {{ py: 3, display: "flex", flexDirection: "column", gap: 3 }}>
            <Box sx = {{ display: "flex", justifyContent: "space-between" }}>
                <Button component = {Link} to = "/" sx = {{ alignSelf: "flex-start"}}>
                    ← Back to topics
                </Button>
                <Button type = "button" onClick={logout} sx = {{ alignSelf: "flex-start"}}>
                    Log out
                </Button>
            </Box>
            
            <Typography variant="h1" sx = {{ fontSize: {xs: "2rem", sm: "2.5rem"} }}>
                {topicName || "Loading topic..."}
            </Typography>

            <Paper component = "form" onSubmit={submit} variant="outlined" sx = {{ p: 3 }}>
                <Stack spacing = {2}>
                    <Typography variant = "h2" sx = {{ mb: 2 }}>
                        Create a post
                    </Typography>
                    {
                        error && (<Alert severity = "error">{error}</Alert>)
                    }
                    <Stack direction = {{ xs: "column", sm: "row" }} spacing = {2} sx = {{ alignItems: { sm: "flex-start" }}}>
                        <TextField 
                            label = "Post title"
                            value = {title}
                            onChange = {(event) => setTitle(event.target.value)}
                            required
                            fullWidth
                        />
                        <TextField 
                            label = "Content"
                            value = {content}
                            onChange = {(event) => setContent(event.target.value)}
                            multiline
                            minRows={3}
                            fullWidth
                        />
                        <Button type = "submit" disabled = {submitting}>
                            {submitting ? "Creating..." : "Create post"}
                        </Button>
                    </Stack>
                </Stack>
            </Paper>
            <Box component = "section">
                <Typography variant = "h2" sx = {{ mb: 2 }}>
                    Existing posts under the topic
                </Typography>
                {
                    posts.length === 0 ? 
                        (<Typography sx = {{ color: "text.secondary" }}>No posts yet</Typography>) : 
                        <Stack spacing = {2}>
                            {(posts.map((post) => (
                                <Link to={`/post/${post.id}`} style = {{ color: "inherit", textDecoration: "none" }}>
                                    <Paper component = "article" key = {post.id} sx = {{ p: 3 }} variant = "outlined">
                                        
                                        <Typography variant = "h3" sx = {{ fontSize: "1.1rem", "&:hover": { color: "primary.main" }}}>
                                            {post.title}
                                        </Typography>

                                        <Typography variant = "body2" color = "text.secondary" sx = {{ mt: 0.5 }}>
                                                Posted by {post.username}
                                        </Typography>
                                        
                                        {post.content && (
                                            <Typography color = "text.secondary" sx = {{mt: 1.5}}>
                                                {post.content}
                                            </Typography>
                                        )}
                                        <Box sx = {{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
                                            {post.topics.map((topic) => (
                                                <Chip
                                                    component = {Link}
                                                    to = {`/topic/${topic.id}`}
                                                    label = {topic.name}
                                                    size = "small"
                                                    variant = "outlined"
                                                    clickable />
                                                // <Button component={Link} to={`/topic/${topic.id}`} key={topic.id}>
                                                //     {topic.name}
                                                // </Button>
                                            ))}
                                        </Box>
                                    </Paper>
                                </Link>
                            )))}
                        </Stack>
                }
            </Box>
        </Container>
    )
}
