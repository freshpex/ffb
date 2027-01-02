import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiMail,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiShield,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useDarkMode } from "../../context/DarkModeContext";
import { API_BASE_URL } from "../../utils/apiConfig";
import "./AdminEmailCenter.css";

const CUSTOM_TEMPLATE_KEY = "__custom";
const MAX_RECIPIENTS = 5;
const PAGE_SIZE = 20;
const getUserId = (user) => user._id || user.id;
const getUserName = (user) =>
  ((user?.firstName || "") + " " + (user?.lastName || "")).trim() ||
  user?.username ||
  user?.email ||
  "Customer";
const normalizeEmail = (email) => (email || "").trim().toLowerCase();
const errorMessage = (data, fallback) =>
  data?.error?.message || data?.message || fallback;

export default function AdminEmailCenter() {
  const { darkMode } = useDarkMode();
  const [token] = useState(() => localStorage.getItem("ffb_admin_token"));
  const [templates, setTemplates] = useState([]);
  const [templateStatus, setTemplateStatus] = useState("idle");
  const [templateError, setTemplateError] = useState("");
  const [selectedKey, setSelectedKey] = useState(CUSTOM_TEMPLATE_KEY);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [description, setDescription] = useState("");
  const [users, setUsers] = useState([]);
  const [userStatus, setUserStatus] = useState("loading");
  const [userError, setUserError] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [usersVersion, setUsersVersion] = useState(0);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [sendToEmail, setSendToEmail] = useState("");
  const [sendToAdmins, setSendToAdmins] = useState(false);
  const [editorView, setEditorView] = useState("write");
  const [previewUserId, setPreviewUserId] = useState("");
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [deliveryUncertain, setDeliveryUncertain] = useState(false);
  const [selectionNotice, setSelectionNotice] = useState("");
  const sendLock = useRef(false);
  const messageInput = useRef(null);
  const externalRecipients = useRef(null);
  const externalInput = useRef(null);
  const busy = sending || saving;
  const isCustomEmail = selectedKey === CUSTOM_TEMPLATE_KEY;
  const selectedTemplate = templates.find((t) => t.templateKey === selectedKey);
  const externalIsExtra =
    Boolean(sendToEmail.trim()) &&
    !selectedUsers.some(
      (user) => normalizeEmail(user.email) === normalizeEmail(sendToEmail),
    );
  const recipientCount = selectedUsers.length + Number(externalIsExtra);
  const atLimit = recipientCount >= MAX_RECIPIENTS;
  const previewUser =
    selectedUsers.find((user) => getUserId(user) === previewUserId) ||
    selectedUsers[0];
  const variables = {
    name: previewUser ? getUserName(previewUser) : "Customer",
    email: previewUser?.email || sendToEmail.trim(),
    kycLink: window.location.origin + "/login/accountsettings",
    dashboardLink: window.location.origin + "/login/dashboardpage",
  };
  const renderPreview = (value) =>
    value.replace(
      /{{\s*(name|email|kycLink|dashboardLink)\s*}}/g,
      (match, key) => variables[key] || match,
    );

  const fetchTemplates = useCallback(async () => {
    setTemplateStatus("loading");
    setTemplateError("");
    try {
      if (!token) throw new Error("Sign in as an admin to load templates.");
      const res = await fetch(API_BASE_URL + "/admin/emails/templates", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          errorMessage(data, "Could not load templates. Try refreshing."),
        );
      setTemplates(data.data || []);
      setTemplateStatus("succeeded");
    } catch (err) {
      setTemplateError(err.message);
      setTemplateStatus("failed");
    }
  }, [token]);

  useEffect(() => {
    document.title = "Email Center | Admin Dashboard";
    fetchTemplates();
  }, [fetchTemplates]);

  useEffect(() => {
    const controller = new AbortController();
    setUserStatus("loading");
    setUserError("");
    const timer = setTimeout(
      async () => {
        try {
          if (!token) throw new Error("Sign in as an admin to find users.");
          const params = new URLSearchParams({
            role: "user",
            limit: String(PAGE_SIZE),
            page: String(page),
          });
          if (userSearch.trim()) params.set("search", userSearch.trim());
          const res = await fetch(API_BASE_URL + "/admin/users?" + params, {
            headers: { Authorization: "Bearer " + token },
            signal: controller.signal,
          });
          const data = await res.json();
          if (!res.ok)
            throw new Error(
              errorMessage(data, "Could not load users. Please try again."),
            );
          if (controller.signal.aborted) return;
          const list = data.users || data.data?.users || [];
          const pagination = data.pagination || data.data?.pagination || {};
          setUsers(list);
          setTotalPages(
            Math.max(1, pagination.pages || pagination.totalPages || 1),
          );
          setTotalUsers(
            pagination.total ?? pagination.totalItems ?? list.length,
          );
          setUserStatus("succeeded");
        } catch (err) {
          if (controller.signal.aborted) return;
          setUserError(err.message);
          setUserStatus("failed");
        }
      },
      userSearch ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [token, userSearch, page, usersVersion]);

  const changeTemplate = (value) => {
    setSelectedKey(value);
    const template = templates.find((item) => item.templateKey === value);
    setTitle(template?.title || template?.subject || "");
    setSubject(template?.subject || "");
    setMessage(template?.message || template?.text || "");
    setDescription(template?.description || "");
    setNotice(null);
  };

  const toggleUser = (user) => {
    setSelectionNotice("");
    setSelectedUsers((current) => {
      if (current.some((item) => getUserId(item) === getUserId(user))) {
        return current.filter((item) => getUserId(item) !== getUserId(user));
      }
      const addresses = new Set([
        ...current.map((item) => normalizeEmail(item.email)),
        normalizeEmail(user.email),
      ]);
      if (sendToEmail.trim()) addresses.add(normalizeEmail(sendToEmail));
      if (current.length >= MAX_RECIPIENTS || addresses.size > MAX_RECIPIENTS)
        return current;
      return [...current, user];
    });
  };

  const selectAvailable = () => {
    const addresses = new Set(
      selectedUsers.map((user) => normalizeEmail(user.email)),
    );
    if (sendToEmail.trim()) addresses.add(normalizeEmail(sendToEmail));
    const next = [...selectedUsers];
    for (const user of users) {
      if (
        !user.email ||
        next.some((item) => getUserId(item) === getUserId(user))
      )
        continue;
      if (next.length >= MAX_RECIPIENTS) break;
      const email = normalizeEmail(user.email);
      if (addresses.size >= MAX_RECIPIENTS && !addresses.has(email)) continue;
      next.push(user);
      addresses.add(email);
    }
    setSelectedUsers(next);
    setSelectionNotice(
      String(next.length - selectedUsers.length) +
        " users added from this page.",
    );
  };

  const insertName = () => {
    const input = messageInput.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    setMessage(message.slice(0, start) + "{{name}}" + message.slice(end));
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + 8, start + 8);
    });
  };

  const saveTemplate = async () => {
    if (busy || isCustomEmail) return;
    if (!subject.trim() || !message.trim()) {
      setNotice({
        type: "error",
        text: "Add a subject and message before saving the template.",
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(
        API_BASE_URL +
          "/admin/emails/templates/" +
          encodeURIComponent(selectedKey),
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ title, subject, message, description }),
        },
      );
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          errorMessage(data, "Could not save the template. Please try again."),
        );
      // Update the list without replacing the current draft or recipient selection.
      setTemplates((current) =>
        current.map((item) =>
          item.templateKey === selectedKey
            ? {
                ...item,
                title,
                subject,
                message,
                text: message,
                description,
                isOverridden: true,
                html: undefined,
              }
            : item,
        ),
      );
      // Refresh the rendered saved layout without replacing the editor draft.
      await fetchTemplates();
      setNotice({
        type: "success",
        text: "Template saved. Your message and selected recipients are ready.",
      });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (sendLock.current || busy || deliveryUncertain) return;
    setNotice(null);
    if (!token || !subject.trim() || !message.trim()) {
      setEditorView("write");
      setNotice({
        type: "error",
        text: !token
          ? "Sign in as an admin before sending."
          : "Add a subject and message before sending.",
      });
      return;
    }
    if (
      sendToEmail.trim() &&
      (sendToEmail.trim().length > 254 ||
        !/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(sendToEmail.trim()))
    ) {
      setNotice({
        type: "error",
        text: "Enter a valid email address in Other recipients, or clear it to continue.",
      });
      if (externalRecipients.current) externalRecipients.current.open = true;
      externalInput.current?.focus();
      return;
    }
    if ((!recipientCount && !sendToAdmins) || recipientCount > MAX_RECIPIENTS) {
      setNotice({
        type: "error",
        text: "Select between 1 and 5 recipients before sending.",
      });
      return;
    }
    sendLock.current = true;
    setSending(true);
    let submitted = false;
    try {
      submitted = true;
      const res = await fetch(API_BASE_URL + "/admin/emails/send", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          templateKey: isCustomEmail ? undefined : selectedKey,
          toUserIds: selectedUsers.map(getUserId),
          toEmail: sendToEmail.trim() || undefined,
          toAdmins: sendToAdmins,
          variables: {
            kycLink: variables.kycLink,
            dashboardLink: variables.dashboardLink,
          },
          title,
          subject,
          message,
        }),
      });
      // Validation errors precede delivery. Transport/server failures may have an uncertain outcome.
      if (res.status >= 400 && res.status < 500) submitted = false;
      const data = await res.json();
      if (!res.ok)
        throw new Error(errorMessage(data, "Could not send the email."));
      if (
        !Array.isArray(data.data?.recipients) ||
        !Array.isArray(data.data?.failedRecipients)
      ) {
        throw new Error(
          "The server did not return a complete delivery result.",
        );
      }
      const accepted = data.data.recipients;
      const failures = data.data.failedRecipients;
      const acceptedSet = new Set(accepted.map(normalizeEmail));
      const uncertain = failures.some((item) => item.status === "unknown");
      setSelectedUsers((current) =>
        current.filter((user) => !acceptedSet.has(normalizeEmail(user.email))),
      );
      if (acceptedSet.has(normalizeEmail(sendToEmail))) setSendToEmail("");
      // Admin copies may include successes; never include the whole group in a retry.
      setSendToAdmins(false);
      setDeliveryUncertain(uncertain);
      const text = failures.length
        ? accepted.length +
          " of " +
          (accepted.length + failures.length) +
          " emails accepted for delivery. Review the remaining recipients below."
        : accepted.length +
          (accepted.length === 1 ? " email sent." : " emails sent.") +
          " Each recipient receives a separate copy.";
      setNotice({
        type: failures.length ? "warning" : "success",
        text,
        failures,
      });
    } catch (err) {
      setDeliveryUncertain(submitted);
      setNotice({
        type: "error",
        text: submitted
          ? err.message +
            " Delivery could not be confirmed. Check delivery before sending again to avoid duplicates."
          : err.message,
      });
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  };

  return (
    <div className={"email-center" + (darkMode ? " email-center--dark" : "")}>
      <header className="email-heading">
        <div>
          <div className="email-heading-title">
            <FiMail aria-hidden="true" />
            <h1>Email center</h1>
          </div>
          <p>A thoughtful message. The right people.</p>
        </div>
        <span className="email-batch-label">
          <FiUsers aria-hidden="true" /> Up to 5 recipients per send
        </span>
      </header>
      <form onSubmit={handleSend} className="email-workspace" noValidate>
        <aside
          className="email-audience"
          aria-labelledby="email-recipients-heading"
        >
          <fieldset disabled={busy} className="email-fieldset">
            <div className="email-section-heading">
              <div>
                <h2 id="email-recipients-heading">Recipients</h2>
                <p>Choose who receives your message.</p>
              </div>
              <span
                className={
                  "email-count" + (atLimit ? " email-count--full" : "")
                }
                aria-live="polite"
              >
                {recipientCount} / {MAX_RECIPIENTS}
              </span>
            </div>
            <div className="email-selected">
              {selectedUsers.length ? (
                <>
                  <div className="email-selection-heading">
                    <span>Selected users</span>
                    <button
                      type="button"
                      className="email-text-button"
                      onClick={() => {
                        setSelectedUsers([]);
                        setSelectionNotice("Selection cleared.");
                      }}
                    >
                      Clear users
                    </button>
                  </div>
                  <ul className="email-chips" aria-label="Selected recipients">
                    {selectedUsers.map((user) => (
                      <li key={getUserId(user)}>
                        <span title={user.email}>{getUserName(user)}</span>
                        <button
                          type="button"
                          aria-label={"Remove " + getUserName(user)}
                          onClick={() => toggleUser(user)}
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="email-selection-empty">
                  Select users below to build your recipient list.
                </p>
              )}
            </div>
            <label className="email-search">
              <FiSearch aria-hidden="true" />
              <span className="email-sr-only">Find users</span>
              <input
                type="search"
                value={userSearch}
                placeholder="Search name or email"
                onChange={(event) => {
                  setUserSearch(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            <div className="email-list-toolbar">
              <span>
                {userStatus === "succeeded"
                  ? totalUsers.toLocaleString() +
                    (userSearch.trim() ? " matches" : " users")
                  : "User directory"}
              </span>
              <button
                type="button"
                className="email-text-button"
                disabled={
                  atLimit || userStatus !== "succeeded" || !users.length
                }
                onClick={selectAvailable}
              >
                Select up to {MAX_RECIPIENTS}
              </button>
            </div>
            <div
              className="email-user-list"
              aria-busy={userStatus === "loading"}
            >
              {userStatus === "loading" ? (
                <div className="email-list-state" role="status">
                  <FiRefreshCw className="email-spinning" aria-hidden="true" />
                  <p>Finding users…</p>
                </div>
              ) : userStatus === "failed" ? (
                <div className="email-list-state" role="alert">
                  <FiAlertCircle aria-hidden="true" />
                  <p>{userError}</p>
                  <button
                    type="button"
                    className="email-text-button"
                    onClick={() => setUsersVersion((value) => value + 1)}
                  >
                    Try again
                  </button>
                </div>
              ) : !users.length ? (
                <div className="email-list-state">
                  <FiSearch aria-hidden="true" />
                  <p>
                    {userSearch
                      ? "No users match your search."
                      : "No users to show yet."}
                  </p>
                  {userSearch && (
                    <button
                      type="button"
                      className="email-text-button"
                      onClick={() => {
                        setUserSearch("");
                        setPage(1);
                      }}
                    >
                      Clear search
                    </button>
                  )}
                </div>
              ) : (
                <ul aria-label="User directory">
                  {users.map((user) => {
                    const checked = selectedUsers.some(
                      (item) => getUserId(item) === getUserId(user),
                    );
                    const disabled =
                      !checked &&
                      (!user.email ||
                        selectedUsers.length >= MAX_RECIPIENTS ||
                        (atLimit &&
                          normalizeEmail(user.email) !==
                            normalizeEmail(sendToEmail)));
                    return (
                      <li key={getUserId(user)}>
                        <label
                          className={
                            "email-user" +
                            (checked ? " email-user--selected" : "") +
                            (disabled ? " email-user--disabled" : "")
                          }
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggleUser(user)}
                            aria-label={"Select " + getUserName(user)}
                          />
                          <span className="email-avatar" aria-hidden="true">
                            {getUserName(user).slice(0, 1).toUpperCase()}
                          </span>
                          <span className="email-user-details">
                            <strong>{getUserName(user)}</strong>
                            <span title={user.email}>
                              {user.email || "No email address"}
                            </span>
                          </span>
                          {checked && (
                            <FiCheck
                              className="email-user-check"
                              aria-hidden="true"
                            />
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="email-pagination">
              <span>
                Page {page} of {totalPages}
              </span>
              <div>
                <button
                  type="button"
                  aria-label="Previous users page"
                  disabled={page <= 1 || userStatus === "loading"}
                  onClick={() => setPage((value) => value - 1)}
                >
                  <FiChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next users page"
                  disabled={page >= totalPages || userStatus === "loading"}
                  onClick={() => setPage((value) => value + 1)}
                >
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className="email-limit-hint" role="status">
              {selectionNotice ||
                (atLimit
                  ? "Batch full. Remove a recipient to choose someone else."
                  : "Selections stay with you as you search and browse.")}
            </p>
            <details className="email-additional" ref={externalRecipients}>
              <summary>Other recipients</summary>
              <div className="email-additional-fields">
                <label className="email-field" htmlFor="email-external">
                  Email address
                  <input
                    id="email-external"
                    ref={externalInput}
                    type="email"
                    value={sendToEmail}
                    placeholder="name@example.com"
                    onChange={(event) => setSendToEmail(event.target.value)}
                  />
                </label>
                <label className="email-admin-check">
                  <input
                    type="checkbox"
                    checked={sendToAdmins}
                    onChange={(event) => setSendToAdmins(event.target.checked)}
                  />
                  <span>Also send to all active admins</span>
                </label>
                <p>
                  External and admin recipients count toward the five-person
                  limit. Admin copies are checked before sending.
                </p>
              </div>
            </details>
          </fieldset>
        </aside>
        <section
          className="email-composer"
          aria-labelledby="email-compose-heading"
        >
          <div className="email-composer-heading">
            <div>
              <h2 id="email-compose-heading">Your message</h2>
              <p>Write once. Send a personal copy to each recipient.</p>
            </div>
            <div className="email-view-switch" aria-label="Message view">
              <button
                type="button"
                aria-pressed={editorView === "write"}
                onClick={() => setEditorView("write")}
              >
                Write
              </button>
              <button
                type="button"
                aria-pressed={editorView === "preview"}
                onClick={() => setEditorView("preview")}
              >
                Preview
              </button>
            </div>
          </div>
          <fieldset
            disabled={busy}
            className="email-fieldset email-compose-body"
          >
            <div className="email-template-row">
              <label className="email-field" htmlFor="email-template">
                Start with a template
                <select
                  id="email-template"
                  value={selectedKey}
                  onChange={(event) => changeTemplate(event.target.value)}
                >
                  <option value={CUSTOM_TEMPLATE_KEY}>
                    Write a custom email
                  </option>
                  {templates.map((template) => (
                    <option
                      key={template.templateKey}
                      value={template.templateKey}
                    >
                      {template.description ||
                        template.title ||
                        template.templateKey}
                      {template.isOverridden ? " (edited)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="email-icon-button"
                aria-label="Refresh templates"
                disabled={templateStatus === "loading"}
                onClick={fetchTemplates}
              >
                <FiRefreshCw
                  className={
                    templateStatus === "loading" ? "email-spinning" : ""
                  }
                  aria-hidden="true"
                />
              </button>
            </div>
            {templateError && (
              <p className="email-inline-error" role="alert">
                {templateError} You can still write a custom email.
              </p>
            )}
            <div hidden={editorView !== "write"}>
              <label className="email-field" htmlFor="email-subject">
                Subject
                <input
                  id="email-subject"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="What would you like your recipients to know?"
                  required
                />
              </label>
              <label className="email-field" htmlFor="email-title">
                Email heading <span className="email-optional">Optional</span>
                <input
                  id="email-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Heading inside your email"
                />
              </label>
              <div className="email-message-label">
                <label htmlFor="email-message">Message</label>
                <button
                  type="button"
                  className="email-text-button"
                  onClick={insertName}
                >
                  Insert recipient name
                </button>
              </div>
              {selectedKey === "festive_season_user" && (
                <p className="email-field-hint">
                  The festive layout is included. Keep the 01 / through 04 /
                  headings to retain the feature sections.
                </p>
              )}
              <textarea
                id="email-message"
                ref={messageInput}
                rows={12}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={"Dear {{name}},\n\nWrite your message here…"}
                required
              />
              <div className="email-message-meta">
                <span>
                  <code>{"{{name}}"}</code> fills in each recipient’s name.
                </span>
                <span>{message.length.toLocaleString()} characters</span>
              </div>
              {!isCustomEmail && (
                <details className="email-template-note">
                  <summary>Template settings</summary>
                  <label className="email-field" htmlFor="email-description">
                    Internal template note
                    <input
                      id="email-description"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Help your team identify this template"
                    />
                  </label>
                </details>
              )}
            </div>
            {editorView === "preview" && (
              <div className="email-preview-area">
                <div className="email-preview-controls">
                  <span>Message preview</span>
                  {selectedUsers.length > 0 && (
                    <label>
                      <span className="email-sr-only">Preview recipient</span>
                      <select
                        aria-label="Preview recipient"
                        value={previewUser ? getUserId(previewUser) : ""}
                        onChange={(event) =>
                          setPreviewUserId(event.target.value)
                        }
                      >
                        {selectedUsers.map((user) => (
                          <option key={getUserId(user)} value={getUserId(user)}>
                            {getUserName(user)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <article className="email-paper">
                  <div className="email-paper-brand">
                    <span>FFB</span>
                    <span>Fidelity First Brokers</span>
                  </div>
                  <div className="email-paper-envelope">
                    <p>
                      <strong>To</strong>{" "}
                      {variables.email || "Your selected recipients"}
                    </p>
                    <p>
                      <strong>Subject</strong>{" "}
                      {renderPreview(subject) || "Your subject line"}
                    </p>
                  </div>
                  <div className="email-paper-content">
                    <h3>
                      {renderPreview(title || subject) || "Your email heading"}
                    </h3>
                    <p>
                      {renderPreview(message) ||
                        "Your message will appear here as you write."}
                    </p>
                  </div>
                  <footer>Fidelity First Brokers</footer>
                </article>
                <p className="email-field-hint">
                  Preview of your message text. The FFB email layout is applied
                  when sent.
                </p>
                {selectedKey === "festive_season_user" &&
                  selectedTemplate?.html && (
                    <details className="email-template-note">
                      <summary>View saved festive layout</summary>
                      <p className="email-field-hint">
                        Saved layout before any unsaved edits. Recipient names
                        are filled in when sent.
                      </p>
                      <iframe
                        title="Saved festive email design"
                        sandbox=""
                        srcDoc={selectedTemplate.html}
                        className="email-layout-preview"
                      />
                    </details>
                  )}
              </div>
            )}
          </fieldset>
          <footer className="email-send-area">
            {notice && (
              <div
                className={"email-notice email-notice--" + notice.type}
                role={notice.type === "error" ? "alert" : "status"}
              >
                <div>
                  {notice.type === "success" ? (
                    <FiCheck aria-hidden="true" />
                  ) : (
                    <FiAlertCircle aria-hidden="true" />
                  )}
                  <p>{notice.text}</p>
                </div>
                {notice.failures?.length > 0 && (
                  <ul>
                    {notice.failures.map((item) => (
                      <li key={item.email}>
                        <strong>{item.email}</strong>
                        <span>
                          {item.status === "unknown"
                            ? "Delivery unconfirmed. Check before resending."
                            : "Not sent."}{" "}
                          {item.message}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {deliveryUncertain && (
              <div className="email-delivery-check">
                <p>
                  Sending is paused until you check which messages were
                  delivered. Remove anyone who already received it.
                </p>
                <button
                  type="button"
                  className="email-text-button"
                  onClick={() => setDeliveryUncertain(false)}
                >
                  I’ve checked delivery
                </button>
              </div>
            )}
            <div className="email-send-actions">
              <p>
                <FiShield aria-hidden="true" />
                <span>
                  Recipients receive separate emails.
                  <br />
                  Their addresses stay private.
                </span>
              </p>
              <div>
                {!isCustomEmail && (
                  <button
                    type="button"
                    className="email-secondary-button"
                    disabled={busy}
                    onClick={saveTemplate}
                  >
                    {saving ? "Saving…" : "Save template"}
                  </button>
                )}
                <button
                  type="submit"
                  className="email-send-button"
                  disabled={
                    busy ||
                    deliveryUncertain ||
                    (!recipientCount && !sendToAdmins) ||
                    recipientCount > MAX_RECIPIENTS
                  }
                  onClick={() => {
                    if (!subject.trim() || !message.trim())
                      setEditorView("write");
                  }}
                >
                  <FiSend aria-hidden="true" />
                  {sending
                    ? "Sending…"
                    : sendToAdmins
                      ? "Send email + admin copies"
                      : "Send to " +
                        recipientCount +
                        (recipientCount === 1 ? " recipient" : " recipients")}
                </button>
              </div>
            </div>
          </footer>
        </section>
      </form>
    </div>
  );
}
