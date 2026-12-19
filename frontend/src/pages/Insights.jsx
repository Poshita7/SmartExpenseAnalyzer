
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography
} from "@mui/material";
import {
  AutoAwesome,
  Analytics,
  TrendingUp,
  AccountBalanceWallet,
  WarningAmber,
  Refresh,
  Savings,
  Psychology
} from "@mui/icons-material";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const COLORS = [
  "#2457d6",
  "#16a085",
  "#f39c12",
  "#8e63ce",
  "#e76f51",
  "#3498db",
  "#607d8b"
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

function SummaryCard({ title, value, icon, color, background }) {
  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid #e7edf5",
        borderRadius: 3
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Box display="flex" justifyContent="space-between">
          <Typography color="text.secondary" fontSize={13}>
            {title}
          </Typography>

          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              background,
              color,
              display: "grid",
              placeItems: "center"
            }}
          >
            {icon}
          </Box>
        </Box>

        <Typography
          variant="h5"
          fontWeight={700}
          color="#172b4d"
          sx={{ mt: 2, overflowWrap: "anywhere" }}
        >
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

function Insights() {
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [pendingExecutionId, setPendingExecutionId] = useState(
    () => sessionStorage.getItem(PENDING_EXECUTION_KEY) || ""
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const savePendingExecution = (executionId) => {
    sessionStorage.setItem(PENDING_EXECUTION_KEY, executionId);
    setPendingExecutionId(executionId);
  };

  const clearPendingExecution = () => {
    sessionStorage.removeItem(PENDING_EXECUTION_KEY);
    setPendingExecutionId("");
  };

  const fetchLatestAnalysis = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/analysis-history");

      const records = Array.isArray(response.data)
        ? response.data
        : [];

      setHistory(records);
      setReport(records.length > 0 ? records[0] : null);

      return records;
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load your saved AI analysis."
      );

      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLatestAnalysis();
  }, []);

  const runAnalysis = async () => {
    if (pendingExecutionId) {
      setError(
        "An earlier analysis is still pending. Recover it before starting another analysis."
      );
      return;
    }

    try {
      setRunning(true);
      setError("");
      setSuccess("");

      const response = await api.post("/api/analysis/run");

      setReport({
        id: response.data.history_id,
        total_expenses: response.data.total_expenses,
        analysis_result: response.data.analysis_result,
        created_at: new Date().toISOString()
      });

      clearPendingExecution();

      setSuccess("AI expense analysis completed and saved successfully.");

      await fetchLatestAnalysis();

    } catch (err) {
      const detail = err.response?.data?.detail;

      if (
        err.response?.status === 504 &&
        detail?.execution_id
      ) {
        savePendingExecution(detail.execution_id);

        setError(
          "Your analysis is still processing. Your execution ID has been saved. Use Recover Analysis to retrieve the result without starting another workflow."
        );

      } else if (typeof detail === "string") {
        setError(detail);

      } else {
        setError(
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
      setError("");
      setSuccess("");

      const response = await api.post(
        `/api/analysis/save-completed/${encodeURIComponent(
          pendingExecutionId
        )}`
      );

      clearPendingExecution();

      setSuccess(
        response.data?.message ||
        "Your completed AI analysis has been saved successfully."
      );

      await fetchLatestAnalysis();

    } catch (err) {
      const detail = err.response?.data?.detail;

      if (err.response?.status === 409) {
        // The execution was already saved.
        clearPendingExecution();

        setSuccess(
          "This analysis was already saved. Your latest report has been refreshed."
        );

        await fetchLatestAnalysis();

      } else if (err.response?.status === 400) {
        setError(
          typeof detail === "string"
            ? detail
            : "The analysis is not completed yet. Please try recovery again later."
        );

      } else if (err.response?.status === 403) {
        setError(
          "This execution could not be verified for your account. Please contact support."
        );

      } else {
        setError(
          typeof detail === "string"
            ? detail
            : "Unable to recover the analysis right now. Your execution ID has been retained. Please try again."
        );
      }

    } finally {
      setRecovering(false);
    }
  };

  const analysis = report?.analysis_result || {};
  const analytics = analysis.analytics || analysis;

  const classification = analysis.classification || {};

  const classifiedTransactions = Array.isArray(classification.transactions)
    ? classification.transactions
    : [];

  const categoryData = Array.isArray(analytics.category_breakdown)
    ? analytics.category_breakdown
    : [];

  const anomalies = Array.isArray(
    analysis.anomalies || analytics.anomalies
  )
    ? analysis.anomalies || analytics.anomalies
    : [];

  const budgetRecommendations = Array.isArray(
    analysis.budget_recommendations
  )
    ? analysis.budget_recommendations
    : [];

  const generalRecommendations = Array.isArray(
    analysis.general_recommendations
  )
    ? analysis.general_recommendations
    : [];

  const informationGaps = Array.isArray(analysis.information_gaps)
    ? analysis.information_gaps
    : [];

  const expenseCount = Number(analytics.expense_count || 0);

  const totalExpenses = Number(
    analytics.total_expenses ?? report?.total_expenses ?? 0
  );

  const averageExpense = Number(analytics.average_expense || 0);
  const remainingIncome = Number(analytics.remaining_income || 0);

  const highestCategory =
    analytics.highest_spending_category || "Not available";

  const chartData = useMemo(
    () =>
      categoryData.map((item) => ({
        category: item.category,
        amount: Number(item.total_amount || 0),
        percentage: Number(item.percentage || 0)
      })),
    [categoryData]
  );

  const anomalyCount = anomalies.filter(
    (item) => item.anomaly_status === "anomaly"
  ).length;

  if (loading) {
    return (
      <Box sx={{ minHeight: 350, display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        flexWrap="wrap"
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} color="#172b4d">
            AI Insights
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.7 }}>
            Understand your spending with AI-powered financial analysis.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={fetchLatestAnalysis}
            disabled={running || recovering}
            sx={{ borderRadius: 2 }}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={
              running ? (
                <CircularProgress size={17} color="inherit" />
              ) : (
                <AutoAwesome />
              )
            }
            onClick={runAnalysis}
            disabled={running || recovering || Boolean(pendingExecutionId)}
            sx={{
              background: "#2457d6",
              borderRadius: 2,
              px: 2.5,
              "&:hover": { background: "#1946b5" }
            }}
          >
            {running ? "Analyzing..." : "Run AI Analysis"}
          </Button>
        </Stack>
      </Box>

      {pendingExecutionId && (
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            border: "1px solid #f0dfbd",
            background: "#fffaf0",
            borderRadius: 3
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            gap={2}
          >
            <Box>
              <Typography fontWeight={700} color="#8a5a13">
                Previous analysis is awaiting recovery
              </Typography>

              <Typography color="text.secondary" fontSize={13} sx={{ mt: 0.5 }}>
                Your execution ID has been retained. Recover the completed
                result instead of starting another Lyzr workflow.
              </Typography>

              <Typography
                fontSize={12}
                color="text.secondary"
                sx={{ mt: 1, overflowWrap: "anywhere" }}
              >
                Execution ID: {pendingExecutionId}
              </Typography>
            </Box>

            <Button
              variant="contained"
              onClick={recoverAnalysis}
              disabled={recovering || running}
              startIcon={
                recovering ? (
                  <CircularProgress size={17} color="inherit" />
                ) : (
                  <Refresh />
                )
              }
              sx={{
                background: "#b7791f",
                borderRadius: 2,
                whiteSpace: "nowrap",
                "&:hover": { background: "#966016" }
              }}
            >
              {recovering ? "Recovering..." : "Recover Analysis"}
            </Button>
          </Stack>
        </Paper>
      )}

      {running && (
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            border: "1px solid #dce6fa",
            borderRadius: 3
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <CircularProgress size={23} />
            <Box>
              <Typography fontWeight={700} color="#172b4d">
                Your financial data is being analyzed
              </Typography>

              <Typography color="text.secondary" fontSize={13}>
                Lyzr AI is processing your transactions and generating insights.
                Please don't start another analysis.
              </Typography>
            </Box>
          </Stack>

          <LinearProgress sx={{ mt: 2, borderRadius: 2 }} />
        </Paper>
      )}

      {recovering && (
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            border: "1px solid #dce6fa",
            borderRadius: 3
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <CircularProgress size={23} />

            <Box>
              <Typography fontWeight={700} color="#172b4d">
                Recovering your analysis
              </Typography>

              <Typography color="text.secondary" fontSize={13}>
                Checking the existing Lyzr execution and saving its completed
                result.
              </Typography>
            </Box>
          </Stack>
        </Paper>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}

      {!report ? (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 6 },
            textAlign: "center",
            border: "1px solid #e7edf5",
            borderRadius: 3
          }}
        >
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "#edf2ff",
              color: "#2457d6",
              display: "grid",
              placeItems: "center",
              mx: "auto",
              mb: 2
            }}
          >
            <Psychology sx={{ fontSize: 36 }} />
          </Box>

          <Typography variant="h5" fontWeight={700} color="#172b4d">
            Your AI insights are waiting
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ maxWidth: 480, mx: "auto", mt: 1, mb: 3 }}
          >
            Run your first AI analysis to understand your spending habits,
            identify unusual expenses and receive budget recommendations.
          </Typography>

          <Button
            variant="contained"
            startIcon={<AutoAwesome />}
            onClick={runAnalysis}
            disabled={running || recovering || Boolean(pendingExecutionId)}
            sx={{ background: "#2457d6", borderRadius: 2 }}
          >
            Generate My First Analysis
          </Button>
        </Paper>
      ) : (
        <>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              mb: 3,
              border: "1px solid #e7edf5",
              borderRadius: 3
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              gap={1}
            >
              <Box>
                <Typography fontWeight={700} color="#172b4d">
                  Latest Analysis Report
                </Typography>

                <Typography fontSize={13} color="text.secondary">
                  Generated on {formatDate(report.created_at)}
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center">
                <Chip size="small" color="success" label="Saved" />

                <Button
                  size="small"
                  onClick={() => navigate("/history")}
                >
                  View History
                </Button>
              </Stack>
            </Stack>
          </Paper>

          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6} xl={3}>
              <SummaryCard
                title="Total Expenses"
                value={currency(totalExpenses)}
                icon={<TrendingUp />}
                color="#d45c5c"
                background="#fff0ef"
              />
            </Grid>

            <Grid item xs={12} sm={6} xl={3}>
              <SummaryCard
                title="Average Expense"
                value={currency(averageExpense)}
                icon={<Analytics />}
                color="#2457d6"
                background="#edf2ff"
              />
            </Grid>

            <Grid item xs={12} sm={6} xl={3}>
              <SummaryCard
                title="Remaining Income"
                value={currency(remainingIncome)}
                icon={<AccountBalanceWallet />}
                color="#16865b"
                background="#e6f6ee"
              />
            </Grid>

            <Grid item xs={12} sm={6} xl={3}>
              <SummaryCard
                title="Unusual Transactions"
                value={String(anomalyCount)}
                icon={<WarningAmber />}
                color="#d28a20"
                background="#fff6e6"
              />
            </Grid>
          </Grid>

          <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
            <Grid item xs={12} lg={7}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  border: "1px solid #e7edf5",
                  borderRadius: 3,
                  height: "100%"
                }}
              >
                <Typography fontWeight={700} fontSize={17} color="#172b4d">
                  Category-wise Spending
                </Typography>

                <Typography color="text.secondary" fontSize={13} sx={{ mt: 0.5 }}>
                  How your expenses are distributed across categories.
                </Typography>

                {chartData.length === 0 ? (
                  <Box sx={{ py: 7, textAlign: "center" }}>
                    <Typography color="text.secondary">
                      No category breakdown available in this report.
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ height: 320, mt: 2 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="48%"
                          outerRadius={105}
                          label={({ category, percentage }) =>
                            `${category} (${percentage}%)`
                          }
                        >
                          {chartData.map((item, index) => (
                            <Cell
                              key={item.category}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip formatter={(value) => currency(value)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} lg={5}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  border: "1px solid #e7edf5",
                  borderRadius: 3,
                  height: "100%"
                }}
              >
                <Typography fontWeight={700} fontSize={17} color="#172b4d">
                  Spending Overview
                </Typography>

                <Box sx={{ mt: 3 }}>
                  <Typography color="text.secondary" fontSize={13}>
                    Highest spending category
                  </Typography>

                  <Typography
                    variant="h5"
                    fontWeight={700}
                    color="#2457d6"
                    sx={{ mt: 0.5 }}
                  >
                    {highestCategory}
                  </Typography>
                </Box>

                <Divider sx={{ my: 2.5 }} />

                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography color="text.secondary" fontSize={13}>
                    Expense transactions
                  </Typography>
                  <Typography fontWeight={700}>{expenseCount}</Typography>
                </Box>

                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography color="text.secondary" fontSize={13}>
                    Categories analyzed
                  </Typography>
                  <Typography fontWeight={700}>{categoryData.length}</Typography>
                </Box>

                <Box display="flex" justifyContent="space-between">
                  <Typography color="text.secondary" fontSize={13}>
                    Unusual transactions
                  </Typography>

                  <Typography
                    fontWeight={700}
                    color={anomalyCount ? "error.main" : "success.main"}
                  >
                    {anomalyCount}
                  </Typography>
                </Box>

                {analytics.trend_summary && (
                  <>
                    <Divider sx={{ my: 2.5 }} />

                    <Typography fontWeight={600} fontSize={13}>
                      Spending trend
                    </Typography>

                    <Typography color="text.secondary" fontSize={13} sx={{ mt: 1 }}>
                      {analytics.trend_summary}
                    </Typography>
                  </>
                )}
              </Paper>
            </Grid>
          </Grid>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              mt: 2.5,
              border: "1px solid #e7edf5",
              borderRadius: 3
            }}
          >
            <Typography fontWeight={700} fontSize={17} color="#172b4d">
              Daily Spending
            </Typography>

            {Array.isArray(analytics.daily_spending) &&
            analytics.daily_spending.length > 0 ? (
              <Box sx={{ height: 280, mt: 2 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.daily_spending}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={(value) => `₹${value}`} />
                    <Tooltip formatter={(value) => currency(value)} />
                    <Bar
                      dataKey="total_amount"
                      name="Daily expenses"
                      fill="#2457d6"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            ) : (
              <Typography color="text.secondary" sx={{ py: 4 }}>
                Daily spending information is not available in this report.
              </Typography>
            )}
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              mt: 2.5,
              border: "1px solid #e7edf5",
              borderRadius: 3
            }}
          >
            <Typography fontWeight={700} fontSize={17} color="#172b4d">
              AI Expense Classification
            </Typography>

            {classifiedTransactions.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 3 }}>
                Classification details are not available in this report.
              </Typography>
            ) : (
              <Box sx={{ overflowX: "auto", mt: 2 }}>
                <Box sx={{ minWidth: 600 }}>
                  <Grid container sx={{ pb: 1, borderBottom: "1px solid #edf0f5" }}>
                    <Grid item xs={3}>
                      <Typography fontSize={12} color="text.secondary" fontWeight={700}>
                        Description
                      </Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography fontSize={12} color="text.secondary" fontWeight={700}>
                        Category
                      </Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography fontSize={12} color="text.secondary" fontWeight={700}>
                        Type
                      </Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography fontSize={12} color="text.secondary" fontWeight={700}>
                        Amount
                      </Typography>
                    </Grid>
                    <Grid item xs={3}>
                      <Typography fontSize={12} color="text.secondary" fontWeight={700}>
                        Status
                      </Typography>
                    </Grid>
                  </Grid>

                  {classifiedTransactions.map((item, index) => (
                    <Grid
                      container
                      key={`${item.description}-${index}`}
                      alignItems="center"
                      sx={{ py: 1.5, borderBottom: "1px solid #edf0f5" }}
                    >
                      <Grid item xs={3}>
                        <Typography fontSize={13}>{item.description}</Typography>
                      </Grid>
                      <Grid item xs={2}>
                        <Typography fontSize={13}>{item.category}</Typography>
                      </Grid>
                      <Grid item xs={2}>
                        <Chip size="small" label={item.transaction_type || "—"} />
                      </Grid>
                      <Grid item xs={2}>
                        <Typography fontSize={13} fontWeight={600}>
                          {currency(item.amount)}
                        </Typography>
                      </Grid>
                      <Grid item xs={3}>
                        <Chip
                          size="small"
                          color={item.classification_status === "classified" ? "success" : "default"}
                          label={item.classification_status || "Available"}
                        />
                      </Grid>
                    </Grid>
                  ))}
                </Box>
              </Box>
            )}
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              mt: 2.5,
              border: "1px solid #e7edf5",
              borderRadius: 3
            }}
          >
            <Typography fontWeight={700} fontSize={17} color="#172b4d">
              Anomaly Detection
            </Typography>

            <Typography color="text.secondary" fontSize={13} sx={{ mt: 0.5, mb: 2 }}>
              AI assessment of unusual transaction patterns.
            </Typography>

            {anomalies.length === 0 ? (
              <Typography color="text.secondary">
                No anomaly information available.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {anomalies.map((item, index) => (
                  <Box
                    key={`${item.description}-${index}`}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      background: "#f8faff",
                      border: "1px solid #edf0f5"
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      gap={1}
                    >
                      <Box>
                        <Typography fontWeight={700} fontSize={14}>
                          {item.description}
                        </Typography>

                        <Typography color="text.secondary" fontSize={12}>
                          {item.category} · {formatDate(item.date)}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography fontWeight={700} fontSize={14}>
                          {currency(item.amount)}
                        </Typography>

                        <Chip
                          size="small"
                          color={item.anomaly_status === "anomaly" ? "warning" : "default"}
                          label={(item.anomaly_status || "unknown").replaceAll("_", " ")}
                        />
                      </Stack>
                    </Stack>

                    <Typography fontSize={13} color="text.secondary" sx={{ mt: 1 }}>
                      {item.reason}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              mt: 2.5,
              border: "1px solid #e7edf5",
              borderRadius: 3
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" mb={2}>
              <Savings color="primary" />

              <Typography fontWeight={700} fontSize={17} color="#172b4d">
                AI Budget Recommendations
              </Typography>
            </Stack>

            {budgetRecommendations.length === 0 ? (
              <Typography color="text.secondary">
                No budget recommendations available in this report.
              </Typography>
            ) : (
              <Grid container spacing={2}>
                {budgetRecommendations.map((item, index) => (
                  <Grid item xs={12} md={6} key={`${item.category}-${index}`}>
                    <Card
                      elevation={0}
                      sx={{
                        height: "100%",
                        border: "1px solid #e7edf5",
                        borderRadius: 2
                      }}
                    >
                      <CardContent>
                        <Typography fontWeight={700} color="#172b4d">
                          {item.category}
                        </Typography>

                        <Grid container spacing={1} sx={{ mt: 1 }}>
                          <Grid item xs={6}>
                            <Typography color="text.secondary" fontSize={12}>
                              Observed spending
                            </Typography>

                            <Typography fontWeight={700}>
                              {currency(item.current_spending)}
                            </Typography>
                          </Grid>

                          <Grid item xs={6}>
                            <Typography color="text.secondary" fontSize={12}>
                              Suggested budget
                            </Typography>

                            <Typography fontWeight={700} color="#2457d6">
                              {currency(item.recommended_budget)}
                            </Typography>
                          </Grid>
                        </Grid>

                        <Typography fontSize={12} color="text.secondary" sx={{ mt: 1 }}>
                          Potential savings: {currency(item.potential_savings)}
                        </Typography>

                        <Divider sx={{ my: 1.5 }} />

                        <Typography fontSize={13} color="text.secondary">
                          {item.reason}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              mt: 2.5,
              border: "1px solid #e7edf5",
              borderRadius: 3
            }}
          >
            <Typography fontWeight={700} fontSize={17} color="#172b4d">
              General Recommendations
            </Typography>

            {generalRecommendations.length === 0 ? (
              <Typography color="text.secondary" sx={{ mt: 2 }}>
                No general recommendations available in this report.
              </Typography>
            ) : (
              <Stack spacing={1.5} sx={{ mt: 2 }}>
                {generalRecommendations.map((item, index) => (
                  <Box key={index} display="flex" gap={1.5}>
                    <Chip
                      size="small"
                      label={index + 1}
                      color="primary"
                    />

                    <Typography fontSize={14} color="#46546a">
                      {item}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}

            {analysis.overall_savings_summary && (
              <>
                <Divider sx={{ my: 2.5 }} />

                <Typography fontWeight={700} fontSize={14}>
                  Overall Savings Summary
                </Typography>

                <Typography
                  color="text.secondary"
                  fontSize={14}
                  sx={{ mt: 1, lineHeight: 1.8 }}
                >
                  {analysis.overall_savings_summary}
                </Typography>
              </>
            )}
          </Paper>

          {informationGaps.length > 0 && (
            <Paper
              elevation={0}
              sx={{
                p: 3,
                mt: 2.5,
                border: "1px solid #f0dfbd",
                background: "#fffaf0",
                borderRadius: 3
              }}
            >
              <Typography fontWeight={700} fontSize={17} color="#8a5a13">
                Information Gaps
              </Typography>

              <Typography color="text.secondary" fontSize={13} sx={{ mt: 0.5, mb: 2 }}>
                Keep these limitations in mind when interpreting your analysis.
              </Typography>

              <Stack spacing={1.5}>
                {informationGaps.map((item, index) => (
                  <Typography key={index} fontSize={13} color="#72562f">
                    • {item}
                  </Typography>
                ))}
              </Stack>
            </Paper>
          )}

          <Box display="flex" justifyContent="flex-end" mt={3}>
            <Button
              variant="outlined"
              onClick={() => navigate("/history")}
              sx={{ borderRadius: 2 }}
            >
              View All Analysis Reports
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}

export default Insights;
