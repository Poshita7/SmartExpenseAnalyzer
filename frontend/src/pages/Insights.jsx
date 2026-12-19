import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from "@mui/material";
import {
  AutoAwesome,
  TrendingUp,
  TrendingDown,
  AccountBalanceWallet,
  WarningAmber,
  Refresh,
  Savings,
  Psychology,
  ExpandMore,
  ExpandLess,
  CheckCircleOutlineOutlined,
  History,
  InfoOutlined
} from "@mui/icons-material";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const COLORS = [
  "#0d9488",
  "#2457d6",
  "#f59e0b",
  "#7c3aed",
  "#e11d48",
  "#0284c7",
  "#64748b"
];

const PENDING_EXECUTION_KEY = "pending_expense_analysis_execution";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(amount || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

function Insights() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [pendingExecutionId, setPendingExecutionId] = useState(
    () => sessionStorage.getItem(PENDING_EXECUTION_KEY) || ""
  );
  const [dataError, setDataError] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAllAnomalies, setShowAllAnomalies] = useState(false);
  const [showClassification, setShowClassification] = useState(false);
  const [showInfoGaps, setShowInfoGaps] = useState(false);

  const savePendingExecution = (executionId) => {
    sessionStorage.setItem(PENDING_EXECUTION_KEY, executionId);
    setPendingExecutionId(executionId);
  };

  const clearPendingExecution = () => {
    sessionStorage.removeItem(PENDING_EXECUTION_KEY);
    setPendingExecutionId("");
  };

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setDataError("");
    setAnalysisError("");

    const [txResult, budgetResult, historyResult] =
      await Promise.allSettled([
        api.get("/api/transactions"),
        api.get("/api/budgets"),
        api.get("/api/analysis-history")
      ]);

    const errors = [];

    if (txResult.status === "fulfilled") {
      const data = txResult.value.data;
      setTransactions(Array.isArray(data) ? data : data.transactions || []);
    } else {
      errors.push(
        txResult.reason?.response?.data?.detail ||
          "Unable to load transactions."
      );
    }

    if (budgetResult.status === "fulfilled") {
      setBudgets(
        Array.isArray(budgetResult.value.data) ? budgetResult.value.data : []
      );
    } else {
      errors.push(
        budgetResult.reason?.response?.data?.detail || "Unable to load budgets."
      );
    }

    if (errors.length > 0) {
      setDataError(errors.join(" "));
    }

    if (historyResult.status === "fulfilled") {
      const records = Array.isArray(historyResult.value.data)
        ? historyResult.value.data
        : [];
      setReport(records.length > 0 ? records[0] : null);
    } else {
      setAnalysisError(
        historyResult.reason?.response?.data?.detail ||
          "Unable to load your saved AI analysis."
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (active) {
        await fetchDashboardData();
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [fetchDashboardData]);

  const runAnalysis = async () => {
    if (pendingExecutionId) {
      setAnalysisError(
        "An earlier analysis is still pending. Recover it before starting another analysis."
      );
      return;
    }

    try {
      setRunning(true);
      setAnalysisError("");
      setSuccess("");

      const response = await api.post("/api/analysis/run");

      setReport({
        id: response.data.history_id,
        total_expenses: response.data.total_expenses,
        analysis_result: response.data.analysis_result,
        created_at: new Date().toISOString()
      });

      clearPendingExecution();
      setSuccess("AI expense analysis completed and saved.");
      await fetchDashboardData();
    } catch (err) {
      const detail = err.response?.data?.detail;

      if (err.response?.status === 504 && detail?.execution_id) {
        savePendingExecution(detail.execution_id);
        setAnalysisError(
          "Your analysis is still processing. Your execution ID has been saved. Use Recover Analysis to retrieve the result."
        );
      } else if (typeof detail === "string") {
        setAnalysisError(detail);
      } else {
        setAnalysisError(
          "Unable to complete the AI analysis. Check the backend logs for details."
        );
      }
    } finally {
      setRunning(false);
    }
  };

  const recoverAnalysis = async () => {
    if (!pendingExecutionId) return;

    try {
      setRecovering(true);
      setAnalysisError("");
      setSuccess("");

      const response = await api.post(
        `/api/analysis/save-completed/${encodeURIComponent(
          pendingExecutionId
        )}`
      );

      clearPendingExecution();
      setSuccess(
        response.data?.message || "Completed AI analysis saved successfully."
      );
      await fetchDashboardData();
    } catch (err) {
      const detail = err.response?.data?.detail;

      if (err.response?.status === 409) {
        clearPendingExecution();
        setSuccess(
          "This analysis was already saved. Your latest report has been refreshed."
        );
        await fetchDashboardData();
      } else if (err.response?.status === 400) {
        setAnalysisError(
          typeof detail === "string"
            ? detail
            : "The analysis is not completed yet. Please try recovery again later."
        );
      } else if (err.response?.status === 403) {
        setAnalysisError(
          "This execution could not be verified for your account."
        );
      } else {
        setAnalysisError(
          typeof detail === "string"
            ? detail
            : "Unable to recover the analysis right now. Please try again."
        );
      }
    } finally {
      setRecovering(false);
    }
  };

  // Live financial metrics (income, expenses, balance, budget set)
  const currentMonth = useMemo(() => getCurrentMonthKey(), []);

  const summary = useMemo(() => {
    const income = transactions
      .filter((t) => t.transaction_type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expensesList = transactions.filter(
      (t) => t.transaction_type === "expense"
    );

    const expenses = expensesList.reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );

    const refunds = transactions
      .filter((t) => t.transaction_type === "refund")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const currentMonthSpent = expensesList
      .filter((t) => t.transaction_date?.startsWith(currentMonth))
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalBudget = budgets.reduce(
      (sum, b) => sum + Number(b.monthly_budget || 0),
      0
    );

    const budgetUsedPct =
      totalBudget > 0 ? Math.min((currentMonthSpent / totalBudget) * 100, 100) : 0;

    return {
      income,
      expenses,
      expenseCount: expensesList.length,
      averageExpense:
        expensesList.length > 0 ? expenses / expensesList.length : 0,
      balance: income + refunds - expenses,
      totalBudget,
      currentMonthSpent,
      budgetRemaining: totalBudget - currentMonthSpent,
      budgetUsedPct,
      overBudget: totalBudget > 0 && currentMonthSpent > totalBudget
    };
  }, [transactions, budgets, currentMonth]);

  // Saved AI analysis data (single source of truth for charts & insights)
  const {
    analytics,
    chartData,
    highestCategory,
    anomalies,
    flaggedAnomalies,
    classifiedTransactions,
    informationGaps,
    dailySpending
  } = useMemo(() => {
    const rawAnalysis = report?.analysis_result || {};
    const rawAnalytics = rawAnalysis.analytics || rawAnalysis;
    const rawClassification = rawAnalysis.classification || {};

    const aiCategories = Array.isArray(rawAnalytics.category_breakdown)
      ? rawAnalytics.category_breakdown
      : [];

    let resolvedChart = [];
    if (aiCategories.length > 0) {
      resolvedChart = aiCategories
        .map((item) => ({
          category: item.category,
          amount: Number(item.total_amount || 0),
          percentage: Number(item.percentage || 0)
        }))
        .sort((a, b) => b.amount - a.amount);
    } else {
      const totals = {};
      let grandTotal = 0;
      transactions
        .filter((t) => t.transaction_type === "expense")
        .forEach((t) => {
          const cat = t.category || "Other";
          const amt = Number(t.amount || 0);
          totals[cat] = (totals[cat] || 0) + amt;
          grandTotal += amt;
        });
      resolvedChart = Object.entries(totals)
        .map(([category, amount]) => ({
          category,
          amount,
          percentage:
            grandTotal > 0 ? Number(((amount / grandTotal) * 100).toFixed(1)) : 0
        }))
        .sort((a, b) => b.amount - a.amount);
    }

    const rawAnomalies = Array.isArray(
      rawAnalysis.anomalies || rawAnalytics.anomalies
    )
      ? rawAnalysis.anomalies || rawAnalytics.anomalies
      : [];

    // Fall back to live daily spending if AI report has none
    let resolvedDaily = Array.isArray(rawAnalytics.daily_spending)
      ? rawAnalytics.daily_spending
      : [];
    if (resolvedDaily.length === 0) {
      const byDate = {};
      transactions
        .filter((t) => t.transaction_type === "expense")
        .forEach((t) => {
          byDate[t.transaction_date] =
            (byDate[t.transaction_date] || 0) + Number(t.amount || 0);
        });
      resolvedDaily = Object.entries(byDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, total_amount]) => ({ date, total_amount }));
    }

    return {
      analytics: rawAnalytics,
      chartData: resolvedChart,
      highestCategory:
        rawAnalytics.highest_spending_category ||
        resolvedChart[0]?.category ||
        "—",
      anomalies: rawAnomalies,
      flaggedAnomalies: rawAnomalies.filter(
        (item) => item.anomaly_status === "anomaly"
      ),
      generalRecommendations: Array.isArray(rawAnalysis.general_recommendations)
        ? rawAnalysis.general_recommendations
        : [],
      classifiedTransactions: Array.isArray(rawClassification.transactions)
        ? rawClassification.transactions
        : [],
      informationGaps: Array.isArray(rawAnalysis.information_gaps)
        ? rawAnalysis.information_gaps
        : [],
      dailySpending: resolvedDaily
    };
  }, [report, transactions]);

  const visibleAnomalies = showAllAnomalies ? anomalies : flaggedAnomalies;

  if (loading) {
    return (
      <Box sx={{ minHeight: 360, display: "grid", placeItems: "center" }}>
        <CircularProgress sx={{ color: "#0d9488" }} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      {/* Top Action Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          flexWrap: "wrap",
          gap: 2,
          mb: 2.5
        }}
      >
        <Box>
          <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
            <Typography
              variant="h4"
              fontWeight={780}
              color="#102a43"
              letterSpacing={-0.7}
            >
              Dashboard
            </Typography>
            {report && (
              <Chip
                size="small"
                color="success"
                variant="outlined"
                label={`AI Report · ${formatDate(report.created_at)}`}
                sx={{ fontWeight: 600, fontSize: 11.5 }}
              />
            )}
          </Stack>
          <Typography color="#64748b" fontSize={13.5} sx={{ mt: 0.4 }}>
            Financial overview, budgets, and AI-powered spending analysis.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap">
          {report && (
            <Button
              variant="text"
              size="small"
              startIcon={<History />}
              onClick={() => navigate("/history")}
              sx={{
                textTransform: "none",
                color: "#475569",
                fontWeight: 600,
                borderRadius: 2
              }}
            >
              History
            </Button>
          )}
          <Button
            variant="outlined"
            size="small"
            startIcon={<Refresh />}
            onClick={fetchDashboardData}
            disabled={running || recovering}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              borderColor: "#cbd5e1",
              color: "#334155",
              fontWeight: 600
            }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={
              running ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <AutoAwesome />
              )
            }
            onClick={runAnalysis}
            disabled={running || recovering || Boolean(pendingExecutionId)}
            sx={{
              textTransform: "none",
              background: "#0d9488",
              borderRadius: 2,
              px: 2.2,
              py: 0.9,
              fontWeight: 650,
              boxShadow: "0 4px 12px rgba(13,148,136,0.22)",
              "&:hover": { background: "#0f766e" }
            }}
          >
            {running ? "Analyzing..." : "Run AI Analysis"}
          </Button>
        </Stack>
      </Box>

      {/* Banners */}
      {pendingExecutionId && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2.5,
            border: "1px solid #f0dfbd",
            background: "#fffaf0",
            borderRadius: 2.5
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            gap={2}
          >
            <Box>
              <Typography fontWeight={700} fontSize={14} color="#8a5a13">
                Previous analysis is awaiting recovery
              </Typography>
              <Typography color="text.secondary" fontSize={12.5} sx={{ mt: 0.3 }}>
                Execution ID: {pendingExecutionId}
              </Typography>
            </Box>
            <Button
              variant="contained"
              size="small"
              onClick={recoverAnalysis}
              disabled={recovering || running}
              startIcon={
                recovering ? (
                  <CircularProgress size={15} color="inherit" />
                ) : (
                  <Refresh />
                )
              }
              sx={{
                background: "#b7791f",
                borderRadius: 2,
                textTransform: "none",
                "&:hover": { background: "#966016" }
              }}
            >
              {recovering ? "Recovering..." : "Recover Analysis"}
            </Button>
          </Stack>
        </Paper>
      )}

      {(running || recovering) && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2.5,
            border: "1px solid #ccfbf1",
            background: "#f0fdfa",
            borderRadius: 2.5
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <CircularProgress size={20} sx={{ color: "#0d9488" }} />
            <Typography fontWeight={600} fontSize={13.5} color="#115e59">
              {running
                ? "Lyzr AI is analyzing your finances. Please wait..."
                : "Recovering your completed AI analysis..."}
            </Typography>
          </Stack>
          <LinearProgress
            sx={{
              mt: 1.5,
              borderRadius: 2,
              bgcolor: "#ccfbf1",
              "& .MuiLinearProgress-bar": { bgcolor: "#0d9488" }
            }}
          />
        </Paper>
      )}

      {dataError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {dataError}
        </Alert>
      )}
      {analysisError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {analysisError}
        </Alert>
      )}
      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess("")}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {success}
        </Alert>
      )}

      {/* ROW 1: Highlighted Executive KPI Strip */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)"
          },
          gap: 2
        }}
      >
        {/* Hero Card: Available Balance */}
        <Paper
          elevation={0}
          sx={{
            p: 2.6,
            borderRadius: 3,
            color: "#fff",
            background:
              "linear-gradient(135deg, #101f35 0%, #0f4c5c 60%, #0d9488 100%)",
            boxShadow: "0 10px 26px rgba(16, 31, 53, 0.16)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: 148
          }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography
              fontSize={12.5}
              fontWeight={650}
              letterSpacing={0.5}
              sx={{ color: "#99f6e4", textTransform: "uppercase" }}
            >
              Available Balance
            </Typography>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "rgba(255,255,255,0.14)",
                display: "grid",
                placeItems: "center"
              }}
            >
              <AccountBalanceWallet sx={{ fontSize: 20, color: "#fff" }} />
            </Box>
          </Box>

          <Box sx={{ mt: 1.5 }}>
            <Typography
              fontSize={{ xs: 26, xl: 29 }}
              fontWeight={800}
              letterSpacing={-0.6}
              sx={{ overflowWrap: "anywhere" }}
            >
              {currency(summary.balance)}
            </Typography>
            <Typography fontSize={12} sx={{ color: "#cbd5e1", mt: 0.4 }}>
              Net balance after expenses
            </Typography>
          </Box>
        </Paper>

        {/* Highlighted Card: Total Income */}
        <Paper
          elevation={0}
          sx={{
            p: 2.6,
            borderRadius: 3,
            border: "1px solid #bbf7d0",
            borderLeft: "4px solid #16a34a",
            background: "linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: 148
          }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography
              fontSize={12.5}
              fontWeight={700}
              letterSpacing={0.4}
              sx={{ color: "#15803d", textTransform: "uppercase" }}
            >
              Total Income
            </Typography>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "#dcfce7",
                color: "#15803d",
                display: "grid",
                placeItems: "center"
              }}
            >
              <TrendingUp sx={{ fontSize: 20 }} />
            </Box>
          </Box>

          <Box sx={{ mt: 1.5 }}>
            <Typography
              fontSize={{ xs: 24, xl: 27 }}
              fontWeight={800}
              color="#14532d"
              letterSpacing={-0.5}
              sx={{ overflowWrap: "anywhere" }}
            >
              {currency(summary.income)}
            </Typography>
            <Typography fontSize={12} color="#64748b" sx={{ mt: 0.4 }}>
              {summary.income > 0
                ? `${Math.max(
                    0,
                    Math.round((summary.balance / summary.income) * 100)
                  )}% retained`
                : "No income recorded yet"}
            </Typography>
          </Box>
        </Paper>

        {/* Highlighted Card: Monthly Budget Set */}
        <Paper
          elevation={0}
          sx={{
            p: 2.6,
            borderRadius: 3,
            border: "1px solid #bfdbfe",
            borderLeft: "4px solid #2457d6",
            background: "linear-gradient(180deg, #eff6ff 0%, #ffffff 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: 148
          }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography
              fontSize={12.5}
              fontWeight={700}
              letterSpacing={0.4}
              sx={{ color: "#1d4ed8", textTransform: "uppercase" }}
            >
              Monthly Budget
            </Typography>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "#dbeafe",
                color: "#1d4ed8",
                display: "grid",
                placeItems: "center"
              }}
            >
              <Savings sx={{ fontSize: 20 }} />
            </Box>
          </Box>

          <Box sx={{ mt: 1.5 }}>
            <Typography
              fontSize={{ xs: 24, xl: 27 }}
              fontWeight={800}
              color="#1e3a8a"
              letterSpacing={-0.5}
              sx={{ overflowWrap: "anywhere" }}
            >
              {summary.totalBudget > 0
                ? currency(summary.totalBudget)
                : "Not set"}
            </Typography>
            {summary.totalBudget > 0 ? (
              <Box sx={{ mt: 0.8 }}>
                <LinearProgress
                  variant="determinate"
                  value={summary.budgetUsedPct}
                  color={summary.overBudget ? "error" : "primary"}
                  sx={{ height: 6, borderRadius: 4, bgcolor: "#dbeafe" }}
                />
                <Typography fontSize={11.5} color="#475569" sx={{ mt: 0.5 }}>
                  {summary.overBudget
                    ? `${currency(Math.abs(summary.budgetRemaining))} over budget`
                    : `${currency(summary.budgetRemaining)} left · ${summary.budgetUsedPct.toFixed(0)}% used`}
                </Typography>
              </Box>
            ) : (
              <Button
                size="small"
                onClick={() => navigate("/budgets")}
                sx={{ p: 0, mt: 0.4, textTransform: "none", fontSize: 12 }}
              >
                Set monthly budgets →
              </Button>
            )}
          </Box>
        </Paper>

        {/* Total Expenses Card */}
        <Paper
          elevation={0}
          sx={{
            p: 2.6,
            borderRadius: 3,
            border: "1px solid #e2e8f0",
            borderLeft: "4px solid #e11d48",
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: 148
          }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography
              fontSize={12.5}
              fontWeight={700}
              letterSpacing={0.4}
              sx={{ color: "#be123c", textTransform: "uppercase" }}
            >
              Total Expenses
            </Typography>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "#ffe4e6",
                color: "#be123c",
                display: "grid",
                placeItems: "center"
              }}
            >
              <TrendingDown sx={{ fontSize: 20 }} />
            </Box>
          </Box>

          <Box sx={{ mt: 1.5 }}>
            <Typography
              fontSize={{ xs: 24, xl: 27 }}
              fontWeight={800}
              color="#1e293b"
              letterSpacing={-0.5}
              sx={{ overflowWrap: "anywhere" }}
            >
              {currency(summary.expenses)}
            </Typography>
            <Typography fontSize={12} color="#64748b" sx={{ mt: 0.4 }}>
              Avg {currency(summary.averageExpense)} across{" "}
              {summary.expenseCount} expenses
            </Typography>
          </Box>
        </Paper>
      </Box>

      {/* ROW 2: Single Category Chart + Daily Spending (side-by-side full width) */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
          gap: 2,
          mt: 2
        }}
      >
        {/* Spending by Category */}
        <Paper
          elevation={0}
          sx={{
            p: 2.8,
            border: "1px solid #e2e8f0",
            borderRadius: 3,
            minWidth: 0
          }}
        >
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="flex-start"
            gap={1.5}
            mb={2}
          >
            <Box>
              <Typography fontWeight={750} fontSize={16} color="#102a43">
                Spending by Category
              </Typography>
              <Typography fontSize={12.5} color="#64748b" sx={{ mt: 0.3 }}>
                {chartData.length} categories · Highest:{" "}
                <strong>{highestCategory}</strong>
              </Typography>
            </Box>
          </Box>

          {chartData.length === 0 ? (
            <Box sx={{ py: 8, textAlign: "center" }}>
              <Typography color="text.secondary" fontSize={13.5}>
                No expense categories recorded yet.
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "220px 1fr" },
                gap: 2,
                alignItems: "center"
              }}
            >
              <Box sx={{ height: 220, width: "100%" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {chartData.map((item, index) => (
                        <Cell
                          key={item.category}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name, props) => [
                        `${currency(value)} (${props.payload.percentage}%)`,
                        name
                      ]}
                      contentStyle={{
                        borderRadius: 10,
                        border: "1px solid #e2e8f0"
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Box>

              <Stack spacing={1.2}>
                {chartData.map((item, index) => (
                  <Box key={item.category}>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      gap={1}
                      mb={0.4}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                        <Box
                          sx={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            bgcolor: COLORS[index % COLORS.length],
                            flexShrink: 0
                          }}
                        />
                        <Typography fontSize={12.5} fontWeight={600} color="#334155" noWrap>
                          {item.category}
                        </Typography>
                      </Stack>
                      <Typography fontSize={12.5} fontWeight={700} color="#0f172a" flexShrink={0}>
                        {currency(item.amount)}{" "}
                        <Typography component="span" fontSize={11.5} color="#64748b" fontWeight={500}>
                          ({item.percentage}%)
                        </Typography>
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(item.percentage, 100)}
                      sx={{
                        height: 5,
                        borderRadius: 3,
                        bgcolor: "#f1f5f9",
                        "& .MuiLinearProgress-bar": {
                          bgcolor: COLORS[index % COLORS.length],
                          borderRadius: 3
                        }
                      }}
                    />
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </Paper>

        {/* Daily Spending */}
        <Paper
          elevation={0}
          sx={{
            p: 2.8,
            border: "1px solid #e2e8f0",
            borderRadius: 3,
            minWidth: 0,
            display: "flex",
            flexDirection: "column"
          }}
        >
          <Box mb={2}>
            <Typography fontWeight={750} fontSize={16} color="#102a43">
              Daily Spending
            </Typography>
            <Typography fontSize={12.5} color="#64748b" sx={{ mt: 0.3 }}>
              Expense totals plotted by date.
            </Typography>
          </Box>

          {dailySpending.length === 0 ? (
            <Box sx={{ py: 8, textAlign: "center" }}>
              <Typography color="text.secondary" fontSize={13.5}>
                No daily spending records yet.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ flex: 1, minHeight: 220, width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailySpending}
                  margin={{ top: 6, right: 8, left: 0, bottom: 10 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#edf2f7"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${v}`}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => currency(Number(value))}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #e2e8f0"
                    }}
                  />
                  <Bar
                    dataKey="total_amount"
                    name="Expenses"
                    fill="#2457d6"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}

          {analytics.trend_summary && (
            <Typography
              fontSize={12}
              color="#64748b"
              sx={{ mt: 1.5, pt: 1.5, borderTop: "1px solid #f1f5f9" }}
            >
              {analytics.trend_summary}
            </Typography>
          )}
        </Paper>
      </Box>

      {/* No AI Report Yet Prompt */}
      {!report && (
        <Paper
          elevation={0}
          sx={{
            p: 3.5,
            mt: 2,
            border: "1px dashed #cbd5e1",
            borderRadius: 3,
            background: "#f8fafc",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2.5,
                bgcolor: "#ccfbf1",
                color: "#0f766e",
                display: "grid",
                placeItems: "center",
                flexShrink: 0
              }}
            >
              <Psychology sx={{ fontSize: 28 }} />
            </Box>
            <Box>
              <Typography fontWeight={700} color="#102a43">
                Unlock AI Budget & Anomaly Insights
              </Typography>
              <Typography fontSize={13} color="#64748b">
                Run an AI analysis to get personalized budget recommendations,
                savings opportunities, and anomaly checks.
              </Typography>
            </Box>
          </Stack>
          <Button
            variant="contained"
            startIcon={<AutoAwesome />}
            onClick={runAnalysis}
            disabled={running || recovering || Boolean(pendingExecutionId)}
            sx={{
              textTransform: "none",
              background: "#0d9488",
              borderRadius: 2,
              whiteSpace: "nowrap",
              "&:hover": { background: "#0f766e" }
            }}
          >
            Run First Analysis
          </Button>
        </Paper>
      )}

      {/* ROW 3: Anomaly Check + Wealth Planner */}
      {report && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.15fr 0.85fr' }, gap: 2, mt: 2 }}>
          {/* Compact Anomaly Detection */}
          <Paper
            elevation={0}
            sx={{
              p: 2.8,
              border: "1px solid #e2e8f0",
              borderRadius: 3,
              minWidth: 0,
              display: "flex",
              flexDirection: "column"
            }}
          >
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              gap={1}
              mb={1.5}
            >
              <Typography fontWeight={750} fontSize={16} color="#102a43">
                Anomaly Check
              </Typography>
              <Chip
                size="small"
                icon={
                  flaggedAnomalies.length > 0 ? (
                    <WarningAmber sx={{ fontSize: 15 }} />
                  ) : (
                    <CheckCircleOutlineOutlined sx={{ fontSize: 15 }} />
                  )
                }
                color={flaggedAnomalies.length > 0 ? "warning" : "success"}
                label={
                  flaggedAnomalies.length > 0
                    ? `${flaggedAnomalies.length} flagged`
                    : "All clear"
                }
                sx={{ fontWeight: 650 }}
              />
            </Box>

            {flaggedAnomalies.length === 0 && !showAllAnomalies ? (
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: 2,
                  bgcolor: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  textAlign: "center",
                  my: "auto"
                }}
              >
                <Typography fontWeight={650} fontSize={14} color="#334155">
                  No unusual spending flagged
                </Typography>
                <Typography fontSize={12.5} color="#64748b" sx={{ mt: 0.6 }}>
                  {anomalies.length} expense transactions were checked. More
                  history per category improves detection accuracy.
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.2}>
                {visibleAnomalies.map((item, index) => (
                  <Box
                    key={`${item.description}-${index}`}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor:
                        item.anomaly_status === "anomaly"
                          ? "#fffbeb"
                          : "#f8fafc",
                      border:
                        item.anomaly_status === "anomaly"
                          ? "1px solid #fde68a"
                          : "1px solid #e2e8f0"
                    }}
                  >
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      gap={1}
                    >
                      <Typography fontWeight={700} fontSize={13} color="#0f172a">
                        {item.description}
                      </Typography>
                      <Typography fontWeight={700} fontSize={13} color="#0f172a">
                        {currency(item.amount)}
                      </Typography>
                    </Box>
                    <Typography fontSize={11.5} color="#64748b">
                      {item.category} · {formatDate(item.date)} ·{" "}
                      {(item.anomaly_status || "unknown").replaceAll("_", " ")}
                    </Typography>
                    <Typography fontSize={12} color="#475569" sx={{ mt: 0.5 }}>
                      {item.reason}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}

            {anomalies.length > 0 && (
              <Button
                size="small"
                endIcon={showAllAnomalies ? <ExpandLess /> : <ExpandMore />}
                onClick={() => setShowAllAnomalies((prev) => !prev)}
                sx={{
                  mt: 1.5,
                  alignSelf: "flex-start",
                  textTransform: "none",
                  color: "#475569",
                  fontWeight: 600
                }}
              >
                {showAllAnomalies
                  ? "Show fewer"
                  : `Inspect all ${anomalies.length} checked transactions`}
              </Button>
            )}
          </Paper>

          {/* Wealth Planner Callout Card */}
          <Paper
            elevation={0}
            sx={{
              p: 2.8,
              border: "1px solid #99f6e4",
              borderRadius: 3,
              background: "linear-gradient(180deg, #f0fdfa 0%, #ffffff 100%)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 2
            }}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                <TrendingUp sx={{ color: "#0d9488", fontSize: 20 }} />
                <Typography fontWeight={750} fontSize={16} color="#102a43">
                  Wealth Planner
                </Typography>
              </Stack>
              <Typography fontSize={13} color="#475569" lineHeight={1.6}>
                Explore your <strong>Budget Insights</strong>, surplus{" "}
                <strong>Investment Opportunities</strong> (stocks, REITs & live
                market news), and your monthly <strong>Savings Planner</strong>.
              </Typography>
            </Box>

            <Button
              variant="contained"
              onClick={() => navigate("/wealth-planner")}
              sx={{
                alignSelf: "flex-start",
                textTransform: "none",
                background: "#0d9488",
                borderRadius: 2,
                px: 2.2,
                fontWeight: 650,
                "&:hover": { background: "#0f766e" }
              }}
            >
              Open Wealth Planner →
            </Button>
          </Paper>
        </Box>
      )}

      {/* Slim Expandable Technical Details (keeps dashboard clean & uncluttered) */}
      {report &&
        (classifiedTransactions.length > 0 || informationGaps.length > 0) && (
          <Stack spacing={1.5} mt={2}>
            {informationGaps.length > 0 && (
              <Paper
                elevation={0}
                sx={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 2.5,
                  bgcolor: "#fffdf7",
                  overflow: "hidden"
                }}
              >
                <Box
                  onClick={() => setShowInfoGaps((prev) => !prev)}
                  sx={{
                    px: 2.5,
                    py: 1.4,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between"
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <InfoOutlined sx={{ fontSize: 18, color: "#b45309" }} />
                    <Typography fontSize={13} fontWeight={650} color="#92400e">
                      Analysis Notes & Data Limitations ({informationGaps.length})
                    </Typography>
                  </Stack>
                  {showInfoGaps ? (
                    <ExpandLess sx={{ color: "#92400e" }} />
                  ) : (
                    <ExpandMore sx={{ color: "#92400e" }} />
                  )}
                </Box>
                <Collapse in={showInfoGaps}>
                  <Divider />
                  <Box
                    sx={{
                      px: 2.5,
                      py: 1.8,
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                      gap: 1.2
                    }}
                  >
                    {informationGaps.map((item, idx) => (
                      <Typography key={idx} fontSize={12.5} color="#78350f">
                        • {item}
                      </Typography>
                    ))}
                  </Box>
                </Collapse>
              </Paper>
            )}

            {classifiedTransactions.length > 0 && (
              <Paper
                elevation={0}
                sx={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 2.5,
                  overflow: "hidden"
                }}
              >
                <Box
                  onClick={() => setShowClassification((prev) => !prev)}
                  sx={{
                    px: 2.5,
                    py: 1.4,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between"
                  }}
                >
                  <Typography fontSize={13} fontWeight={650} color="#334155">
                    AI Transaction Classification ({classifiedTransactions.length})
                  </Typography>
                  {showClassification ? (
                    <ExpandLess sx={{ color: "#64748b" }} />
                  ) : (
                    <ExpandMore sx={{ color: "#64748b" }} />
                  )}
                </Box>
                <Collapse in={showClassification}>
                  <Divider />
                  <TableContainer>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: "#f8fafc" }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                          <TableCell sx={{ fontWeight: 700 }} align="right">
                            Amount
                          </TableCell>
                          <TableCell sx={{ fontWeight: 700 }} align="right">
                            Status
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {classifiedTransactions.map((item, index) => (
                          <TableRow key={`${item.description}-${index}`}>
                            <TableCell>{item.description}</TableCell>
                            <TableCell>{item.category}</TableCell>
                            <TableCell>
                              <Chip
                                size="small"
                                label={item.transaction_type || "—"}
                                sx={{ textTransform: "capitalize" }}
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {currency(item.amount)}
                            </TableCell>
                            <TableCell align="right">
                              <Chip
                                size="small"
                                color={
                                  item.classification_status === "classified"
                                    ? "success"
                                    : "default"
                                }
                                label={item.classification_status || "Available"}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Collapse>
              </Paper>
            )}
          </Stack>
        )}
    </Box>
  );
}

export default Insights;
