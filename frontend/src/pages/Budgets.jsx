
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
  Typography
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

  // Calculate current-month expenses for each budget category.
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

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1500, mx: "auto" }}>
      {/* Page heading */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 4 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} color="#172b4d">
            Budgets
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Set monthly spending limits and stay in control of your money.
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
            px: 3,
            py: 1.2
          }}
        >
          Create Budget
        </Button>
      </Stack>

      {error && !open && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Budget summary cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                lg: "repeat(3, 1fr)"
              },
              gap: 2,
              mb: 4
            }}
          >
            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Stack direction="row" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" variant="body2">
                    Total Budget
                  </Typography>

                  <Typography variant="h5" fontWeight={700} sx={{ mt: 1 }}>
                    {formatAmount(totalBudget)}
                  </Typography>
                </Box>

                <AccountBalanceWallet sx={{ color: "#2457d6", fontSize: 34 }} />
              </Stack>
            </Paper>

            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Stack direction="row" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" variant="body2">
                    Amount Spent
                  </Typography>

                  <Typography
                    variant="h5"
                    fontWeight={700}
                    color="error.main"
                    sx={{ mt: 1 }}
                  >
                    {formatAmount(totalSpent)}
                  </Typography>
                </Box>

                <TrendingUp sx={{ color: "#d14343", fontSize: 34 }} />
              </Stack>
            </Paper>

            <Paper sx={{ p: 3, borderRadius: 3 }}>
              <Stack direction="row" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" variant="body2">
                    Remaining Budget
                  </Typography>

                  <Typography
                    variant="h5"
                    fontWeight={700}
                    color={totalRemaining >= 0 ? "success.main" : "error.main"}
                    sx={{ mt: 1 }}
                  >
                    {formatAmount(totalRemaining)}
                  </Typography>
                </Box>

                <Savings sx={{ color: "#21966b", fontSize: 34 }} />
              </Stack>
            </Paper>
          </Box>

          {/* Monthly budget cards */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" fontWeight={700}>
              Monthly Budgets
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Your category-wise spending for {new Date().toLocaleString("en-IN", {
                month: "long",
                year: "numeric"
              })}
            </Typography>
          </Box>

          {budgetDetails.length === 0 ? (
            <Paper sx={{ p: 6, borderRadius: 3, textAlign: "center" }}>
              <AccountBalanceWallet
                sx={{ fontSize: 48, color: "text.secondary", mb: 1 }}
              />

              <Typography variant="h6" fontWeight={700}>
                No budgets created yet
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
                Create your first monthly budget to start tracking your spending.
              </Typography>

              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={openAddDialog}
                sx={{
                  bgcolor: "#2457d6",
                  textTransform: "none"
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
                  md: "repeat(2, 1fr)"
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
                      p: 3,
                      borderRadius: 3,
                      border: "1px solid #e8edf5"
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      spacing={2}
                    >
                      <Box>
                        <Typography variant="h6" fontWeight={700}>
                          {budget.category}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          Monthly spending limit
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={0.5}>
                        <IconButton
                          color="primary"
                          onClick={() => openEditDialog(budget)}
                          aria-label="Edit budget"
                        >
                          <Edit />
                        </IconButton>

                        <IconButton
                          color="error"
                          onClick={() => handleDelete(budget.id)}
                          aria-label="Delete budget"
                        >
                          <Delete />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <Box sx={{ mt: 3 }}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="baseline"
                        sx={{ mb: 1 }}
                      >
                        <Typography variant="h5" fontWeight={700}>
                          {formatAmount(budget.spent)}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          of {formatAmount(budget.monthly_budget)}
                        </Typography>
                      </Stack>

                      <LinearProgress
                        variant="determinate"
                        value={Math.min(budget.percentage, 100)}
                        color={status.progressColor}
                        sx={{
                          height: 10,
                          borderRadius: 5,
                          bgcolor: "#edf0f5"
                        }}
                      />

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mt: 1.5 }}
                      >
                        <Chip
                          size="small"
                          label={status.label}
                          color={status.color}
                          variant="outlined"
                        />

                        <Typography variant="body2" fontWeight={600}>
                          {budget.percentage.toFixed(1)}%
                        </Typography>
                      </Stack>

                      <Typography
                        variant="body2"
                        color={budget.remaining >= 0 ? "success.main" : "error.main"}
                        fontWeight={600}
                        sx={{ mt: 2 }}
                      >
                        {budget.remaining >= 0
                          ? `${formatAmount(budget.remaining)} remaining`
                          : `${formatAmount(Math.abs(budget.remaining))} over budget`}
                      </Typography>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </>
      )}

      {/* Add/Edit Budget Dialog */}
      <Dialog open={open} onClose={closeDialog} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle fontWeight={700}>
            {editingId !== null ? "Edit Budget" : "Create New Budget"}
          </DialogTitle>

          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Stack spacing={2.5} sx={{ mt: 1 }}>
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
                px: 3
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
