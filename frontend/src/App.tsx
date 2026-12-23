import { useAuth } from "./auth/AuthContext"
import { AuthPage } from "./pages/AuthPage"
import { Box, Button, CircularProgress, Typography } from "@mui/material";

function App() {
  const { user, loading, logout } = useAuth();
  if (loading) {
    return (
      <Box component = "main">
        <Box>
          <CircularProgress size = {24}/>
          <Typography>Loading</Typography>
        </Box>
      </Box>
    );
  }
  if (!user) return <AuthPage />;
  return (
    <Box component="main" sx={{ display: "grid", placeContent: "center", gap: 2, minHeight: "100vh" }}>
      <Typography>Building</Typography>
      <Button variant="contained" onClick={logout}>Log out</Button>
    </Box>
  );
}

export default App
