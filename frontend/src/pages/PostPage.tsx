import { useEffect, useState, type FormEvent } from "react";
import { Alert, Box, Button, TextField, Typography, Paper, Container, Chip, Divider, MenuItem, Stack } from "@mui/material";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { Post, Topic, Comment } from "../types";

export function PostPage() {
    const { logout } = useAuth();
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

    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState("");
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [editedComment, setEditedComment] = useState("");
    const [commentSubmitting, setCommentSubmitting] = useState(false);
    const [commentError, setCommentError] = useState("");

    useEffect(() => {
        if (!validPostId) return;

        Promise.all([api.getPost(postId), api.listTopics(), api.listComments(postId)])
            .then(([postData, topicData, commentData]) => {
                setPost(postData);
                setTopics(topicData);
                setTitle(postData.title);
                setContent(postData.content);
                setComments(commentData);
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

    async function submitComment(event: FormEvent) {
        event.preventDefault();
        if(!post || !newComment.trim()) return;
        setCommentError("");
        setCommentSubmitting(true);
        try {
            const created = await api.createComment(post.id, newComment.trim());
            setComments((current) => [...current, created]);
            setNewComment("");
        } catch(reason) {
            setCommentError(reason instanceof Error ? reason.message : "Could not create comment");
        } finally {
            setCommentSubmitting(false);
        }
    }

    function startEditingComment(comment: Comment) {
        setEditingCommentId(comment.id);
        setEditedComment(comment.content);
        setCommentError("");
    }

    async function saveComment(event: FormEvent, commentId: number) {
        event.preventDefault();
        if(!post || !editedComment.trim()) return;
        setCommentError("");
        setCommentSubmitting(true);
        try {
            const updated = await api.updateComment(post.id, commentId, editedComment.trim());
            setComments((current) => current.map((comment) => comment.id === commentId ? updated : comment));
            setEditingCommentId(null);
            setEditedComment("");
        } catch(reason) {
            setCommentError(reason instanceof Error ? reason.message : "Could not update comment");
        } finally {
            setCommentSubmitting(false);
        }
    }

    async function removeComment(commentId: number) {
        if (!post || !window.confirm("Delete this comment?")) return;
        setCommentError("");
        try {
            await api.deleteComment(post.id, commentId);
            setComments((current) => current.filter((comment) => comment.id !== commentId));
        } catch (reason) {
            setCommentError(reason instanceof Error ? reason.message : "could not delete comment");
        }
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

            {error && <Alert severity="error">{error}</Alert>}
            <Paper component= "article" variant = "outlined" sx = {{ p: 3 }}>
                {editing ? (
                    <Stack component="form" onSubmit={submit} spacing = {2}>
                        <TextField
                            label="Post title"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            required
                            fullWidth
                        />
                        <TextField
                            label="Content"
                            value={content}
                            onChange={(event) => setContent(event.target.value)}
                            multiline
                            minRows = {3}
                            fullWidth
                        />
                        <Box sx = {{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                            <Button type="button" onClick={() => setEditing(false)}>Cancel</Button>
                            <Button type="submit" disabled={submitting}>
                                {submitting ? "Saving..." : "Save"}
                            </Button>
                        </Box>
                    </Stack>
                ) : (
                    <>
                        <Typography variant="h1" sx = {{ fontSize: {xs: "1.7rem", sm: "2.3rem"}}}>{post.title}</Typography>
                        <Typography sx = {{mt: 2, whiteSpace: "pre-wrap"}}>{post.content}</Typography>
                    </>
                )}
                <Box sx = {{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
                    {post.topics.map((topic) => (
                        <Chip 
                            key = {topic.id}
                            label = {
                                <Link to = {`/topic/${topic.id}`} style = {{color: "inherit", textDecoration: "none"}}>{topic.name}</Link>}
                            clickable
                            size = "small"
                            variant = "outlined"
                            onDelete = {isOwner ? () => removeTopic(topic) : undefined}
                            sx = {{ bgcolor: "grey.200", color: "text.primary", "&:hover" : { bgcolor: "grey.300" }}}/>
                    ))}
                </Box>

                {isOwner && (
                    <>
                        <Divider sx = {{ my: 2 }} />
                        {availableTopics.length > 0 && (
                            <Box sx = {{ display: "flex", gap: 1, mb: 2 }}>
                                <TextField select label = "Add a topic" size = "small" value = {topicToAdd} onChange = {(event) => setTopicToAdd(event.target.value)} sx = {{ width: 220 }}>
                                    {availableTopics.map((topic) => (
                                        <MenuItem value = {String(topic.id)} key = {topic.id}>{topic.name}</MenuItem>
                                    ))}
                                </TextField>
                                <Button type="button" onClick={addTopic} disabled={!topicToAdd}>
                                    Add topic
                                </Button>
                            </Box>
                        )}
                        {!editing && (
                            <Box sx = {{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                                <Button type="button" onClick={() => setEditing(true)}>Edit post</Button>
                                <Button type="button" color="error" onClick={deletePost}>Delete post</Button>
                            </Box>
                        )}
                    </>
                )}
            </Paper>

            <Box component="section">
                <Typography variant="h2" sx = {{ fontSize: "1.3rem", mb: 2 }}>Comments ({comments.length})</Typography>
                {commentError && <Alert severity = "error" sx = {{ mb: 2 }}>{commentError}</Alert>}
                <Stack component = "form" onSubmit={submitComment} spacing = {1} sx = {{ mb: 3 }}>
                    <TextField 
                        label = "Write a comment"
                        value = {newComment}
                        onChange={(event) => setNewComment(event.target.value)}
                        multiline
                        minRows={3}
                        fullWidth
                        required
                    />
                    <Button type = "submit" variant = "contained" disableElevation disabled = {commentSubmitting || !newComment.trim()} sx = {{ alignSelf: "flex-end" }}>
                        {commentSubmitting ? "Posting..." : "Post comment"}
                    </Button>
                </Stack>

                <Stack spacing={2}>
                    {comments.length === 0 && <Typography>No comments yet</Typography>}

                    {comments.map((comment) => (
                        <Paper component="article" key = {comment.id} sx = {{ p:2, mb: 2 }}>
                            <Typography sx = {{fontWeight: "bold"}}>
                                {comment.username}
                            </Typography>
                            {editingCommentId === comment.id ? (
                                <Box component="form" onSubmit={(event) => saveComment(event, comment.id)}>
                                    <TextField 
                                        label = "Edit comment"
                                        value = {editedComment}
                                        onChange={(event) => setEditedComment(event.target.value)}
                                        multiline
                                        required
                                    />
                                    <Button type = "submit" disabled = {commentSubmitting || !editedComment.trim()}>
                                        Save
                                    </Button>
                                    <Button type = "button" onClick = {() => setEditingCommentId(null)} disabled = {commentSubmitting}>
                                        Cancel
                                    </Button>
                                </Box>
                            ) : (
                                <Typography sx = {{whiteSpace: "pre-wrap"}}>
                                    {comment.content}
                                </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary">
                                {new Date(comment.created_at).toLocaleString()}
                            </Typography>

                            {user?.id === comment.creator_id && editingCommentId !== comment.id && (
                                <Box>
                                    <Button type = "button" onClick={() =>startEditingComment(comment)}>
                                        Edit 
                                    </Button>
                                    <Button type = "button" color= "error" onClick={() => removeComment(comment.id)}>
                                        Delete
                                    </Button>
                                </Box>
                            )}
                        </Paper>
                    ))}
                </Stack>
                
            </Box>
        </Container>
    );
}
