
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
  Divider
} from "@mui/material";
import {
  AccountBalanceWallet,
  EmailOutlined,
  LockOutlined,
  Visibility,
  VisibilityOff,
  AutoGraph,
  Security,
  Insights
} from "@mui/icons-material";
import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      await login({ email: email.trim(), password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to log in. Please check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 2, sm: 3 },
        background: "#f3f6fb"
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 1080,
          minHeight: { xs: "auto", md: 640 },
          display: "flex",
          overflow: "hidden",
          borderRadius: 4,
          border: "1px solid #e5eaf1",
          boxShadow: "0 18px 55px rgba(20, 40, 70, 0.08)"
        }}
      >
        {/* Branding panel */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            width: "44%",
            p: 6,
            flexDirection: "column",
            justifyContent: "space-between",
            color: "#fff",
            background:
              "linear-gradient(145deg, #10243b 0%, #173e59 55%, #176b87 100%)"
          }}
        >
          <Box>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2.5,
                bgcolor: "rgba(255,255,255,0.13)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mb: 3
              }}
            >
              <AccountBalanceWallet sx={{ fontSize: 30 }} />
            </Box>

            <Typography variant="h4" fontWeight={750} lineHeight={1.25}>
              FinTrack SMART FINANCE
            </Typography>

            <Typography
              sx={{
                mt: 2,
                color: "#d2e1eb",
                lineHeight: 1.9,
                fontSize: 15
              }}
            >
              A smarter way to understand your spending, manage your budget,
              and make confident financial decisions.
            </Typography>
          </Box>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {[
              {
                icon: <AutoGraph />,
                title: "Track your finances",
                description: "Keep your income and expenses organised."
              },
              {
                icon: <Insights />,
                title: "Discover insights",
                description: "Understand spending patterns with AI."
              },
              {
                icon: <Security />,
                title: "Your account",
                description: "Access your personal finance workspace."
              }
            ].map((item) => (
              <Box key={item.title} sx={{ display: "flex", gap: 2 }}>
                <Box sx={{ color: "#75d6d0", pt: 0.3 }}>
                  {item.icon}
                </Box>
                <Box>
                  <Typography fontWeight={650}>
                    {item.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: "#c2d4df", mt: 0.4 }}
                  >
                    {item.description}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>

          <Typography variant="caption" sx={{ color: "#b8cbd8" }}>
            © 2026 FinTrack SMART FINANCE
          </Typography>
        </Box>

        {/* Login section */}
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: { xs: 3, sm: 5, md: 7 }
          }}
        >
          <Box sx={{ width: "100%", maxWidth: 390 }}>
            <Box sx={{ display: { xs: "block", md: "none" }, mb: 4 }}>
              <AccountBalanceWallet
                sx={{ fontSize: 36, color: "#176b87", mb: 1 }}
              />
              <Typography variant="h5" fontWeight={750} color="#172b4d">
                FinTrack SMART FINANCE
              </Typography>
            </Box>

            <Typography
              variant="h4"
              fontWeight={750}
              color="#172b4d"
              letterSpacing="-0.7px"
            >
              Welcome back
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 1, mb: 3.5 }}>
              Sign in to access your financial dashboard.
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {location.state?.registered && (
              <Alert severity="success" sx={{ mb: 2 }}>
                Account created successfully! Please sign in.
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              <Typography fontWeight={650} fontSize={13.5} sx={{ mb: 1 }}>
                Email address
              </Typography>

              <TextField
                fullWidth
                placeholder="you@example.com"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                sx={{
                  mb: 2.5,
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    bgcolor: "#fff"
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailOutlined color="action" fontSize="small" />
                    </InputAdornment>
                  )
                }}
              />

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mb: 1
                }}
              >
                <Typography fontWeight={650} fontSize={13.5}>
                  Password
                </Typography>
              </Box>

              <TextField
                fullWidth
                placeholder="Enter your password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                sx={{
                  mb: 3,
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    bgcolor: "#fff"
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlined color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <VisibilityOff fontSize="small" />
                        ) : (
                          <Visibility fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                sx={{
                  py: 1.55,
                  borderRadius: 2,
                  textTransform: "none",
                  fontSize: 15.5,
                  fontWeight: 700,
                  bgcolor: "#176b87",
                  boxShadow: "none",
                  "&:hover": {
                    bgcolor: "#12566e",
                    boxShadow: "0 5px 14px rgba(23,107,135,0.2)"
                  }
                }}
              >
                {loading ? (
                  <CircularProgress size={23} color="inherit" />
                ) : (
                  "Sign in"
                )}
              </Button>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Typography
              textAlign="center"
              color="text.secondary"
              fontSize={14}
            >
              Don't have an account?{" "}
              <Link
                to="/register"
                style={{
                  color: "#176b87",
                  fontWeight: 700,
                  textDecoration: "none"
                }}
              >
                Create account
              </Link>
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

export default Login;
