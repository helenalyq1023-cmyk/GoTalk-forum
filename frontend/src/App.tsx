import { useAuth } from "./auth/AuthContext"
import { AuthPage } from "./pages/AuthPage"
import { TopicList } from "./pages/TopicList"
import { TopicPage } from "./pages/TopicPage";
import { PostPage } from "./pages/PostPage";
import { Box, CircularProgress, Typography } from "@mui/material";
import { Routes, Route } from "react-router-dom"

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
    <Routes>
      <Route path = "/" element = {<TopicList />} />
      <Route path = "/topic/:topicId" element = {<TopicPage />} />
      <Route path = "/post/:postId" element = {<PostPage />} />
    </Routes>
  );
}

