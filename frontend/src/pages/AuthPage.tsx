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
        <Box 
            component = "main" 
            sx = {{ minHeight: "100vh", 
                    display: "grid", 
                    gridTemplateColumns: {xs: "1fr", md: "1.2fr 0.8fr"}, 
                    alignContent: "center", 
                    alignItems: "center", 
                    maxWidth: 1100, 
                    p: 3, 
                    mx: "auto", 
                    boxSizing: "border-box", 
                    gap: { xs: 4, md: 8 }}}
        >
            <Box component = "section" sx = {{ textAlign: { xs: "center", md: "left" } }}>
                <Typography variant = "h1" sx = {{ fontSize: { xs: "2.3rem", md: "3rem" }}}>
                    Welcome to goTalk!
                </Typography>
                <Typography sx = {{ mt: 2, color: "text.secondary", fontSize: "1.1rem" }}>
                    Exchange ideas with the world
                </Typography>
            </Box>

            <Paper 
                component = "form" 
                onSubmit = {submit}
                variant = "outlined"
                sx = {{
                    display: "flex", 
                    flexDirection: "column", 
                    gap: 2,
                    p: {xs: 3, sm: 4},
                    width: "100%",
                    maxWidth: 400, 
                    boxSizing: "border-box",
                    justifySelf: "center"
                }}>
                <Typography variant="h2" sx = {{ fontSize: "1.5rem" }}>
                    {mode === "login" ? "Welcome back" : "Create an account"}
                </Typography>

                {success && <Alert severity = "success">{success}</Alert>}
                {error && <Alert severity = "error">{error}</Alert>}

                <TextField label = "Username" value = {username} onChange = {(event) => setUsername(event.target.value)} slotProps = {{ htmlInput: { minLength: 3, maxLength: 30}}} required />
                <TextField label = "Password" type = "password" value = {password} onChange = {(event) => setPassword(event.target.value)} slotProps = {{htmlInput: {minLength: 8}}} required />
                <Button type = "submit" variant = "contained" size = "large">
                    {mode === "login" ? "Log in" : "Register"}
                </Button>
                <Button variant = "text" type = "button" onClick = {switchMode}>
                    {mode === "login" ? "Need an account? Register" : "Already registered? Log in"}
                </Button>
            </Paper>
        </Box>
    )
}
