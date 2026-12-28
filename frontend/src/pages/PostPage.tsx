import { useEffect, useState, type FormEvent } from "react";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { Post, Topic } from "../types";

export function PostPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { postId: postIdParameter } = useParams<{ postId: string }>();
    const postId = Number(postIdParameter);
    const validPostId = Number.isInteger(postId) && postId > 0;

    const [post, setPost] = useState<Post | null>(null);
    const [topics, setTopics] = useState<Topic[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [editing, setEditing] = useState(false);
    const [topicToAdd, setTopicToAdd] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!validPostId) return;

        Promise.all([api.getPost(postId), api.listTopics()])
            .then(([postData, topicData]) => {
                setPost(postData);
                setTopics(topicData);
                setTitle(postData.title);
                setContent(postData.content);
            })
            .catch((reason) => {
                setError(reason instanceof Error ? reason.message : "Could not load post");
            });
    }, [postId, validPostId]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!post) return;

        setError("");
        setSubmitting(true);
        try {
            const updatedPost = await api.updatePost(post.id, title, content);
            setPost(updatedPost);
            setEditing(false);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not update post");
        } finally {
            setSubmitting(false);
        }
    }

    async function addTopic() {
        if (!post || !topicToAdd) return;

        setError("");
        try {
            const updatedPost = await api.addPostTopic(post.id, Number(topicToAdd));
            setPost(updatedPost);
            setTopicToAdd("");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not add topic");
        }
    }

    async function removeTopic(topic: Topic) {
        if (!post) return;

        setError("");
        try {
            const updatedPost = await api.removePostTopic(post.id, topic.id);
            setPost(updatedPost);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not remove topic");
        }
    }

    async function deletePost() {
        if (!post || !window.confirm(`Delete post "${post.title}"?`)) return;

        setError("");
        try {
            await api.deletePost(post.id);
            navigate("/");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not delete post");
        }
    }

    if (!validPostId) return <Alert severity="error">Invalid post ID</Alert>;
    if (error && !post) return <Alert severity="error">{error}</Alert>;
    if (!post) return <Typography>Loading post...</Typography>;

    const isOwner = user?.id === post.creator_id;
    const availableTopics = topics.filter(
        (topic) => !post.topics.some((postTopic) => postTopic.id === topic.id)
    );

    return (
        <Box component="main">
            <Button component={Link} to="/">Back to topics</Button>

            {error && <Alert severity="error">{error}</Alert>}

            {editing ? (
                <Box component="form" onSubmit={submit}>
                    <TextField
                        label="Post title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        required
                    />
                    <TextField
                        label="Content"
                        value={content}
                        onChange={(event) => setContent(event.target.value)}
                        multiline
                    />
                    <Button type="submit" disabled={submitting}>
                        {submitting ? "Saving..." : "Save"}
                    </Button>
                    <Button type="button" onClick={() => setEditing(false)}>Cancel</Button>
                </Box>
            ) : (
                <>
                    <Typography variant="h1">{post.title}</Typography>
                    <Typography>{post.content}</Typography>
                </>
            )}

            <Box component="section">
                <Typography variant="h2">Topics</Typography>
                {post.topics.map((topic) => (
                    <Box component="span" key={topic.id}>
                        <Button component={Link} to={`/topic/${topic.id}`}>
                            {topic.name}
                        </Button>
                        {isOwner && (
                            <Button type="button" onClick={() => removeTopic(topic)}>
                                Remove
                            </Button>
                        )}
                    </Box>
                ))}

                {isOwner && availableTopics.length > 0 && (
                    <Box>
                        <select value={topicToAdd} onChange={(event) => setTopicToAdd(event.target.value)}>
                            <option value="">Select a topic</option>
                            {availableTopics.map((topic) => (
                                <option value={topic.id} key={topic.id}>{topic.name}</option>
                            ))}
                        </select>
                        <Button type="button" onClick={addTopic} disabled={!topicToAdd}>
                            Add topic
                        </Button>
                    </Box>
                )}
            </Box>

            {isOwner && !editing && (
                <Box>
                    <Button type="button" onClick={() => setEditing(true)}>Edit post</Button>
                    <Button type="button" color="error" onClick={deletePost}>Delete post</Button>
                </Box>
            )}

            <Box component="section">
                <Typography variant="h2">Comments</Typography>
                <Typography>Comments will be added here later.</Typography>
            </Box>
        </Box>
    );
}
