import { createTheme } from "@mui/material";

export const theme = createTheme({
    palette: {
        primary: { 
            main: "#a84400",
            contrastText: "#ffffff", 
        },
        background: {
            default: "#fff7f3", 
            paper: "rgba(255, 255, 255, 0.72)", 
        }, 
        text: {
            primary: "#202020",
            secondary: "#667068", 
        }, 
    },
    typography: {
        fontFamily: "Inter, sans-serif", 
        h1: { fontSize: "2.3rem", fontWeight: 700 }, 
        h2: { fontWeight: 700, fontSize: "1.5rem" }, 
        h3: { fontWeight: 700, fontSize: "1.2rem" }, 
        button: { fontWeight: 700, textTransform: "none" }, 
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: { borderRadius: 8 }
            }, 
        },
        MuiPaper: {
            styleOverrides: {
                root: { borderRadius: 12 }
            }, 
        }
    }
})