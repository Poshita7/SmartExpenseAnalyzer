
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Grid,
  Paper,
  Typography,
  CircularProgress,
  Alert,
  Chip
} from "@mui/material";
import {
  AccountBalanceWallet,
  TrendingUp,
  TrendingDown,
  Savings
} from "@mui/icons-material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";
import api from "../services/api";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);

function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/api/transactions");
        const data = response.data;

        setTransactions(
          Array.isArray(data) ? data : data.transactions || []
        );
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load your transactions. Please refresh the page."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  const summary = useMemo(() => {
    const income = transactions
      .filter((t) => t.transaction_type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
      .filter((t) => t.transaction_type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const refunds = transactions
      .filter((t) => t.transaction_type === "refund")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      income,
      expenses,
      refunds,
      balance: income + refunds - expenses
    };
  }, [transactions]);

  const categoryData = useMemo(() => {
    const categoryTotals = {};

    transactions
      .filter((t) => t.transaction_type === "expense")
      .forEach((t) => {
        const category = t.category || "Other";

        categoryTotals[category] =
          (categoryTotals[category] || 0) + Number(t.amount);
      });

    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort(
          (a, b) =>
            new Date(b.transaction_date) - new Date(a.transaction_date) ||
            b.id - a.id
        )
        .slice(0, 5),
    [transactions]
  );

  const summaryCards = [
    {
      title: "Available Balance",
      value: currency(summary.balance),
      icon: <AccountBalanceWallet />,
      color: "#176b87",
      background: "#e7f4f8"
    },
    {
      title: "Total Income",
      value: currency(summary.income),
      icon: <TrendingUp />,
      color: "#16865b",
      background: "#e6f6ee"
    },
    {
      title: "Total Expenses",
      value: currency(summary.expenses),
      icon: <TrendingDown />,
      color: "#d45c5c",
      background: "#fff0ef"
    },
    {
      title: "Refunds",
      value: currency(summary.refunds),
      icon: <Savings />,
      color: "#8b65bd",
      background: "#f2edfa"
    }
  ];

  if (loading) {
    return (
      <Box sx={{ minHeight: 350, display: "grid", placeItems: "center" }}>
        <CircularProgress sx={{ color: "#0d9488" }} />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          fontWeight={750}
          color="#172b4d"
          letterSpacing={-0.8}
        >
          Dashboard
        </Typography>

        <Typography color="#718096" sx={{ mt: 0.8, fontSize: 14 }}>
          Here's an overview of your personal finances.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2.5}>
        {summaryCards.map((card) => (
          <Grid xs={12} sm={6} xl={3} key={card.title}>
            <Paper
              elevation={0}
              sx={{
                p: 2.7,
                border: "1px solid #e9edf3",
                borderRadius: "15px",
                height: "100%",
                transition: "all 0.2s ease",
                "&:hover": {
                  transform: "translateY(-3px)",
                  boxShadow: "0 8px 24px rgba(31,45,61,0.07)"
                }
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <Typography color="#718096" fontSize={13} fontWeight={600}>
                  {card.title}
                </Typography>

                <Box
                  sx={{
                    width: 43,
                    height: 43,
                    borderRadius: "12px",
                    background: card.background,
                    color: card.color,
                    display: "grid",
                    placeItems: "center"
                  }}
                >
                  {card.icon}
                </Box>
              </Box>

              <Typography
                fontSize={{ xs: 21, sm: 23 }}
                fontWeight={750}
                color="#172b4d"
                sx={{ mt: 2.2, overflowWrap: "anywhere" }}
              >
                {card.value}
              </Typography>

              <Typography
                fontSize={11}
                color="#94a3b8"
                sx={{ mt: 0.7 }}
              >
                Based on recorded transactions
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
        <Grid xs={12} lg={7}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 3 },
              border: "1px solid #e9edf3",
              borderRadius: "15px",
              height: "100%"
            }}
          >
            <Typography fontWeight={750} fontSize={16} color="#172b4d">
              Expense by Category
            </Typography>

            <Typography fontSize={12.5} color="#94a3b8" sx={{ mt: 0.6 }}>
              Breakdown of your recorded expenses.
            </Typography>

            {categoryData.length === 0 ? (
              <Box sx={{ py: 8, textAlign: "center" }}>
                <Typography color="text.secondary" fontSize={13}>
                  No expense data available yet.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ width: "100%", height: 300, mt: 3 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryData}
                    margin={{ top: 5, right: 10, left: 5, bottom: 35 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#edf0f5"
                    />

                    <XAxis
                      dataKey="category"
                      angle={-20}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 11, fill: "#718096" }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tickFormatter={(value) => `₹${value}`}
                      tick={{ fontSize: 11, fill: "#718096" }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      formatter={(value) => currency(Number(value))}
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e9edf3",
                        boxShadow: "0 5px 20px rgba(0,0,0,0.06)"
                      }}
                    />

                    <Bar
                      dataKey="amount"
                      fill="#0d9488"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={55}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            )}
          </Paper>
        </Grid>

        <Grid xs={12} lg={5}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 3 },
              border: "1px solid #e9edf3",
              borderRadius: "15px",
              height: "100%"
            }}
          >
            <Typography fontWeight={750} fontSize={16} color="#172b4d">
              Recent Transactions
            </Typography>

            <Typography fontSize={12.5} color="#94a3b8" sx={{ mt: 0.6 }}>
              Your latest recorded financial activity.
            </Typography>

            {recentTransactions.length === 0 ? (
              <Box sx={{ py: 8, textAlign: "center" }}>
                <Typography color="text.secondary" fontSize={13}>
                  No transactions recorded yet.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ mt: 2 }}>
                {recentTransactions.map((transaction) => (
                  <Box
                    key={transaction.id}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                      py: 1.8,
                      borderBottom: "1px solid #edf0f5",
                      "&:last-child": {
                        borderBottom: "none"
                      }
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        fontWeight={650}
                        fontSize={13.5}
                        color="#263b53"
                        noWrap
                      >
                        {transaction.description}
                      </Typography>

                      <Typography
                        fontSize={11.5}
                        color="#94a3b8"
                        sx={{ mt: 0.5 }}
                      >
                        {transaction.category} · {transaction.transaction_date}
                      </Typography>
                    </Box>

                    <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                      <Typography
                        fontWeight={750}
                        fontSize={13.5}
                        color={
                          transaction.transaction_type === "expense"
                            ? "#d45c5c"
                            : "#16865b"
                        }
                      >
                        {transaction.transaction_type === "expense" ? "−" : "+"}
                        {currency(Number(transaction.amount))}
                      </Typography>

                      <Chip
                        size="small"
                        label={transaction.transaction_type}
                        sx={{
                          mt: 0.6,
                          fontSize: 9.5,
                          height: 21,
                          fontWeight: 650,
                          textTransform: "capitalize",
                          background:
                            transaction.transaction_type === "expense"
                              ? "#fff0ef"
                              : "#e6f6ee",
                          color:
                            transaction.transaction_type === "expense"
                              ? "#c24141"
                              : "#16865b"
                        }}
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

export default Dashboard;
