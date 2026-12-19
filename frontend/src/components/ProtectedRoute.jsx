
import { Box, CircularProgress, Typography } from "@mui/material";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          background: "#f5f7fb",
          gap: 2
        }}
      >
        <CircularProgress sx={{ color: "#0d9488" }} />
        <Typography fontSize={13} color="#64748b" fontWeight={500}>
          Loading your financial workspace...
        </Typography>
      </Box>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default ProtectedRoute;
