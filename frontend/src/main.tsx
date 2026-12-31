import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { AuthProvider } from "./auth/AuthContext.tsx"
import App from './App.tsx'
import { createTheme, CssBaseline, ThemeProvider } from "@mui/material"
import { theme } from "./theme.ts"

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider><App /></AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
    
  </StrictMode>,
)
