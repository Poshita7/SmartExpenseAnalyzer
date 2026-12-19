import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Typography
} from "@mui/material";
import {
  AccountBalance,
  AccountBalanceWallet,
  Apartment,
  Article,
  AutoAwesome,
  BusinessCenter,
  ErrorOutlineOutlined,
  Insights as InsightsIcon,
  OpenInNew,
  Refresh,
  Savings,
  Shield,
  ShowChart,
  TrendingUp
} from "@mui/icons-material";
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

const ALLOCATION_STYLES = {
  stocks: {
    color: "#2457d6",
    bg: "#eff6ff",
    icon: <ShowChart sx={{ fontSize: 20 }} />,
    shortHint: "Nifty 50 / Sensex ETFs & blue-chips"
  },
  real_estate: {
    color: "#0d9488",
    bg: "#f0fdfa",
    icon: <Apartment sx={{ fontSize: 20 }} />,
    shortHint: "Listed REITs (Embassy, Mindspace, Nexus)"
  },
  fixed_income: {
    color: "#7c3aed",
    bg: "#f5f3ff",
    icon: <AccountBalance sx={{ fontSize: 20 }} />,
    shortHint: "Govt bonds, debt funds & FDs"
  },
  emergency: {
    color: "#d97706",
    bg: "#fffbeb",
    icon: <Shield sx={{ fontSize: 20 }} />,
    shortHint: "Liquid funds & high-yield savings"
  }
};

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
    month: "short"
  });
};

function SectionHeader({ icon, iconBg, iconColor, title, subtitle, badge, action }) {
  return (
    <Box
      display="flex"
      justifyContent="space-between"
      alignItems={{ xs: "flex-start", sm: "center" }}
      flexWrap="wrap"
      gap={1.5}
      mb={2.2}
      pb={1.5}
      borderBottom="1px solid rgba(226, 232, 240, 0.8)"
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: 2.5,
            bgcolor: iconBg,
            color: iconColor,
            display: "grid",
            placeItems: "center",
            flexShrink: 0
          }}
        >
          {icon}
        </Box>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography
              fontWeight={800}
              fontSize={19}
              color="#102a43"
              letterSpacing={-0.3}
            >
              {title}
            </Typography>
            {badge}
          </Stack>
          <Typography fontSize={12.5} fontWeight={600} color="#475569" sx={{ mt: 0.2 }}>
            {subtitle}
          </Typography>
        </Box>
      </Stack>

      {action}
    </Box>
  );
}

function Subheading({ children, color = "#1e293b" }) {
  return (
    <Typography
      fontSize={11.5}
      fontWeight={800}
      letterSpacing={0.7}
      color={color}
      sx={{
        textTransform: "uppercase",
        mb: 1.2,
        display: "inline-block",
        px: 1.1,
        py: 0.35,
        borderRadius: 1.5,
        bgcolor: "#f1f5f9"
      }}
    >
      {children}
    </Typography>
  );
}

