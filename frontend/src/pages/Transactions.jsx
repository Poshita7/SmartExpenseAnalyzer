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
  Typography,
  InputAdornment,
  Divider
} from "@mui/material";

import {
  Add,
  Delete,
  Edit,
  Search,
  ReceiptLong,
  TrendingUp,
  TrendingDown,
  AccountBalanceWallet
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

const cardStyle = {
  border: "1px solid #e7ebf3",
  borderRadius: 3,
  boxShadow: "0 3px 12px rgba(15, 35, 70, 0.035)",
  bgcolor: "#ffffff"
};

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

  const summaryCards = [
    {
      title: "Total Transactions",
      value: transactions.length.toLocaleString("en-IN"),
      icon: <ReceiptLong />,
      color: "#2457d6",
      bg: "#edf3ff"
    },
    {
      title: "Total Income",
      value: formatAmount(totalIncome),
      icon: <TrendingUp />,
      color: "#16845b",
      bg: "#eaf7f0"
    },
    {
      title: "Total Expenses",
      value: formatAmount(totalExpenses),
      icon: <TrendingDown />,
      color: "#d34b53",
      bg: "#fff0f0"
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
            Transactions
          </Typography>

          <Typography
            color="#758198"
            variant="body2"
            sx={{ mt: 0.4 }}
          >
            Monitor your financial activity and manage every transaction.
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
          Add Transaction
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
              position: "relative",
              overflow: "hidden",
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

      {/* SEARCH AND FILTER */}
      <Paper
        sx={{
          ...cardStyle,
          p: 1.5,
          mb: 2,
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          alignItems="center"
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search by description or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: "#8793a8", fontSize: 21 }} />
                </InputAdornment>
              )
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                bgcolor: "#fafbfd",
                borderRadius: 2
              }
            }}
          />

          <TextField
            select
            size="small"
            label="Transaction Type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            sx={{
              width: { xs: "100%", sm: 205 },
              flexShrink: 0,
              "& .MuiOutlinedInput-root": {
                borderRadius: 2
              }
            }}
          >
            <MenuItem value="all">All Transactions</MenuItem>
            <MenuItem value="income">Income</MenuItem>
            <MenuItem value="expense">Expenses</MenuItem>
            <MenuItem value="refund">Refunds</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      {/* TRANSACTIONS TABLE */}
      <Paper
        sx={{
          ...cardStyle,
          overflow: "hidden"
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ px: 2.5, py: 1.8 }}
        >
          <Box>
            <Typography
              variant="h6"
              fontWeight={750}
              color="#172b4d"
            >
              All Transactions
            </Typography>

            <Typography variant="caption" color="#8793a8">
              Your complete financial activity
            </Typography>
          </Box>

          <Chip
            size="small"
            label={`${filteredTransactions.length} Records`}
            sx={{
              bgcolor: "#edf3ff",
              color: "#2457d6",
              fontWeight: 650,
              borderRadius: 1.5
            }}
          />
        </Stack>

        <Divider sx={{ borderColor: "#edf0f5" }} />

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
          <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
            <Table sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: "#f5f7fb",
                    "& th": {
                      color: "#65738b",
                      fontWeight: 700,
                      fontSize: "0.76rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.45px",
                      borderBottom: "1px solid #e9edf4",
                      py: 1.5
                    }
                  }}
                >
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
                      <ReceiptLong
                        sx={{ fontSize: 38, color: "#b5bfd0", mb: 1 }}
                      />
                      <Typography color="#758198" fontWeight={550}>
                        No transactions found.
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Try changing your search or filter.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions.map((transaction) => (
                    <TableRow
                      key={transaction.id}
                      hover
                      sx={{
                        "& td": {
                          borderBottom: "1px solid #f0f2f6",
                          py: 1.45
                        },
                        "&:hover": {
                          bgcolor: "#f8faff"
                        }
                      }}
                    >
                      <TableCell>
                        <Typography
                          fontWeight={650}
                          color="#263750"
                          variant="body2"
                        >
                          {transaction.description}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography
                          variant="body2"
                          color="#59677e"
                        >
                          {transaction.category}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" color="#66748a">
                          {transaction.transaction_date}
                        </Typography>
                      </TableCell>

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
                          sx={{
                            textTransform: "capitalize",
                            fontWeight: 600,
                            fontSize: "0.72rem"
                          }}
                        />
                      </TableCell>

                      <TableCell align="right">
                        <Typography
                          fontWeight={750}
                          variant="body2"
                          sx={{
                            color:
                              transaction.transaction_type === "income"
                                ? "#16845b"
                                : transaction.transaction_type === "refund"
                                ? "#2474c5"
                                : "#d34b53",
                            whiteSpace: "nowrap"
                          }}
                        >
                          {transaction.transaction_type === "expense" ? "−" : "+"}
                          {formatAmount(transaction.amount)}
                        </Typography>
                      </TableCell>

                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={() => openEditDialog(transaction)}
                          aria-label="Edit transaction"
                          sx={{
                            color: "#2457d6",
                            bgcolor: "#edf3ff",
                            mr: 0.6,
                            "&:hover": { bgcolor: "#dce8ff" }
                          }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>

                        <IconButton
                          size="small"
                          onClick={() => handleDelete(transaction.id)}
                          aria-label="Delete transaction"
                          sx={{
                            color: "#d34b53",
                            bgcolor: "#fff0f0",
                            "&:hover": { bgcolor: "#ffe1e1" }
                          }}
                        >
                          <Delete fontSize="small" />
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

      {/* ADD / EDIT DIALOG */}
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
            {editingId !== null ? "Edit Transaction" : "Add New Transaction"}
          </DialogTitle>

          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            <Stack spacing={2} sx={{ mt: 1 }}>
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
                ? "Update Transaction"
                : "Save Transaction"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default Transactions;