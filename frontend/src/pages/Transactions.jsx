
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
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from "@mui/material";

import {
  Add,
  Delete,
  Edit,
  Search
} from "@mui/icons-material";

import api from "../services/api";

const emptyForm = {
  transaction_date: new Date().toISOString().slice(0, 10),
  description: "",
  amount: "",
  transaction_type: "expense",
  category: ""
};

const formatAmount = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  });

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/transactions");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.transactions || [];

      setTransactions(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load transactions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const description = (transaction.description || "").toLowerCase();
      const category = (transaction.category || "").toLowerCase();
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        description.includes(searchTerm) ||
        category.includes(searchTerm);

      const matchesType =
        filterType === "all" ||
        transaction.transaction_type === filterType;

      return matchesSearch && matchesType;
    });
  }, [transactions, search, filterType]);

  const totalIncome = transactions
    .filter((t) => t.transaction_type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.transaction_type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const openAddDialog = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      transaction_date: new Date().toISOString().slice(0, 10)
    });
    setError("");
    setOpen(true);
  };

  const openEditDialog = (transaction) => {
    setEditingId(transaction.id);
    setForm({
      transaction_date: transaction.transaction_date,
      description: transaction.description,
      amount: transaction.amount,
      transaction_type: transaction.transaction_type,
      category: transaction.category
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
      !form.transaction_date ||
      !form.description.trim() ||
      !form.category.trim() ||
      !form.amount ||
      Number(form.amount) <= 0
    ) {
      setError("Please enter valid details in all fields.");
      return;
    }

    const payload = {
      transaction_date: form.transaction_date,
      description: form.description.trim(),
      amount: Number(form.amount),
      transaction_type: form.transaction_type,
      category: form.category.trim()
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await api.put(`/api/transactions/${editingId}`, payload);
        setSuccess("Transaction updated successfully.");
      } else {
        await api.post("/api/transactions", payload);
        setSuccess("Transaction added successfully.");
      }

      setOpen(false);
      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to save transaction. Please check the details."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/api/transactions/${id}`);
      setSuccess("Transaction deleted successfully.");
      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete transaction."
      );
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1500, mx: "auto" }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 4 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} color="#172b4d">
            Transactions
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Manage and track your income and expenses.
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
          Add Transaction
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

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          gap: 2,
          mb: 3
        }}
      >
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Typography color="text.secondary" variant="body2">
            Total Transactions
          </Typography>
          <Typography variant="h4" fontWeight={700} sx={{ mt: 1 }}>
            {transactions.length}
          </Typography>
        </Paper>

        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Typography color="text.secondary" variant="body2">
            Total Income
          </Typography>
          <Typography
            variant="h4"
            fontWeight={700}
            color="success.main"
            sx={{ mt: 1 }}
          >
            {formatAmount(totalIncome)}
          </Typography>
        </Paper>

        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Typography color="text.secondary" variant="body2">
            Total Expenses
          </Typography>
          <Typography
            variant="h4"
            fontWeight={700}
            color="error.main"
            sx={{ mt: 1 }}
          >
            {formatAmount(totalExpenses)}
          </Typography>
        </Paper>
      </Box>

      <Paper sx={{ p: 2, borderRadius: 3, mb: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search description or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <Search sx={{ mr: 1, color: "text.secondary" }} />
              )
            }}
          />

          <TextField
            select
            size="small"
            label="Transaction Type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            sx={{ minWidth: { sm: 190 } }}
          >
            <MenuItem value="all">All Transactions</MenuItem>
            <MenuItem value="income">Income</MenuItem>
            <MenuItem value="expense">Expenses</MenuItem>
            <MenuItem value="refund">Refunds</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      <Paper sx={{ borderRadius: 3, overflow: "hidden" }}>
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={700}>
            All Transactions
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Your recorded financial activity
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: "#f5f7fb" }}>
                <TableRow>
                  <TableCell>Description</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <Typography color="text.secondary">
                        No transactions found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions.map((transaction) => (
                    <TableRow key={transaction.id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>
                          {transaction.description}
                        </Typography>
                      </TableCell>

                      <TableCell>{transaction.category}</TableCell>

                      <TableCell>{transaction.transaction_date}</TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={transaction.transaction_type}
                          color={
                            transaction.transaction_type === "income"
                              ? "success"
                              : transaction.transaction_type === "refund"
                              ? "info"
                              : "error"
                          }
                          variant="outlined"
                        />
                      </TableCell>

                      <TableCell align="right">
                        <Typography
                          fontWeight={700}
                          color={
                            transaction.transaction_type === "income"
                              ? "success.main"
                              : transaction.transaction_type === "refund"
                              ? "info.main"
                              : "error.main"
                          }
                        >
                          {transaction.transaction_type === "expense" ? "−" : "+"}
                          {formatAmount(transaction.amount)}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <IconButton
                          color="primary"
                          onClick={() => openEditDialog(transaction)}
                          aria-label="Edit transaction"
                        >
                          <Edit />
                        </IconButton>

                        <IconButton
                          color="error"
                          onClick={() => handleDelete(transaction.id)}
                          aria-label="Delete transaction"
                        >
                          <Delete />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog open={open} onClose={closeDialog} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle fontWeight={700}>
            {editingId !== null ? "Edit Transaction" : "Add New Transaction"}
          </DialogTitle>

          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <TextField
                label="Description"
                name="description"
                value={form.description}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                label="Amount (₹)"
                name="amount"
                type="number"
                value={form.amount}
                onChange={handleChange}
                fullWidth
                required
                inputProps={{ min: "0.01", step: "0.01" }}
              />

              <TextField
                select
                label="Transaction Type"
                name="transaction_type"
                value={form.transaction_type}
                onChange={handleChange}
                fullWidth
              >
                <MenuItem value="expense">Expense</MenuItem>
                <MenuItem value="income">Income</MenuItem>
                <MenuItem value="refund">Refund</MenuItem>
              </TextField>

              <TextField
                label="Category"
                name="category"
                value={form.category}
                onChange={handleChange}
                fullWidth
                required
                placeholder="e.g. Food & Dining"
              />

              <TextField
                label="Transaction Date"
                name="transaction_date"
                type="date"
                value={form.transaction_date}
                onChange={handleChange}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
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
              sx={{ bgcolor: "#2457d6", textTransform: "none", px: 3 }}
            >
              {saving
                ? "Saving..."
                : editingId !== null
                ? "Update"
                : "Save Transaction"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default Transactions;