function WealthPlanner() {
  const navigate = useNavigate();

  const [investmentData, setInvestmentData] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingNews, setRefreshingNews] = useState(false);
  const [error, setError] = useState("");

  const fetchWealthData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [investmentResult, historyResult] = await Promise.allSettled([
      api.get("/api/investment-insights"),
      api.get("/api/analysis-history")
    ]);

    if (investmentResult.status === "fulfilled") {
      setInvestmentData(investmentResult.value.data);
    } else {
      setInvestmentData(null);
      setError(
        investmentResult.reason?.response?.data?.detail ||
          "Unable to load wealth insights."
      );
    }

    if (historyResult.status === "fulfilled") {
      const records = Array.isArray(historyResult.value.data)
        ? historyResult.value.data
        : [];
      setReport(records.length > 0 ? records[0] : null);
    } else {
      setReport(null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) {
        await fetchWealthData();
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchWealthData]);

  const handleRefreshNews = async () => {
    try {
      setRefreshingNews(true);
      const response = await api.get(
        "/api/investment-insights?refresh_news=true"
      );
      setInvestmentData(response.data);
    } catch {
      // Keep existing data visible
    } finally {
      setRefreshingNews(false);
    }
  };

  const {
    generalRecommendations,
    savingsSummary,
    monthlyIncome,
    monthlySpent,
    remainingIncome,
    savingsRate,
    savingsTargets
  } = useMemo(() => {
    const rawAnalysis = report?.analysis_result || {};
    const recs = Array.isArray(rawAnalysis.general_recommendations)
      ? rawAnalysis.general_recommendations
      : Array.isArray(investmentData?.ai_general_tips)
      ? investmentData.ai_general_tips
      : [];

    const summaryText =
      rawAnalysis.overall_savings_summary ||
      investmentData?.ai_overall_summary ||
      "";

    const income = Number(investmentData?.total_income || 0);
    const spent = Number(investmentData?.total_spent || 0);
    const remaining = Math.max(0, income - spent);
    const rate =
      income > 0 ? Math.max(0, Math.round((remaining / income) * 100)) : 0;

    return {
      generalRecommendations: recs.slice(0, 3),
      savingsSummary: summaryText,
      monthlyIncome: income,
      monthlySpent: spent,
      remainingIncome: remaining,
      savingsRate: rate,
      savingsTargets: {
        targetSavings: income * 0.2,
        wealthShare: remaining * 0.45,
        emergencyShare: remaining * 0.35,
        goalShare: remaining * 0.2
      }
    };
  }, [report, investmentData]);

  if (loading) {
    return (
      <Box sx={{ minHeight: 360, display: "grid", placeItems: "center" }}>
        <CircularProgress sx={{ color: "#0d9488" }} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      {/* Top Page Header */}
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
              fontWeight={800}
              color="#102a43"
              letterSpacing={-0.7}
            >
              Wealth Planner
            </Typography>
            {investmentData?.month && (
              <Chip
                size="small"
                color="primary"
                variant="outlined"
                label={investmentData.month}
                sx={{ fontWeight: 700, fontSize: 11.5 }}
              />
            )}
          </Stack>
          <Typography color="#475569" fontSize={13.5} fontWeight={500} sx={{ mt: 0.4 }}>
            Budget control, surplus investments, and monthly savings targets.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Refresh />}
            onClick={fetchWealthData}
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
            startIcon={<AutoAwesome />}
            onClick={() => navigate("/dashboard")}
            sx={{
              textTransform: "none",
              background: "#0d9488",
              borderRadius: 2,
              px: 2,
              fontWeight: 650,
              "&:hover": { background: "#0f766e" }
            }}
          >
            Dashboard
          </Button>
        </Stack>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {/* 1. BUDGET INSIGHTS */}
      <Paper
        elevation={0}
        sx={{
          p: 2.8,
          border:
            investmentData?.status === "over_budget"
              ? "1px solid #fecdd3"
              : "1px solid #e2e8f0",
          borderTop:
            investmentData?.status === "over_budget"
              ? "4px solid #e11d48"
              : "4px solid #2457d6",
          borderRadius: 3,
          background:
            investmentData?.status === "over_budget"
              ? "linear-gradient(180deg, #fff5f6 0%, #ffffff 100%)"
              : "#ffffff"
        }}
      >
        <SectionHeader
          icon={<InsightsIcon />}
          iconBg={
            investmentData?.status === "over_budget" ? "#ffe4e6" : "#eff6ff"
          }
          iconColor={
            investmentData?.status === "over_budget" ? "#be123c" : "#2457d6"
          }
          title="Budget Insights"
          subtitle="Recommendations for improving spending"
          badge={
            investmentData?.status === "over_budget" ? (
              <Chip
                size="small"
                color="error"
                icon={<ErrorOutlineOutlined sx={{ fontSize: 15 }} />}
                label={`Over by ${currency(investmentData.overspent_amount)}`}
                sx={{ fontWeight: 700 }}
              />
            ) : investmentData?.status === "under_budget" ? (
              <Chip
                size="small"
                color="success"
                icon={<TrendingUp sx={{ fontSize: 15 }} />}
                label={`${currency(investmentData.surplus_amount)} under budget`}
                sx={{ fontWeight: 700 }}
              />
            ) : null
          }
          action={
            <Button
              size="small"
              onClick={() => navigate("/budgets")}
              sx={{ textTransform: "none", fontWeight: 650 }}
            >
              Manage Budgets →
            </Button>
          }
        />

        {!investmentData || investmentData.status === "no_budget" ? (
          <Box
            sx={{
              p: 3,
              borderRadius: 2.5,
              border: "1px dashed #cbd5e1",
              textAlign: "center",
              bgcolor: "#f8fafc"
            }}
          >
            <Typography fontWeight={700} color="#102a43" mb={1.5}>
              Set monthly budgets to unlock Budget Insights & Investment Planning.
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate("/budgets")}
              sx={{ textTransform: "none", borderRadius: 2, bgcolor: "#2457d6" }}
            >
              Create Monthly Budgets
            </Button>
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", lg: "1.15fr 0.85fr" },
              gap: 2.2
            }}
          >
            {/* Left: Utilization + Actionable Tips */}
            <Box
              sx={{
                p: 2.2,
                borderRadius: 2.5,
                bgcolor: "#f8fafc",
                border: "1px solid #e2e8f0"
              }}
            >
              <Subheading
                color={
                  investmentData.status === "over_budget"
                    ? "#be123c"
                    : "#1d4ed8"
                }
              >
                {investmentData.status === "over_budget"
                  ? "Overall Recovery Plan"
                  : "Spending Tips"}
              </Subheading>

              <Box sx={{ mb: 2 }}>
                <Box display="flex" justifyContent="space-between" mb={0.6}>
                  <Typography fontSize={12.5} color="#334155" fontWeight={650}>
                    {currency(investmentData.total_spent)} spent of{" "}
                    {currency(investmentData.total_budget)}
                  </Typography>
                  <Typography
                    fontSize={12.5}
                    fontWeight={800}
                    color={
                      investmentData.status === "over_budget"
                        ? "#be123c"
                        : "#0f766e"
                    }
                  >
                    {investmentData.utilization_pct}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(investmentData.utilization_pct || 0, 100)}
                  color={
                    investmentData.status === "over_budget"
                      ? "error"
                      : "primary"
                  }
                  sx={{ height: 9, borderRadius: 5, bgcolor: "#e2e8f0" }}
                />
              </Box>

              {(() => {
                const tips =
                  investmentData.status === "over_budget" &&
                  Array.isArray(investmentData.action_plan)
                    ? investmentData.action_plan
                    : generalRecommendations;

                if (!tips || tips.length === 0) {
                  return (
                    <Typography fontSize={12.5} color="#64748b">
                      Run AI Analysis on the Dashboard for tailored spending tips.
                    </Typography>
                  );
                }

                return (
                  <Stack spacing={1.1}>
                    {tips.map((tip, idx) => (
                      <Box
                        key={idx}
                        display="flex"
                        gap={1.2}
                        alignItems="flex-start"
                      >
                        <Box
                          sx={{
                            width: 21,
                            height: 21,
                            borderRadius: "50%",
                            bgcolor:
                              investmentData.status === "over_budget"
                                ? "#ffe4e6"
                                : "#dbeafe",
                            color:
                              investmentData.status === "over_budget"
                                ? "#be123c"
                                : "#1d4ed8",
                            fontSize: 11,
                            fontWeight: 800,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            mt: 0.2
                          }}
                        >
                          {idx + 1}
                        </Box>
                        <Typography fontSize={13} color="#334155" lineHeight={1.5}>
                          {tip}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                );
              })()}
            </Box>

            {/* Right: Top Drivers */}
            <Box
              sx={{
                p: 2.2,
                borderRadius: 2.5,
                bgcolor: "#fff",
                border: "1px solid #e2e8f0"
              }}
            >
              <Subheading>Top Spending Drivers</Subheading>

              {(investmentData.top_drivers || []).length === 0 ? (
                <Typography fontSize={13} color="#64748b">
                  No expenses recorded this month.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {(investmentData.top_drivers || []).map((driver, idx) => (
                    <Box key={driver.category}>
                      <Box display="flex" justifyContent="space-between" mb={0.4}>
                        <Typography fontSize={13} fontWeight={650} color="#0f172a">
                          {driver.category}
                        </Typography>
                        <Typography fontSize={13} fontWeight={750} color="#1e293b">
                          {currency(driver.amount)}{" "}
                          <Typography component="span" fontSize={11.5} color="#64748b">
                            ({driver.share_pct}%)
                          </Typography>
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(driver.share_pct, 100)}
                        sx={{
                          height: 7,
                          borderRadius: 4,
                          bgcolor: "#f1f5f9",
                          "& .MuiLinearProgress-bar": {
                            bgcolor: COLORS[idx % COLORS.length],
                            borderRadius: 4
                          }
                        }}
                      />
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Box>
        )}
      </Paper>

      {/* 2. INVESTMENT OPPORTUNITIES */}
      {investmentData &&
        (investmentData.status === "under_budget" ||
          investmentData.status === "on_budget") && (
          <Paper
            elevation={0}
            sx={{
              p: 2.8,
              mt: 2.5,
              border: "1px solid #99f6e4",
              borderTop: "4px solid #0d9488",
              borderRadius: 3,
              background: "linear-gradient(180deg, #f0fdfa 0%, #ffffff 100%)"
            }}
          >
            <SectionHeader
              icon={<TrendingUp />}
              iconBg="#ccfbf1"
              iconColor="#0f766e"
              title="Investment Opportunities"
              subtitle="Where to invest your remaining monthly budget"
              badge={
                investmentData.surplus_amount > 0 && (
                  <Chip
                    size="small"
                    color="success"
                    label={`${currency(investmentData.surplus_amount)} ready to invest`}
                    sx={{ fontWeight: 750 }}
                  />
                )
              }
              action={
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={
                    refreshingNews ? (
                      <CircularProgress size={14} />
                    ) : (
                      <Refresh />
                    )
                  }
                  onClick={handleRefreshNews}
                  disabled={refreshingNews}
                  sx={{
                    textTransform: "none",
                    borderRadius: 2,
                    fontWeight: 650,
                    borderColor: "#99f6e4",
                    color: "#0f766e"
                  }}
                >
                  Refresh News
                </Button>
              }
            />

            {investmentData.surplus_amount > 0 && (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", xl: "1.05fr 1.15fr" },
                  gap: 2.2
                }}
              >
                {/* Left: Asset Allocation */}
                <Box>
                  <Subheading color="#0f766e">
                    Surplus Split ({currency(investmentData.surplus_amount)})
                  </Subheading>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      gap: 1.5
                    }}
                  >
                    {(investmentData.allocation || []).map((slot) => {
                      const style =
                        ALLOCATION_STYLES[slot.key] || ALLOCATION_STYLES.stocks;
                      return (
                        <Box
                          key={slot.key}
                          sx={{
                            p: 2,
                            borderRadius: 2.5,
                            bgcolor: "#fff",
                            border: "1px solid #e2e8f0",
                            display: "flex",
                            flexDirection: "column",
                            gap: 0.9
                          }}
                        >
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Box
                              sx={{
                                width: 34,
                                height: 34,
                                borderRadius: 2,
                                bgcolor: style.bg,
                                color: style.color,
                                display: "grid",
                                placeItems: "center"
                              }}
                            >
                              {style.icon}
                            </Box>
                            <Chip
                              size="small"
                              label={`${slot.percentage}%`}
                              sx={{
                                bgcolor: style.bg,
                                color: style.color,
                                fontWeight: 800,
                                height: 22
                              }}
                            />
                          </Box>

                          <Typography
                            fontSize={13.5}
                            fontWeight={750}
                            color="#0f172a"
                          >
                            {slot.category}
                          </Typography>

                          <Typography
                            fontSize={20}
                            fontWeight={800}
                            color={style.color}
                          >
                            {currency(slot.amount)}
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={slot.percentage}
                            sx={{
                              height: 5,
                              borderRadius: 3,
                              bgcolor: "#f1f5f9",
                              "& .MuiLinearProgress-bar": {
                                bgcolor: style.color,
                                borderRadius: 3
                              }
                            }}
                          />

                          <Typography fontSize={11.5} color="#64748b">
                            {style.shortHint}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>

                {/* Right: Live Market News & Companies */}
                <Box
                  sx={{
                    p: 2.2,
                    borderRadius: 2.5,
                    bgcolor: "#fff",
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    flexDirection: "column"
                  }}
                >
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={1.2}
                  >
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      <Article sx={{ fontSize: 17, color: "#0d9488" }} />
                      <Typography
                        fontSize={11.5}
                        fontWeight={800}
                        letterSpacing={0.6}
                        color="#1e293b"
                      >
                        TRENDING COMPANIES IN NEWS
                      </Typography>
                    </Stack>
                    <Chip
                      size="small"
                      color={
                        investmentData.news_status === "live"
                          ? "success"
                          : "default"
                      }
                      variant="outlined"
                      label={
                        investmentData.news_status === "live"
                          ? "Live"
                          : "Offline"
                      }
                      sx={{ fontSize: 10.5, height: 21, fontWeight: 650 }}
                    />
                  </Box>

                  {Array.isArray(investmentData.mentioned_companies) &&
                    investmentData.mentioned_companies.length > 0 && (
                      <Box
                        sx={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 0.8,
                          mb: 1.5
                        }}
                      >
                        {investmentData.mentioned_companies.map((company) => (
                          <Chip
                            key={company.name}
                            component="a"
                            href={company.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            clickable
                            size="small"
                            icon={<BusinessCenter sx={{ fontSize: 13 }} />}
                            label={company.name}
                            sx={{
                              bgcolor: "#eff6ff",
                              color: "#1d4ed8",
                              border: "1px solid #bfdbfe",
                              fontWeight: 700,
                              fontSize: 11.5,
                              "&:hover": { bgcolor: "#dbeafe" }
                            }}
                          />
                        ))}
                      </Box>
                    )}

                  {Array.isArray(investmentData.news) &&
                  investmentData.news.length > 0 ? (
                    <Stack spacing={1}>
                      {investmentData.news.slice(0, 4).map((article, idx) => (
                        <Box
                          key={`${article.url}-${idx}`}
                          component="a"
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{
                            p: 1.3,
                            borderRadius: 2,
                            border: "1px solid #edf2f7",
                            bgcolor: "#f8fafc",
                            textDecoration: "none",
                            color: "inherit",
                            display: "block",
                            "&:hover": {
                              borderColor: "#99f6e4",
                              bgcolor: "#f0fdfa"
                            }
                          }}
                        >
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="flex-start"
                            gap={1}
                          >
                            <Typography
                              fontSize={12.5}
                              fontWeight={650}
                              color="#0f172a"
                              lineHeight={1.35}
                            >
                              {article.title}
                            </Typography>
                            <OpenInNew
                              sx={{
                                fontSize: 14,
                                color: "#64748b",
                                flexShrink: 0,
                                mt: 0.2
                              }}
                            />
                          </Box>
                          <Typography fontSize={11} color="#64748b" mt={0.4}>
                            {article.asset_class} · {article.source}
                            {article.published_at
                              ? ` · ${formatDate(article.published_at)}`
                              : ""}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <Typography fontSize={12.5} color="#64748b" py={3} textAlign="center">
                      News feed unavailable. Click Refresh News to retry.
                    </Typography>
                  )}
                </Box>
              </Box>
            )}

            <Typography
              fontSize={11}
              color="#64748b"
              sx={{ mt: 1.8, fontStyle: "italic" }}
            >
              Informational only — verify with your own research before investing.
            </Typography>
          </Paper>
        )}

      {/* 3. SAVINGS PLANNER */}
      <Paper
        elevation={0}
        sx={{
          p: 2.8,
          mt: 2.5,
          border: "1px solid #e2e8f0",
          borderTop: "4px solid #16a34a",
          borderRadius: 3
        }}
      >
        <SectionHeader
          icon={<Savings />}
          iconBg="#dcfce7"
          iconColor="#15803d"
          title="Savings Planner"
          subtitle="Monthly income savings targets & allocation"
          badge={
            monthlyIncome > 0 && (
              <Chip
                size="small"
                color={savingsRate >= 20 ? "success" : "warning"}
                label={`${savingsRate}% saved`}
                sx={{ fontWeight: 750 }}
              />
            )
          }
        />

        {/* Compact 4-Metric Strip */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)"
            },
            gap: 1.8,
            mb: 2.2
          }}
        >
          <Box
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #bbf7d0",
              bgcolor: "#f0fdf4"
            }}
          >
            <Typography fontSize={11} fontWeight={750} color="#15803d">
              MONTHLY INCOME
            </Typography>
            <Typography fontSize={21} fontWeight={800} color="#14532d" mt={0.3}>
              {currency(monthlyIncome)}
            </Typography>
          </Box>

          <Box
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #e2e8f0",
              bgcolor: "#f8fafc"
            }}
          >
            <Typography fontSize={11} fontWeight={750} color="#64748b">
              MONTHLY EXPENSES
            </Typography>
            <Typography fontSize={21} fontWeight={800} color="#1e293b" mt={0.3}>
              {currency(monthlySpent)}
            </Typography>
          </Box>

          <Box
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #99f6e4",
              bgcolor: "#f0fdfa"
            }}
          >
            <Typography fontSize={11} fontWeight={750} color="#0f766e">
              AVAILABLE TO SAVE
            </Typography>
            <Typography fontSize={21} fontWeight={800} color="#0d9488" mt={0.3}>
              {currency(remainingIncome)}
            </Typography>
          </Box>

          <Box
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #bfdbfe",
              bgcolor: "#eff6ff"
            }}
          >
            <Typography fontSize={11} fontWeight={750} color="#1d4ed8">
              20% TARGET GOAL
            </Typography>
            <Typography fontSize={21} fontWeight={800} color="#1e3a8a" mt={0.3}>
              {currency(savingsTargets.targetSavings)}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
            gap: 2.2
          }}
        >
          <Box
            sx={{
              p: 2.2,
              borderRadius: 2.5,
              bgcolor: "#f8fafc",
              border: "1px solid #e2e8f0"
            }}
          >
            <Subheading color="#15803d">AI Savings Summary</Subheading>
            <Typography fontSize={13.5} color="#334155" lineHeight={1.6}>
              {savingsSummary ||
                (monthlyIncome > 0
                  ? `${currency(remainingIncome)} available to save from ${currency(monthlyIncome)} this month.`
                  : "Add monthly income in Transactions to unlock savings targets.")}
            </Typography>
          </Box>

          <Box
            sx={{
              p: 2.2,
              borderRadius: 2.5,
              bgcolor: "#fff",
              border: "1px solid #e2e8f0"
            }}
          >
            <Subheading>Recommended Monthly Split</Subheading>

            {remainingIncome <= 0 ? (
              <Stack direction="row" spacing={1.2} alignItems="center">
                <AccountBalanceWallet sx={{ color: "#94a3b8" }} />
                <Typography fontSize={13} color="#64748b">
                  No positive remaining income this month yet.
                </Typography>
              </Stack>
            ) : (
              <Stack spacing={1.3}>
                {[
                  {
                    label: "Wealth & SIPs (45%)",
                    amount: savingsTargets.wealthShare,
                    pct: 45,
                    color: "#2457d6"
                  },
                  {
                    label: "Emergency Fund (35%)",
                    amount: savingsTargets.emergencyShare,
                    pct: 35,
                    color: "#0d9488"
                  },
                  {
                    label: "Short-Term Goals (20%)",
                    amount: savingsTargets.goalShare,
                    pct: 20,
                    color: "#7c3aed"
                  }
                ].map((bucket) => (
                  <Box key={bucket.label}>
                    <Box display="flex" justifyContent="space-between" mb={0.4}>
                      <Typography fontSize={13} fontWeight={600} color="#334155">
                        {bucket.label}
                      </Typography>
                      <Typography fontSize={13} fontWeight={750} color="#0f172a">
                        {currency(bucket.amount)}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={bucket.pct}
                      sx={{
                        height: 6,
                        borderRadius: 3,
                        bgcolor: "#f1f5f9",
                        "& .MuiLinearProgress-bar": {
                          bgcolor: bucket.color,
                          borderRadius: 3
                        }
                      }}
                    />
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

export default WealthPlanner;
