import { useAuth } from "./auth/AuthContext"
import { AuthPage } from "./pages/AuthPage"
import { Box, CircularProgress, Typography } from "@mui/material";

function App() {
  const { user, loading } = useAuth();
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
  return <Typography>Building</Typography>;
}

export default App
