import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
  InputAdornment,
  Divider
} from "@mui/material";

import {
  Add,
  Delete,
  Edit,
  AccountBalanceWallet,
  TrendingUp,
  Savings
} from "@mui/icons-material";

import api from "../services/api";

const emptyForm = {
  category: "",
  monthly_budget: ""
};

const formatAmount = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const cardStyle = {
  border: "1px solid #e7ebf3",
  borderRadius: 3,
  boxShadow: "0 3px 12px rgba(15,35,70,0.035)",
  bgcolor: "#ffffff"
};

function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const currentMonth = getCurrentMonth();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [budgetResponse, transactionResponse] = await Promise.all([
        api.get("/api/budgets"),
        api.get("/api/transactions")
      ]);

      const budgetData = Array.isArray(budgetResponse.data)
        ? budgetResponse.data
        : [];

      const transactionData = Array.isArray(transactionResponse.data)
        ? transactionResponse.data
        : transactionResponse.data.transactions || [];

      setBudgets(budgetData);
      setTransactions(transactionData);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load budgets. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const budgetDetails = useMemo(() => {
    return budgets.map((budget) => {
      const spent = transactions
        .filter(
          (transaction) =>
            transaction.transaction_type === "expense" &&
            transaction.category?.toLowerCase() ===
              budget.category.toLowerCase() &&
            transaction.transaction_date?.startsWith(currentMonth)
        )
        .reduce((sum, transaction) => sum + Number(transaction.amount), 0);

      const limit = Number(budget.monthly_budget);
      const remaining = limit - spent;
      const percentage = limit > 0 ? (spent / limit) * 100 : 0;

      return {
        ...budget,
        spent,
        remaining,
        percentage
      };
    });
  }, [budgets, transactions, currentMonth]);

  const totalBudget = budgetDetails.reduce(
    (sum, budget) => sum + Number(budget.monthly_budget),
    0
  );

  const totalSpent = budgetDetails.reduce(
    (sum, budget) => sum + budget.spent,
    0
  );

  const totalRemaining = totalBudget - totalSpent;

  const openAddDialog = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setOpen(true);
  };

  const openEditDialog = (budget) => {
    setEditingId(budget.id);
    setForm({
      category: budget.category,
      monthly_budget: budget.monthly_budget
    });
    setError("");
    setOpen(true);
  };

  const closeDialog = () => {
    if (!saving) setOpen(false);
  };

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !form.category.trim() ||
      !form.monthly_budget ||
      Number(form.monthly_budget) <= 0
    ) {
      setError("Please enter a valid category and monthly budget.");
      return;
    }

    const payload = {
      category: form.category.trim(),
      monthly_budget: Number(form.monthly_budget)
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await api.put(`/api/budgets/${editingId}`, payload);
        setSuccess("Budget updated successfully.");
      } else {
        await api.post("/api/budgets", payload);
        setSuccess("Budget created successfully.");
      }

      setOpen(false);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to save budget. Please check the details."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this budget?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/api/budgets/${id}`);
      setSuccess("Budget deleted successfully.");

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete budget."
      );
    }
  };

  const getBudgetStatus = (percentage) => {
    if (percentage > 100) {
      return {
        label: "Over budget",
        color: "error",
        progressColor: "error"
      };
    }

    if (percentage >= 80) {
      return {
        label: "Near limit",
        color: "warning",
        progressColor: "warning"
      };
    }

    return {
      label: "On track",
      color: "success",
      progressColor: "primary"
    };
  };

  const summaryCards = [
    {
      title: "Total Budget",
      value: formatAmount(totalBudget),
      icon: <AccountBalanceWallet />,
      color: "#2457d6",
      bg: "#edf3ff"
    },
    {
      title: "Amount Spent",
      value: formatAmount(totalSpent),
      icon: <TrendingUp />,
      color: "#d34b53",
      bg: "#fff0f0"
    },
    {
      title: "Remaining Budget",
      value: formatAmount(totalRemaining),
      icon: <Savings />,
      color: totalRemaining >= 0 ? "#16845b" : "#d34b53",
      bg: totalRemaining >= 0 ? "#eaf7f0" : "#fff0f0"
    }
  ];

  return (
    <Box
      sx={{
        width: "100%",
        minHeight: "100%",
        px: { xs: 2, sm: 2.5, md: 3 },
        py: { xs: 2, md: 2.5 },
        bgcolor: "#f7f9fc",
        boxSizing: "border-box"
      }}
    >
      {/* PAGE HEADER */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={1.5}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={750}
            color="#172b4d"
            sx={{ letterSpacing: "-0.6px" }}
          >
            Budgets
          </Typography>

          <Typography color="#758198" variant="body2" sx={{ mt: 0.4 }}>
            Plan your monthly spending and stay in control of your finances.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={openAddDialog}
          sx={{
            bgcolor: "#2457d6",
            textTransform: "none",
            borderRadius: 2,
            px: 2.5,
            py: 1.1,
            fontWeight: 650,
            boxShadow: "0 4px 12px rgba(36,87,214,0.2)",
            "&:hover": {
              bgcolor: "#1946b8",
              boxShadow: "0 5px 14px rgba(36,87,214,0.28)"
            }
          }}
        >
          Create Budget
        </Button>
      </Stack>

      {error && !open && (
        <Alert
          severity="error"
          sx={{ mb: 2, borderRadius: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 2, borderRadius: 2 }}
          onClose={() => setSuccess("")}
        >
          {success}
        </Alert>
      )}

      {loading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            p: 6
          }}
        >
          <CircularProgress size={30} />
        </Box>
      ) : (
        <>
          {/* SUMMARY CARDS */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(3, minmax(0, 1fr))"
              },
              gap: 2,
              mb: 2
            }}
          >
            {summaryCards.map((card) => (
              <Paper
                key={card.title}
                sx={{
                  ...cardStyle,
                  p: { xs: 2, md: 2.3 },
                  transition: "all 0.2s ease",
                  "&:hover": {
                    transform: "translateY(-2px)",
                    boxShadow: "0 7px 20px rgba(15,35,70,0.07)"
                  }
                }}
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={1}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      color="#758198"
                      fontWeight={550}
                    >
                      {card.title}
                    </Typography>

                    <Typography
                      variant="h5"
                      fontWeight={750}
                      sx={{
                        mt: 1,
                        color: card.color,
                        letterSpacing: "-0.4px",
                        overflowWrap: "anywhere"
                      }}
                    >
                      {card.value}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      width: 46,
                      height: 46,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 2.5,
                      bgcolor: card.bg,
                      color: card.color,
                      "& svg": { fontSize: 25 }
                    }}
                  >
                    {card.icon}
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Box>

          {/* BUDGET SECTION HEADER */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            sx={{ mb: 1.5 }}
          >
            <Box>
              <Typography
                variant="h6"
                fontWeight={750}
                color="#172b4d"
              >
                Monthly Budgets
              </Typography>

              <Typography variant="body2" color="#8793a8">
                Category-wise spending for{" "}
                {new Date().toLocaleString("en-IN", {
                  month: "long",
                  year: "numeric"
                })}
              </Typography>
            </Box>

            <Chip
              size="small"
              label={`${budgetDetails.length} Categories`}
              sx={{
                mt: { xs: 1, sm: 0 },
                bgcolor: "#edf3ff",
                color: "#2457d6",
                fontWeight: 650,
                borderRadius: 1.5
              }}
            />
          </Stack>

          {budgetDetails.length === 0 ? (
            <Paper
              sx={{
                ...cardStyle,
                p: 5,
                textAlign: "center"
              }}
            >
              <AccountBalanceWallet
                sx={{ fontSize: 45, color: "#9aa8bd", mb: 1 }}
              />

              <Typography variant="h6" fontWeight={750} color="#172b4d">
                No budgets created yet
              </Typography>

              <Typography color="#8793a8" variant="body2" sx={{ mt: 0.8, mb: 2.5 }}>
                Create your first monthly budget to start tracking your spending.
              </Typography>

              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={openAddDialog}
                sx={{
                  bgcolor: "#2457d6",
                  textTransform: "none",
                  borderRadius: 2
                }}
              >
                Create Your First Budget
              </Button>
            </Paper>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "repeat(2, minmax(0, 1fr))"
                },
                gap: 2
              }}
            >
              {budgetDetails.map((budget) => {
                const status = getBudgetStatus(budget.percentage);

                return (
                  <Paper
                    key={budget.id}
                    sx={{
                      ...cardStyle,
                      p: { xs: 2, md: 2.3 },
                      transition: "all 0.2s ease",
                      "&:hover": {
                        borderColor: "#d4def0",
                        boxShadow: "0 7px 20px rgba(15,35,70,0.065)",
                        transform: "translateY(-2px)"
                      }
                    }}
                  >
                    {/* CATEGORY AND ACTIONS */}
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          variant="h6"
                          fontWeight={750}
                          color="#172b4d"
                        >
                          {budget.category}
                        </Typography>

                        <Typography variant="caption" color="#8793a8">
                          Monthly spending limit
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={0.7}>
                        <IconButton
                          size="small"
                          onClick={() => openEditDialog(budget)}
                          aria-label="Edit budget"
                          sx={{
                            color: "#2457d6",
                            bgcolor: "#edf3ff",
                            "&:hover": { bgcolor: "#dce8ff" }
                          }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>

                        <IconButton
                          size="small"
                          onClick={() => handleDelete(budget.id)}
                          aria-label="Delete budget"
                          sx={{
                            color: "#d34b53",
                            bgcolor: "#fff0f0",
                            "&:hover": { bgcolor: "#ffe1e1" }
                          }}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    {/* SPENDING INFORMATION */}
                    <Box sx={{ mt: 2.5 }}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="baseline"
                        spacing={1}
                        sx={{ mb: 1.2 }}
                      >
                        <Box>
                          <Typography
                            variant="caption"
                            color="#8793a8"
                            fontWeight={550}
                          >
                            Amount spent
                          </Typography>

                          <Typography
                            variant="h5"
                            fontWeight={750}
                            color="#172b4d"
                          >
                            {formatAmount(budget.spent)}
                          </Typography>
                        </Box>

                        <Box sx={{ textAlign: "right" }}>
                          <Typography
                            variant="caption"
                            color="#8793a8"
                          >
                            Budget limit
                          </Typography>

                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color="#53627a"
                          >
                            {formatAmount(budget.monthly_budget)}
                          </Typography>
                        </Box>
                      </Stack>

                      <LinearProgress
                        variant="determinate"
                        value={Math.min(budget.percentage, 100)}
                        color={status.progressColor}
                        sx={{
                          height: 9,
                          borderRadius: 5,
                          bgcolor: "#edf0f5",
                          "& .MuiLinearProgress-bar": {
                            borderRadius: 5
                          }
                        }}
                      />

                      {/* STATUS */}
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mt: 1.3 }}
                      >
                        <Chip
                          size="small"
                          label={status.label}
                          color={status.color}
                          variant="outlined"
                          sx={{
                            fontWeight: 600,
                            fontSize: "0.7rem"
                          }}
                        />

                        <Typography
                          variant="body2"
                          fontWeight={750}
                          color="#46546b"
                        >
                          {budget.percentage.toFixed(1)}%
                        </Typography>
                      </Stack>

                      <Divider sx={{ my: 1.5, borderColor: "#edf0f5" }} />

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography variant="caption" color="#8793a8">
                          {budget.remaining >= 0
                            ? "Available balance"
                            : "Amount exceeded"}
                        </Typography>

                        <Typography
                          variant="body2"
                          fontWeight={750}
                          color={
                            budget.remaining >= 0
                              ? "#16845b"
                              : "#d34b53"
                          }
                        >
                          {formatAmount(Math.abs(budget.remaining))}
                        </Typography>
                      </Stack>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </>
      )}

      {/* ADD / EDIT BUDGET DIALOG */}
      <Dialog
        open={open}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 3,
            boxShadow: "0 20px 60px rgba(15,35,70,0.18)"
          }
        }}
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle
            sx={{
              fontWeight: 750,
              color: "#172b4d",
              pb: 1
            }}
          >
            {editingId !== null ? "Edit Budget" : "Create New Budget"}
          </DialogTitle>

          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Category"
                name="category"
                value={form.category}
                onChange={handleChange}
                fullWidth
                required
                disabled={saving}
                placeholder="e.g. Food & Dining"
              />

              <TextField
                label="Monthly Budget (₹)"
                name="monthly_budget"
                type="number"
                value={form.monthly_budget}
                onChange={handleChange}
                fullWidth
                required
                disabled={saving}
                inputProps={{ min: "0.01", step: "0.01" }}
                placeholder="e.g. 5000"
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={closeDialog} disabled={saving}>
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              sx={{
                bgcolor: "#2457d6",
                textTransform: "none",
                px: 3,
                borderRadius: 2,
                fontWeight: 650,
                "&:hover": { bgcolor: "#1946b8" }
              }}
            >
              {saving
                ? "Saving..."
                : editingId !== null
                ? "Update Budget"
                : "Save Budget"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default Budgets;