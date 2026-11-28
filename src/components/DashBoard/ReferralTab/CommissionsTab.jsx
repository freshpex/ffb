import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaDownload } from "react-icons/fa";
import { fetchCommissionHistory } from "../../../redux/slices/referralSlice";
import { formatCurrency } from "../../../utils/investmentReturns";
import { commissionCsv } from "../../../utils/referralPresentation";
import Pagination from "../../common/Pagination";

export default function CommissionsTab() {
  const dispatch = useDispatch();
  const {
    commissionHistory: rows,
    commissionPagination: pagination,
    statuses,
    errors,
  } = useSelector((state) => state.referral);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [range, setRange] = useState("all");
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const params = { page, limit: 10, status: filter || undefined };
    if (range !== "all") {
      const start = new Date();
      start.setDate(start.getDate() - Number(range));
      params.startDate = start.toISOString();
      params.endDate = new Date().toISOString();
    }
    dispatch(fetchCommissionHistory(params));
  }, [dispatch, page, filter, range, refresh]);
  const download = () => {
    const url = URL.createObjectURL(
      new Blob(["\ufeff", commissionCsv(rows)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ffb-commissions-page-${page}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage(`Exported ${rows.length} entries from the current page.`);
  };
  const date = (value) =>
    value && !Number.isNaN(new Date(value).getTime())
      ? new Date(value).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "—";
  return (
    <section className="surface">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Your earned rewards</span>
          <h2>Commission history</h2>
          <p>Review your referral rewards and download the current page.</p>
        </div>
        <button
          className="action-secondary"
          onClick={download}
          disabled={
            !rows.length ||
            statuses.commissions === "loading" ||
            !!errors.commissions
          }
        >
          <FaDownload /> Export this page
        </button>
      </div>
      <div className="filter-row">
        <label>
          Commission status
          <select
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
          </select>
        </label>
        <label>
          Date range
          <select
            value={range}
            onChange={(event) => {
              setRange(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="365">Last year</option>
          </select>
        </label>
      </div>
      {message && (
        <p role="status" className="status-message">
          {message}
        </p>
      )}
      {errors.commissions && (
        <p className="status-message error" role="alert">
          {errors.commissions}{" "}
          <button
            className="action-secondary"
            onClick={() => setRefresh((value) => value + 1)}
          >
            Retry history
          </button>
        </p>
      )}
      <div className="referral-list">
        {statuses.commissions === "loading" ? (
          <p className="empty-state" role="status">
            Loading commission history…
          </p>
        ) : rows.length === 0 ? (
          <p className="empty-state">
            No commissions in this view. Completed referral rewards will appear
            here.
          </p>
        ) : (
          rows.map((row) => (
            <article className="referral-person" key={row._id}>
              <div>
                <h3>
                  {row.metadata?.refereeEmail ||
                    row.metadata?.refereeId?.email ||
                    "Referral reward"}
                </h3>
                <p>
                  {(
                    row.metadata?.commissionType ||
                    row.type ||
                    "Commission"
                  ).replaceAll("_", " ")}{" "}
                  · {date(row.createdAt)}
                </p>
                <p>Reference: {row.reference || row._id}</p>
              </div>
              <div className="referral-meta">
                <span>{row.status}</span>
                <strong>{formatCurrency(row.amount)}</strong>
              </div>
            </article>
          ))
        )}
      </div>
      <div style={{ marginTop: 20 }}>
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      </div>
    </section>
  );
}
