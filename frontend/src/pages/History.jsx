import { useCallback, useEffect, useState } from "react";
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
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Typography
} from "@mui/material";
import {
  AccountBalanceWallet,
  Assessment,
  CalendarMonth,
  CheckCircleOutlineOutlined,
  History as HistoryIcon,
  Refresh,
  Visibility,
  WarningAmber
} from "@mui/icons-material";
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

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/analysis-history");
      setRecords(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to retrieve your analysis history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) {
        await fetchHistory();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchHistory]);

  const result = selected?.report?.analysis_result || {};
  const analytics = result.analytics || result;

  const categories = Array.isArray(analytics.category_breakdown)
    ? analytics.category_breakdown
    : [];

  const anomalies = Array.isArray(result.anomalies || analytics.anomalies)
    ? result.anomalies || analytics.anomalies
    : [];
  const flaggedAnomalies = anomalies.filter(
    (item) => item.anomaly_status === "anomaly"
  );

  const generalRecommendations = Array.isArray(result.general_recommendations)
    ? result.general_recommendations
    : [];

  return (
    <Box sx={{ width: "100%" }}>
      {/* Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        flexWrap="wrap"
        gap={2}
        mb={3}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={780}
            color="#102a43"
            letterSpacing={-0.7}
          >
            Analysis History
          </Typography>
          <Typography color="#64748b" fontSize={13.5} sx={{ mt: 0.4 }}>
            Review your saved AI expense reports.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          size="small"
          startIcon={<Refresh />}
          onClick={fetchHistory}
          sx={{
            textTransform: "none",
            borderRadius: 2,
            borderColor: "#cbd5e1",
            color: "#334155",
            fontWeight: 600
          }}
        >
          Refresh History
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ minHeight: 300, display: "grid", placeItems: "center" }}>
          <CircularProgress sx={{ color: "#0d9488" }} />
        </Box>
      ) : records.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            border: "1px solid #e2e8f0",
            borderRadius: 3
          }}
        >
          <Assessment sx={{ fontSize: 52, color: "#94a3b8", mb: 1 }} />
          <Typography variant="h6" fontWeight={700} color="#102a43">
            No analysis reports yet
          </Typography>
          <Typography color="#64748b" fontSize={13.5} sx={{ mt: 0.8 }}>
            Run an AI analysis from the Dashboard to save your first report.
          </Typography>
        </Paper>
      ) : (
        <>
          {/* Summary Strip (Full-Width CSS Grid) */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
              mb: 3
            }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 2.6,
                border: "1px solid #e2e8f0",
                borderLeft: "4px solid #2457d6",
                borderRadius: 3,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <Box>
                <Typography
                  fontSize={12}
                  fontWeight={700}
                  color="#64748b"
                  letterSpacing={0.5}
                >
                  SAVED REPORTS
                </Typography>
                <Typography
                  fontSize={28}
                  fontWeight={800}
                  color="#102a43"
                  sx={{ mt: 0.5 }}
                >
                  {records.length}
                </Typography>
              </Box>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                  bgcolor: "#eff6ff",
                  color: "#2457d6",
                  display: "grid",
                  placeItems: "center"
                }}
              >
                <HistoryIcon />
              </Box>
            </Paper>

            <Paper
              elevation={0}
              sx={{
                p: 2.6,
                border: "1px solid #e2e8f0",
                borderLeft: "4px solid #0d9488",
                borderRadius: 3,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <Box>
                <Typography
                  fontSize={12}
                  fontWeight={700}
                  color="#64748b"
                  letterSpacing={0.5}
                >
                  LATEST REPORT EXPENSES
                </Typography>
                <Typography
                  fontSize={28}
                  fontWeight={800}
                  color="#102a43"
                  sx={{ mt: 0.5 }}
                >
                  {currency(records[0]?.total_expenses)}
                </Typography>
              </Box>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                  bgcolor: "#f0fdfa",
                  color: "#0d9488",
                  display: "grid",
                  placeItems: "center"
                }}
              >
                <AccountBalanceWallet />
              </Box>
            </Paper>
          </Box>

          {/* Per-User Numbered Report Cards (1..N) */}
          <Stack spacing={1.8}>
            {records.map((record, index) => {
              const userReportNumber = records.length - index;
              const savedResult = record.analysis_result || {};
              const savedAnalytics = savedResult.analytics || savedResult;
              const expenseCount = Number(savedAnalytics.expense_count || 0);
              const topCat = savedAnalytics.highest_spending_category;

              return (
                <Paper
                  key={record.id}
                  elevation={0}
                  sx={{
                    p: 2.5,
                    border:
                      index === 0
                        ? "1px solid #99f6e4"
                        : "1px solid #e2e8f0",
                    borderRadius: 3,
                    bgcolor: index === 0 ? "#fcfffe" : "#ffffff",
                    transition: "all 0.15s ease",
                    "&:hover": {
                      boxShadow: "0 6px 20px rgba(15, 23, 42, 0.05)"
                    }
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: { xs: "column", sm: "row" },
                      justifyContent: "space-between",
                      alignItems: { xs: "flex-start", sm: "center" },
                      gap: 2
                    }}
                  >
                    <Box>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        mb={0.8}
                      >
                        <Typography
                          fontWeight={750}
                          fontSize={16}
                          color="#102a43"
                        >
                          Analysis Report #{userReportNumber}
                        </Typography>
                        {index === 0 && (
                          <Chip
                            label="Latest"
                            size="small"
                            color="primary"
                            sx={{ fontWeight: 700, height: 22 }}
                          />
                        )}
                        {topCat && (
                          <Chip
                            label={`Top: ${topCat}`}
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: 11, height: 22 }}
                          />
                        )}
                      </Stack>

                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={{ xs: 0.6, sm: 2.5 }}
                        flexWrap="wrap"
                      >
                        <Stack direction="row" spacing={0.7} alignItems="center">
                          <CalendarMonth
                            sx={{ fontSize: 16, color: "#64748b" }}
                          />
                          <Typography fontSize={13} color="#64748b">
                            {formatDate(record.created_at)}
                          </Typography>
                        </Stack>

                        <Stack direction="row" spacing={0.7} alignItems="center">
                          <Assessment sx={{ fontSize: 16, color: "#64748b" }} />
                          <Typography fontSize={13} color="#64748b">
                            {expenseCount > 0
                              ? `${expenseCount} expenses analyzed`
                              : "Saved report"}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Box>

                    <Stack
                      direction={{ xs: "row", sm: "column" }}
                      alignItems={{ xs: "center", sm: "flex-end" }}
                      justifyContent="space-between"
                      width={{ xs: "100%", sm: "auto" }}
                      spacing={0.8}
                    >
                      <Box textAlign={{ xs: "left", sm: "right" }}>
                        <Typography fontSize={11.5} color="#64748b">
                          Total Expenses
                        </Typography>
                        <Typography
                          fontSize={20}
                          fontWeight={800}
                          color="#102a43"
                        >
                          {currency(record.total_expenses)}
                        </Typography>
                      </Box>

                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<Visibility />}
                        onClick={() =>
                          setSelected({
                            report: record,
                            number: userReportNumber
                          })
                        }
                        sx={{
                          textTransform: "none",
                          borderRadius: 2,
                          fontWeight: 650,
                          borderColor: "#cbd5e1",
                          color: "#1e293b",
                          "&:hover": {
                            borderColor: "#0d9488",
                            color: "#0d9488",
                            bgcolor: "#f0fdfa"
                          }
                        }}
                      >
                        View Report
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        </>
      )}

      {/* Short & Practical Report Modal */}
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="sm"
      >
        {selected && (
          <>
            <DialogTitle sx={{ pb: 1.5 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography fontWeight={780} fontSize={18} color="#102a43">
                    Analysis Report #{selected.number}
                  </Typography>
                  <Typography fontSize={12} color="#64748b">
                    {formatDate(selected.report.created_at)}
                  </Typography>
                </Box>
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
                      ? `${flaggedAnomalies.length} unusual`
                      : "No anomalies"
                  }
                  sx={{ fontWeight: 650 }}
                />
              </Stack>
            </DialogTitle>

            <DialogContent dividers>
              {/* Compact 3-Metric Summary */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 1.5,
                  mb: 2.5
                }}
              >
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: "#f8fafc",
                    border: "1px solid #e2e8f0"
                  }}
                >
                  <Typography fontSize={11} color="#64748b" fontWeight={600}>
                    TOTAL SPENT
                  </Typography>
                  <Typography fontSize={16} fontWeight={800} color="#102a43">
                    {currency(selected.report.total_expenses)}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: "#f8fafc",
                    border: "1px solid #e2e8f0"
                  }}
                >
                  <Typography fontSize={11} color="#64748b" fontWeight={600}>
                    AVG EXPENSE
                  </Typography>
                  <Typography fontSize={16} fontWeight={800} color="#102a43">
                    {currency(analytics.average_expense)}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: "#f0fdfa",
                    border: "1px solid #ccfbf1"
                  }}
                >
                  <Typography fontSize={11} color="#0f766e" fontWeight={600}>
                    TOP CATEGORY
                  </Typography>
                  <Typography
                    fontSize={15}
                    fontWeight={800}
                    color="#0d9488"
                    noWrap
                  >
                    {analytics.highest_spending_category || "—"}
                  </Typography>
                </Box>
              </Box>

              {/* Top Categories */}
              {categories.length > 0 && (
                <Box mb={2.5}>
                  <Typography
                    fontSize={12}
                    fontWeight={750}
                    color="#334155"
                    letterSpacing={0.4}
                    mb={1.2}
                  >
                    CATEGORY BREAKDOWN
                  </Typography>
                  <Stack spacing={1}>
                    {categories.slice(0, 5).map((item, idx) => (
                      <Box key={`${item.category}-${idx}`}>
                        <Box
                          display="flex"
                          justifyContent="space-between"
                          mb={0.3}
                        >
                          <Typography fontSize={12.5} fontWeight={600}>
                            {item.category}
                          </Typography>
                          <Typography fontSize={12.5} fontWeight={700}>
                            {currency(item.total_amount)} ({item.percentage}%)
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(Number(item.percentage || 0), 100)}
                          sx={{
                            height: 5,
                            borderRadius: 3,
                            bgcolor: "#f1f5f9",
                            "& .MuiLinearProgress-bar": {
                              bgcolor: COLORS[idx % COLORS.length],
                              borderRadius: 3
                            }
                          }}
                        />
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}

              {/* Flagged Anomalies Only */}
              {flaggedAnomalies.length > 0 && (
                <Box mb={2.5}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography
                    fontSize={12}
                    fontWeight={750}
                    color="#b45309"
                    letterSpacing={0.4}
                    mb={1}
                  >
                    UNUSUAL TRANSACTIONS
                  </Typography>
                  <Stack spacing={1}>
                    {flaggedAnomalies.map((item, idx) => (
                      <Box
                        key={`${item.description}-${idx}`}
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          bgcolor: "#fffbeb",
                          border: "1px solid #fde68a"
                        }}
                      >
                        <Box display="flex" justifyContent="space-between">
                          <Typography fontSize={13} fontWeight={700}>
                            {item.description}
                          </Typography>
                          <Typography fontSize={13} fontWeight={700}>
                            {currency(item.amount)}
                          </Typography>
                        </Box>
                        <Typography fontSize={12} color="#78350f" sx={{ mt: 0.3 }}>
                          {item.reason}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}

              {/* Practical Takeaways */}
              {(generalRecommendations.length > 0 ||
                result.overall_savings_summary) && (
                <Box>
                  <Divider sx={{ mb: 2 }} />
                  <Typography
                    fontSize={12}
                    fontWeight={750}
                    color="#334155"
                    letterSpacing={0.4}
                    mb={1}
                  >
                    KEY TAKEAWAYS
                  </Typography>

                  {result.overall_savings_summary && (
                    <Box
                      sx={{
                        p: 1.4,
                        mb: 1.4,
                        borderRadius: 2,
                        bgcolor: "#f0fdfa",
                        border: "1px solid #ccfbf1"
                      }}
                    >
                      <Typography fontSize={12.5} color="#134e4a">
                        {result.overall_savings_summary}
                      </Typography>
                    </Box>
                  )}

                  <Stack spacing={0.9}>
                    {generalRecommendations.slice(0, 3).map((item, idx) => (
                      <Typography
                        key={idx}
                        fontSize={12.5}
                        color="#334155"
                        lineHeight={1.5}
                      >
                        {idx + 1}. {item}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}
            </DialogContent>

            <DialogActions sx={{ px: 2.5, py: 1.5 }}>
              <Button
                onClick={() => setSelected(null)}
                variant="contained"
                size="small"
                sx={{
                  textTransform: "none",
                  bgcolor: "#0d9488",
                  borderRadius: 2,
                  px: 2.5,
                  "&:hover": { bgcolor: "#0f766e" }
                }}
              >
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}

export default History;
