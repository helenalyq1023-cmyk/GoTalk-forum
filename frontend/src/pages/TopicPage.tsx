import { useState, useEffect, type FormEvent } from "react";
import { Box, Button, TextField, Typography, Alert } from "@mui/material"
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { Topic } from "../types";

export function TopicPage() {
    const { logout } = useAuth();

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [topics, setTopics] = useState<Topic[]>([]);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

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
            const topic = await api.createTopics(name, description);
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
                    onChange={(event) => setDescription(event.target.value)}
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
                            <Box component = "article" key = {topic.id}>
                                <Typography variant = "h3">
                                    {topic.name}
                                </Typography>

                                {topic.description && (
                                    <Typography>
                                        {topic.description}
                                    </Typography>
                                )}
                            </Box>
                        )))
                }
            </Box>
        </Box>
    )
}
// - State for the topic name.
// - State for the optional description.
// - State for the topic list.
// - State for errors and submission status.
// - A form for creating topics.
// - A list displaying existing topics.
// - A useEffect that loads topics when the page opens.
// - A submit function that calls api.createTopic().
// - The existing logout button, if you still want it on this page.