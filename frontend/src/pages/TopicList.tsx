import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom"
import { Box, Button, TextField, Typography, Alert, Paper } from "@mui/material"
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { Topic } from "../types";

export function TopicList() {
    const { user, logout } = useAuth();

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [topics, setTopics] = useState<Topic[]>([]);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [editingTopicId, setEditingTopicId] = useState<number | null>(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editSubmitting, setEditSubmitting] = useState(false);

    useEffect(() => {
        api.listTopics()
            .then(setTopics)
            .catch((reason) => {
                setError(reason instanceof Error ? reason.message : "Could not load topics", );
            });
    }, []);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            const topic = await api.createTopic(name, description);
            setTopics((currentTopics) => [
                topic, 
                ...currentTopics,
            ]);
            setName("");
            setDescription("");
        } catch (reason) {
            setError(
                reason instanceof Error ? reason.message : "Could not create topic", 
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function startEditingTopic(topic: Topic) {
        setEditingTopicId(topic.id);
        setEditName(topic.name);
        setEditDescription(topic.description);
        setError("");
    }
    async function cancelEditingTopic() {
        setEditingTopicId(null);
        setEditName("");
        setEditDescription("");
    }
    async function submitTopicEdit(event: FormEvent, topicId: number) {
        event.preventDefault();
        const trimmedName = editName.trim();
        if (!trimmedName) {
            setError("Topic name is required")
            return ;
        }
        setError("");
        setEditSubmitting(true);

        try {
            const updatedTopic = await api.updateTopic(
                topicId, trimmedName, editDescription.trim()
            );
            setTopics((currTopics) => 
                currTopics.map((currTopic) =>
                    currTopic.id === updatedTopic.id ? updatedTopic : currTopic,));
            cancelEditingTopic();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not update topic");
        } finally {
            setEditSubmitting(false);
        }
    }

    async function deleteTopic(topic: Topic) {
        if (!window.confirm(`Delete topic "${topic.name}"?`)) return;

        setError("");
        try {
            await api.deleteTopic(topic.id);
            setTopics((currentTopics) =>
                currentTopics.filter((currentTopic) => currentTopic.id !== topic.id)
            );
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not delete topic");
        }
    }

    return (
        <Box component = "main">
            <Typography variant = "h1">Topics</Typography>
            <Button type = "button" onClick={logout}>
                Log out
            </Button>
            <Box component = "form" onSubmit={submit}>
                <Typography variant = "h2">
                    Create a topic
                </Typography>
                {
                    error && (<Alert severity="error">{error}</Alert>)
                }
                <TextField
                    label = "Topic name"
                    value = {name}
                    onChange = {(event) => setName(event.target.value)}
                    required
                />
                <TextField 
                    label = "Description"
                    value = {description}
                    onChange = {(event) => setDescription(event.target.value)}
                    multiline
                />
                <Button type = "submit" disabled = {submitting}>
                    {submitting ? "Creating..." : "Create topic"}
                </Button>
            </Box>
            <Box component = "section">
                <Typography variant = "h2">
                    Existing topics
                </Typography>
                {
                    topics.length === 0 ? 
                        (<Typography>No topics yet</Typography>) : 
                        (topics.map((topic) => (
                            <Paper component = "article" key = {topic.id}>
                                <Link to={`/topic/${topic.id}`}>
                                    <Typography variant = "h3">
                                        {topic.name}
                                    </Typography>
                                </Link>

                                {topic.description && (
                                    <Typography>
                                        {topic.description}
                                    </Typography>
                                )}

                                {user?.id === topic.creator_id && (
                                    <Box>
                                        <Button type = "button" onClick={() => startEditingTopic(topic)}>
                                            Edit
                                        </Button>
                                        <Button type = "button" color = "error" onClick={() => deleteTopic(topic)}>
                                            Delete
                                        </Button>
                                    </Box>
                                )}
                                {
                                    editingTopicId === topic.id && (
                                        <Box component = "form" onSubmit={(event) => submitTopicEdit(event, topic.id)}>
                                            <Typography variant = "h3">Modify topic</Typography>
                                            <TextField label = "Topic name" value = {editName} onChange = {(event) => setEditName(event.target.value)} required />
                                            <TextField label = "Topic description" value = {editDescription} onChange={(event) => setEditDescription(event.target.value)} multiline />
                                            <Button type = "submit" disabled = {editSubmitting}>
                                                {editSubmitting ? "Updating..." : "Submit"}
                                            </Button>
                                            <Button type = "button" onClick={cancelEditingTopic} disabled = {editSubmitting}>Cancel</Button>
                                        </Box>
                                    )
                                }
                            </Paper>
                        )))
                }
            </Box>
        </Box>
    )
}
