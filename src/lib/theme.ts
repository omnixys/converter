"use client";

import { createTheme } from "@mui/material/styles";

export const appTheme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#03050A",
      paper: "rgba(8, 13, 24, 0.72)",
    },
    primary: {
      main: "#72D7FF",
      light: "#A7E9FF",
      dark: "#1689BE",
      contrastText: "#020611",
    },
    secondary: {
      main: "#C9F26A",
      light: "#E5FF9F",
      dark: "#72952C",
      contrastText: "#020611",
    },
    success: {
      main: "#8AFFD2",
    },
    error: {
      main: "#FF6B8A",
    },
    text: {
      primary: "#F7FAFF",
      secondary: "rgba(224, 235, 255, 0.68)",
    },
    divider: "rgba(167, 233, 255, 0.14)",
  },
  typography: {
    fontFamily:
      "var(--font-inter), Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    h1: {
      fontSize: "clamp(3.8rem, 9vw, 9.8rem)",
      lineHeight: 0.86,
      fontWeight: 800,
      letterSpacing: 0,
    },
    h2: {
      fontSize: "clamp(2.4rem, 5vw, 5.6rem)",
      lineHeight: 0.92,
      fontWeight: 760,
      letterSpacing: 0,
    },
    h3: {
      fontSize: "clamp(1.7rem, 3vw, 3rem)",
      lineHeight: 1,
      fontWeight: 720,
      letterSpacing: 0,
    },
    button: {
      textTransform: "none",
      fontWeight: 720,
      letterSpacing: 0,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarColor: "rgba(114, 215, 255, 0.48) rgba(255, 255, 255, 0.04)",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          minHeight: 44,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
    MuiSlider: {
      styleOverrides: {
        rail: {
          opacity: 0.22,
        },
        thumb: {
          boxShadow: "0 0 24px rgba(114, 215, 255, 0.72)",
        },
      },
    },
  },
});
