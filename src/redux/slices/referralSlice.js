import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiClient from "../../services/apiService";
import {
  normalizePagination,
  normalizeReferralStats,
} from "../../utils/referralPresentation";

const normalizeReferralLink = (link) =>
  typeof link === "string"
    ? link
        .trim()
        .replace(
          /^(https?:\/\/)?(www\.)?ffbroker\.cam(?=\/|$)/i,
          "https://ffbroker.cam",
        )
    : "";
const request = (name, operation) =>
  createAsyncThunk(`referral/${name}`, async (args, { rejectWithValue }) => {
    try {
      const response = await operation(args);
      return response.data.data ?? response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Unable to load referral data",
      );
    }
  });
export const fetchReferrals = request(
  "fetchReferrals",
  ({ page = 1, limit = 10, status } = {}) =>
    apiClient.get("/referrals", { params: { page, limit, status } }),
);
export const fetchReferralCode = request("fetchCode", () =>
  apiClient.get("/referrals/code"),
);
export const fetchReferralProgram = request("fetchProgram", () =>
  apiClient.get("/referrals/program"),
);
export const fetchCommissionHistory = request(
  "fetchCommissionHistory",
  (params = {}) => apiClient.get("/referrals/commissions", { params }),
);
export const generateNewReferralLink = request("generateNewReferralLink", () =>
  apiClient.post("/referrals/generate-link"),
);
export const sendReferralInvitation = request("sendInvitation", (email) =>
  apiClient.post("/referrals/invite", { email }),
);
const initialState = {
  referrals: [],
  commissionHistory: [],
  referralLink: "",
  referralCode: "",
  program: null,
  statistics: normalizeReferralStats(),
  pagination: normalizePagination(),
  commissionPagination: normalizePagination(),
  statuses: {},
  errors: {},
  requestIds: {},
  status: "idle",
  error: null,
};
const referralSlice = createSlice({
  name: "referral",
  initialState,
  reducers: {
    resetReferralState: () => initialState,
    setCurrentPage: (state, action) => {
      state.commissionPagination.currentPage = action.payload;
    },
  },
  extraReducers: (builder) => {
    const operations = [
      [
        fetchReferrals,
        "referrals",
        (state, data) => {
          state.referrals = data.referrals || [];
          state.statistics = normalizeReferralStats(data.stats);
          state.pagination = normalizePagination(data.pagination);
        },
      ],
      [
        fetchReferralCode,
        "code",
        (state, data) => {
          state.referralLink = normalizeReferralLink(data.referralLink);
          state.referralCode = data.referralCode || "";
        },
      ],
      [
        fetchReferralProgram,
        "program",
        (state, data) => {
          state.program = data;
        },
      ],
      [
        fetchCommissionHistory,
        "commissions",
        (state, data) => {
          state.commissionHistory = data.commissions || [];
          state.commissionPagination = normalizePagination(data.pagination);
        },
      ],
      [
        generateNewReferralLink,
        "code",
        (state, data) => {
          state.referralLink = normalizeReferralLink(data.referralLink);
          state.referralCode = data.referralCode || "";
        },
      ],
      [sendReferralInvitation, "invitation", () => {}],
    ];
    operations.forEach(([thunk, key, apply]) => {
      builder.addCase(thunk.pending, (state, action) => {
        state.statuses[key] = "loading";
        state.errors[key] = null;
        state.requestIds[key] = action.meta.requestId;
        state.status = "loading";
        state.error = null;
      });
      builder.addCase(thunk.fulfilled, (state, action) => {
        if (state.requestIds[key] !== action.meta.requestId) return;
        state.statuses[key] = "succeeded";
        state.status = "succeeded";
        apply(state, action.payload || {});
      });
      builder.addCase(thunk.rejected, (state, action) => {
        if (state.requestIds[key] !== action.meta.requestId) return;
        state.statuses[key] = "failed";
        state.errors[key] = action.payload;
        state.status = "failed";
        state.error = action.payload;
      });
    });
  },
});
export const { resetReferralState, setCurrentPage } = referralSlice.actions;
export const selectReferrals = (state) => state.referral.referrals;
export const selectCommissionHistory = (state) =>
  state.referral.commissionHistory;
export const selectReferralLink = (state) => state.referral.referralLink;
export const selectReferralCode = (state) => state.referral.referralCode;
export const selectReferralStatistics = (state) => state.referral.statistics;
export const selectReferralStatus = (state) => state.referral.status;
export const selectReferralError = (state) => state.referral.error;
export const selectReferralPagination = (state) => state.referral.pagination;
export const selectCommissionPagination = (state) =>
  state.referral.commissionPagination;
export const selectReferralCommissions = selectCommissionHistory;
export const selectReferralStats = selectReferralStatistics;
export default referralSlice.reducer;
