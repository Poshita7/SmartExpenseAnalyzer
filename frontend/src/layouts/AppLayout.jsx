
import { useState } from "react";
import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  IconButton,
  Divider,
  useMediaQuery,
  Avatar,
  Tooltip
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import {
  AccountBalanceWallet,
  Dashboard,
  ReceiptLong,
  Savings,
  TrendingUp,
  History,
  Logout,
  Menu,
  Close
} from "@mui/icons-material";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const drawerWidth = 260;

const navigationItems = [
  { label: "Dashboard", path: "/dashboard", icon: <Dashboard /> },
  { label: "Transactions", path: "/transactions", icon: <ReceiptLong /> },
  { label: "Budgets", path: "/budgets", icon: <Savings /> },
  { label: "Wealth Planner", path: "/wealth-planner", icon: <TrendingUp /> },
  { label: "Analysis History", path: "/history", icon: <History /> }
];

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const currentPage =
    navigationItems.find((item) => item.path === location.pathname)?.label ||
    "Dashboard";

  const displayName = user?.name || "My Account";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const sidebar = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#101f35",
        color: "#fff"
      }}
    >
      <Box sx={{ px: 3, py: 3.2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 43,
              height: 43,
              borderRadius: "13px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #14b8a6, #0d9488)",
              boxShadow: "0 5px 15px rgba(20,184,166,0.22)"
            }}
          >
            <AccountBalanceWallet sx={{ fontSize: 24, color: "#fff" }} />
          </Box>

          <Box>
            <Typography fontWeight={750} fontSize={17} letterSpacing={-0.4}>
              FinTrack
            </Typography>
            <Typography
              fontSize={10}
              color="#8fa6bd"
              letterSpacing={1.8}
              fontWeight={700}
            >
              SMART FINANCE
            </Typography>
          </Box>

          {!isDesktop && (
            <Box sx={{ flexGrow: 1, textAlign: "right" }}>
              <IconButton
                onClick={() => setMobileOpen(false)}
                sx={{ color: "#b9c8d8" }}
              >
                <Close />
              </IconButton>
            </Box>
          )}
        </Box>
      </Box>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />

      <Typography
        sx={{
          px: 3,
          pt: 3.5,
          pb: 1.5,
          fontSize: 10,
          color: "#71869e",
          fontWeight: 800,
          letterSpacing: 1.6
        }}
      >
        WORKSPACE
      </Typography>

      <List sx={{ px: 1.5, py: 0 }}>
        {navigationItems.map((item) => (
          <ListItemButton
            key={item.path}
            component={NavLink}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            sx={{
              minHeight: 47,
              px: 2,
              mb: 0.7,
              borderRadius: "10px",
              color: "#aabbd0",
              transition: "all 0.2s ease",
              "& .MuiListItemIcon-root": {
                color: "inherit",
                minWidth: 39
              },
              "& .MuiSvgIcon-root": {
                fontSize: 20
              },
              "&.active": {
                color: "#fff",
                background: "linear-gradient(90deg, #087f80, #0d686f)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                "& .MuiListItemIcon-root": {
                  color: "#5eead4"
                }
              },
              "&:hover:not(.active)": {
                background: "rgba(255,255,255,0.06)",
                color: "#fff"
              }
            }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText
              primary={item.label}
              slotProps={{
                primary: {
                  sx: {
                    fontSize: 13.5,
                    fontWeight: 600
                  }
                }
              }}
            />
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      <Box sx={{ px: 2, pb: 2 }}>
        <Box
          sx={{
            p: 1.8,
            mb: 2,
            borderRadius: "12px",
            background: "rgba(255,255,255,0.045)",
            border: "1px solid rgba(255,255,255,0.07)"
          }}
        >
          <Typography fontSize={11} color="#8fa6bd" fontWeight={600}>
            YOUR FINANCES
          </Typography>
          <Typography fontSize={12} color="#d5e2ed" sx={{ mt: 0.7 }}>
            Manage spending and make smarter financial decisions.
          </Typography>
        </Box>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.08)", mb: 2 }} />

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, px: 0.5 }}>
          <Avatar
            sx={{
              width: 37,
              height: 37,
              bgcolor: "#176b70",
              color: "#a7f3e8",
              fontSize: 13,
              fontWeight: 700
            }}
          >
            {initials || "U"}
          </Avatar>

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography fontSize={12.5} fontWeight={700} noWrap>
              {displayName}
            </Typography>
            <Typography fontSize={10.5} color="#91a5bb" noWrap>
              {user?.email || "Personal account"}
            </Typography>
          </Box>

          <Tooltip title="Sign out">
            <IconButton
              onClick={handleLogout}
              size="small"
              sx={{
                color: "#9db0c3",
                "&:hover": {
                  color: "#fca5a5",
                  background: "rgba(255,255,255,0.07)"
                }
              }}
            >
              <Logout fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        background: "#f5f7fb"
      }}
    >
      <Drawer
        variant={isDesktop ? "permanent" : "temporary"}
        open={isDesktop || mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: isDesktop ? drawerWidth : undefined,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            border: "none",
            background: "#101f35"
          }
        }}
      >
        {sidebar}
      </Drawer>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box
          component="header"
          sx={{
            height: 72,
            position: "sticky",
            top: 0,
            zIndex: 10,
            background: "rgba(255,255,255,0.94)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid #e9edf3",
            display: "flex",
            alignItems: "center",
            px: { xs: 2, sm: 3.5, md: 4.5 },
            gap: 2
          }}
        >
          {!isDesktop && (
            <IconButton
              onClick={() => setMobileOpen(true)}
              sx={{
                color: "#243b53",
                background: "#f1f5f9",
                borderRadius: "10px"
              }}
            >
              <Menu />
            </IconButton>
          )}

          <Box>
            <Typography
              fontSize={11}
              fontWeight={700}
              color="#8292a6"
              letterSpacing={0.8}
            >
              PERSONAL FINANCE
            </Typography>
            <Typography
              fontSize={16}
              fontWeight={750}
              color="#172b4d"
              sx={{ mt: 0.1 }}
            >
              {currentPage}
            </Typography>
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Box
            sx={{
              display: { xs: "none", sm: "flex" },
              alignItems: "center",
              gap: 1.2,
              px: 1.7,
              py: 0.8,
              borderRadius: "30px",
              background: "#f6f8fb",
              border: "1px solid #edf0f5"
            }}
          >
            <Avatar
              sx={{
                width: 29,
                height: 29,
                bgcolor: "#d9f4ef",
                color: "#087f80",
                fontSize: 11,
                fontWeight: 700
              }}
            >
              {initials || "U"}
            </Avatar>
            <Typography fontSize={12.5} fontWeight={600} color="#42546a">
              {displayName}
            </Typography>
          </Box>
        </Box>

        <Box
          component="main"
          sx={{
            px: { xs: 2, sm: 3, md: 3.5 },
            py: { xs: 2, sm: 2.5, md: 3 },
            width: "100%"
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

export default AppLayout;
