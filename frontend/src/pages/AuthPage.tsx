import { useState, type FormEvent } from "react";
import { Alert, Box, Button, Paper, TextField, Typography } from "@mui/material"
import { useAuth } from "../auth/AuthContext";

export function AuthPage() {
    const { login, register } = useAuth();
    const [mode, setMode] = useState<"login" | "register">("login");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function submit(event: FormEvent) {
        event.preventDefault();
        setError("");
        setSuccess("");
        try {
            if (mode === "login") {
                await login(username, password);
                return;
            }

            await register(username, password);
            setMode("login");
            setPassword("");
            setSuccess("Account created successfully. Log in to continue.");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Something went wrong");
        }
    }

    function switchMode() {
        setMode(mode === "login" ? "register" : "login");
        setError("");
        setSuccess("");
    }

    return (
        <Box component = "main" sx = {{ minHeight: "100vh", display: "grid", gridTemplateColumns: {xs: "1fr", md: "1.2fr .8fr"}, gap: "5vw", alignItems: "center", maxWidth: 1100, p: 2, mx: "auto"}}>
            <Box component = "section">
                <Typography>Welcome to goTalk!</Typography>
                <Typography>Exchange ideas with the world</Typography>
            </Box>
            <Paper component = "form" onSubmit = {submit}>
                <Typography>{mode === "login" ? "Welcome back" : "Create an account"}</Typography>
                {success && <Alert severity = "success">{success}</Alert>}
                {error && <Alert severity = "error">{error}</Alert>}
                <TextField label = "Username" value = {username} onChange = {(event) => setUsername(event.target.value)} slotProps = {{ htmlInput: { minLength: 3, maxLength: 30}}} required />
                <TextField label = "Password" type = "password" value = {password} onChange = {(event) => setPassword(event.target.value)} slotProps = {{htmlInput: {minLength: 8}}} required />
                <Button type = "submit">{mode === "login" ? "Log in" : "Register"}</Button>
                <Button variant = "text" type = "button" onClick = {switchMode}>
                    {mode === "login" ? "Need an account? Register" : "Already registered? Log in"}
                </Button>
            </Paper>
        </Box>
    )
}
