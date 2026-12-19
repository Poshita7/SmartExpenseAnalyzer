
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography
} from "@mui/material";
import {
  History as HistoryIcon,
  Visibility,
  Assessment,
  CalendarMonth,
  AccountBalanceWallet
} from "@mui/icons-material";
import api from "../services/api";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(amount || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

function History() {
  const [records, setRecords] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/analysis-history");

      setRecords(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to retrieve your analysis history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const result = selected?.analysis_result || {};
  const analytics = result.analytics || result;

  const classification = result.classification || {};
  const classifiedTransactions = Array.isArray(classification.transactions)
    ? classification.transactions
    : [];

  const categories = Array.isArray(analytics.category_breakdown)
    ? analytics.category_breakdown
    : [];

  const anomalies = Array.isArray(result.anomalies || analytics.anomalies)
    ? result.anomalies || analytics.anomalies
    : [];

  const budgetRecommendations = Array.isArray(result.budget_recommendations)
    ? result.budget_recommendations
    : [];

  const generalRecommendations = Array.isArray(result.general_recommendations)
    ? result.general_recommendations
    : [];

  const informationGaps = Array.isArray(result.information_gaps)
    ? result.information_gaps
    : [];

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
            Analysis History
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.7 }}>
            Access your previously generated AI expense reports.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<HistoryIcon />}
          onClick={fetchHistory}
          sx={{ borderRadius: 2 }}
        >
          Refresh History
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ minHeight: 300, display: "grid", placeItems: "center" }}>
          <CircularProgress />
        </Box>
      ) : records.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            border: "1px solid #e7edf5",
            borderRadius: 3
          }}
        >
          <Assessment sx={{ fontSize: 55, color: "#9aabc4", mb: 1 }} />

          <Typography variant="h6" fontWeight={700} color="#172b4d">
            No analysis reports yet
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Your completed AI expense analyses will appear here.
          </Typography>
        </Paper>
      ) : (
        <>
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6}>
              <Card
                elevation={0}
                sx={{ border: "1px solid #e7edf5", borderRadius: 3 }}
              >
                <CardContent>
                  <Stack direction="row" justifyContent="space-between">
                    <Box>
                      <Typography fontSize={13} color="text.secondary">
                        Saved Reports
                      </Typography>
                      <Typography variant="h4" fontWeight={700} color="#172b4d" sx={{ mt: 1 }}>
                        {records.length}
                      </Typography>
                    </Box>
                    <HistoryIcon sx={{ fontSize: 35, color: "#2457d6" }} />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6}>
              <Card
                elevation={0}
                sx={{ border: "1px solid #e7edf5", borderRadius: 3 }}
              >
                <CardContent>
                  <Stack direction="row" justifyContent="space-between">
                    <Box>
                      <Typography fontSize={13} color="text.secondary">
                        Latest Report Expenses
                      </Typography>
                      <Typography variant="h4" fontWeight={700} color="#172b4d" sx={{ mt: 1 }}>
                        {currency(records[0]?.total_expenses)}
                      </Typography>
                    </Box>
                    <AccountBalanceWallet sx={{ fontSize: 35, color: "#16865b" }} />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Stack spacing={2}>
            {records.map((record, index) => {
              const savedResult = record.analysis_result || {};
              const savedAnalytics = savedResult.analytics || savedResult;

              const expenseCount = Number(
                savedAnalytics.expense_count || 0
              );

              return (
                <Paper
                  key={record.id}
                  elevation={0}
                  sx={{
                    p: 2.5,
                    border: "1px solid #e7edf5",
                    borderRadius: 3
                  }}
                >
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "flex-start", sm: "center" }}
                    gap={2}
                  >
                    <Box flex={1}>
                      <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                        <Typography fontWeight={700} color="#172b4d">
                          Analysis Report #{record.id}
                        </Typography>

                        {index === 0 && (
                          <Chip
                            label="Latest"
                            size="small"
                            color="primary"
                          />
                        )}
                      </Stack>

                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={{ xs: 0.5, sm: 2 }}
                        flexWrap="wrap"
                      >
                        <Stack direction="row" spacing={0.7} alignItems="center">
                          <CalendarMonth sx={{ fontSize: 16, color: "#718096" }} />
                          <Typography fontSize={13} color="text.secondary">
                            {formatDate(record.created_at)}
                          </Typography>
                        </Stack>

                        <Stack direction="row" spacing={0.7} alignItems="center">
                          <Assessment sx={{ fontSize: 16, color: "#718096" }} />
                          <Typography fontSize={13} color="text.secondary">
                            {expenseCount > 0
                              ? `${expenseCount} expense transactions`
                              : "Saved analysis report"}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Box>

                    <Box textAlign={{ xs: "left", sm: "right" }}>
                      <Typography fontSize={12} color="text.secondary">
                        Total Expenses
                      </Typography>

                      <Typography variant="h6" fontWeight={700} color="#172b4d">
                        {currency(record.total_expenses)}
                      </Typography>

                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<Visibility />}
                        onClick={() => setSelected(record)}
                        sx={{ mt: 1, borderRadius: 2 }}
                      >
                        View Report
                      </Button>
                    </Box>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        </>
      )}

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="md"
      >
        {selected && (
          <>
            <DialogTitle>
              <Typography fontWeight={700} variant="h6" color="#172b4d">
                Analysis Report #{selected.id}
              </Typography>
              <Typography fontSize={12} color="text.secondary">
                Generated on {formatDate(selected.created_at)}
              </Typography>
            </DialogTitle>

            <DialogContent dividers>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6}>
                  <Paper
                    elevation={0}
                    sx={{ p: 2, background: "#f5f7fc", borderRadius: 2 }}
                  >
                    <Typography fontSize={12} color="text.secondary">
                      Total Expenses
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {currency(selected.total_expenses)}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Paper
                    elevation={0}
                    sx={{ p: 2, background: "#f5f7fc", borderRadius: 2 }}
                  >
                    <Typography fontSize={12} color="text.secondary">
                      Average Expense
                    </Typography>
                    <Typography variant="h5" fontWeight={700}>
                      {currency(analytics.average_expense)}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              {analytics.highest_spending_category && (
                <Typography fontSize={14} sx={{ mb: 2 }}>
                  <strong>Highest spending category:</strong>{" "}
                  {analytics.highest_spending_category}
                </Typography>
              )}

              {categories.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    Category Breakdown
                  </Typography>

                  {categories.map((item, index) => (
                    <Box
                      key={`${item.category}-${index}`}
                      display="flex"
                      justifyContent="space-between"
                      gap={2}
                      py={1}
                    >
                      <Typography fontSize={13}>
                        {item.category} ({item.percentage}%)
                      </Typography>
                      <Typography fontSize={13} fontWeight={700}>
                        {currency(item.total_amount)}
                      </Typography>
                    </Box>
                  ))}
                </>
              )}

              {classifiedTransactions.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    Expense Classification
                  </Typography>

                  {classifiedTransactions.map((item, index) => (
                    <Box
                      key={`${item.description}-${index}`}
                      display="flex"
                      justifyContent="space-between"
                      gap={2}
                      py={1}
                      borderBottom="1px solid #edf0f5"
                    >
                      <Box>
                        <Typography fontSize={13} fontWeight={600}>
                          {item.description}
                        </Typography>
                        <Typography fontSize={12} color="text.secondary">
                          {item.category} · {item.transaction_type}
                        </Typography>
                      </Box>
                      <Typography fontSize={13} fontWeight={700}>
                        {currency(item.amount)}
                      </Typography>
                    </Box>
                  ))}
                </>
              )}

              {anomalies.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    Anomaly Detection
                  </Typography>

                  {anomalies.map((item, index) => (
                    <Box
                      key={`${item.description}-${index}`}
                      sx={{
                        p: 1.5,
                        mb: 1,
                        background: "#f8faff",
                        borderRadius: 2
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        gap={1}
                      >
                        <Typography fontSize={13} fontWeight={600}>
                          {item.description}
                        </Typography>
                        <Chip
                          size="small"
                          label={(item.anomaly_status || "unknown").replaceAll("_", " ")}
                          color={item.anomaly_status === "anomaly" ? "warning" : "default"}
                        />
                      </Stack>
                      <Typography fontSize={12} color="text.secondary" sx={{ mt: 0.5 }}>
                        {item.reason}
                      </Typography>
                    </Box>
                  ))}
                </>
              )}

              {budgetRecommendations.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    Budget Recommendations
                  </Typography>

                  {budgetRecommendations.map((item, index) => (
                    <Box key={`${item.category}-${index}`} sx={{ mb: 2 }}>
                      <Typography fontWeight={600} fontSize={14}>
                        {item.category}
                      </Typography>
                      <Typography fontSize={13} color="text.secondary">
                        Current spending: {currency(item.current_spending)}
                        {" · "}
                        Suggested budget: {currency(item.recommended_budget)}
                      </Typography>
                      <Typography fontSize={12} color="text.secondary" sx={{ mt: 0.5 }}>
                        {item.reason}
                      </Typography>
                    </Box>
                  ))}
                </>
              )}

              {generalRecommendations.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    General Recommendations
                  </Typography>

                  {generalRecommendations.map((item, index) => (
                    <Typography
                      key={index}
                      fontSize={13}
                      color="text.secondary"
                      sx={{ mb: 1 }}
                    >
                      {index + 1}. {item}
                    </Typography>
                  ))}
                </>
              )}

              {result.overall_savings_summary && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    Overall Savings Summary
                  </Typography>
                  <Typography fontSize={13} color="text.secondary" lineHeight={1.8}>
                    {result.overall_savings_summary}
                  </Typography>
                </>
              )}

              {informationGaps.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight={700} mb={1}>
                    Information Gaps
                  </Typography>
                  {informationGaps.map((item, index) => (
                    <Typography
                      key={index}
                      fontSize={13}
                      color="text.secondary"
                      sx={{ mb: 1 }}
                    >
                      • {item}
                    </Typography>
                  ))}
                </>
              )}

              {selected.analysis_result?.message && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  {selected.analysis_result.message}
                </Alert>
              )}
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
              <Button
                onClick={() => setSelected(null)}
                variant="contained"
                sx={{ background: "#2457d6", borderRadius: 2 }}
              >
                Close Report
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}

export default History;
