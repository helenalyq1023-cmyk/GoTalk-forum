import { useAuth } from "./auth/AuthContext"
import { AuthPage } from "./pages/AuthPage"
import { TopicPage } from "./pages/TopicPage"
import { Box, CircularProgress, Typography } from "@mui/material";

export default function App() {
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
  return (
    <TopicPage />
  );
}

