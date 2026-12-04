import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BRAND_NAME } from "../config/brand.js";
import { ROUTES } from "../config/routes.js";
import { useAuth } from "../context/auth_context.jsx";
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from "../hooks/use_api_keys.js";
import { formatDate } from "../utils/format.js";
import Badge from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import CopyButton from "../components/ui/CopyButton.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Input from "../components/ui/Input.jsx";
import Modal from "../components/ui/Modal.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import Table from "../components/ui/Table.jsx";
import { useToast } from "../components/ui/Toast.jsx";
import styles from "./ApiKeys.module.css";

const expiryOptions = [30, 90, 365];
const bulkRequestExample = `POST /api/shorten/bulk
x-api-key: YOUR_API_KEY
Content-Type: application/json

{
  "urls": ["https://example.com/a", "https://example.com/b"]
}`;

function getKeyStatus(item) {
  if (item.revokedAt) return "Revoked";
  if (item.expiresAt && Date.parse(item.expiresAt) <= Date.now()) return "Expired";
  return "Active";
}

export default function ApiKeys() {
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("90");
  const [nameError, setNameError] = useState("");
  const [createError, setCreateError] = useState(null);
  const [createdKey, setCreatedKey] = useState("");
  const [selectedKey, setSelectedKey] = useState(null);
  const [revokeError, setRevokeError] = useState(null);
  const { setApiKey } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const apiKeys = useApiKeys();
  const createApiKey = useCreateApiKey();
  const revokeApiKey = useRevokeApiKey();

  useEffect(() => {
    document.title = `API | ${BRAND_NAME}`;
  }, []);

  const closeCreateModal = () => {
    setCreateOpen(false);
    setName("");
    setExpiresInDays("90");
    setNameError("");
    setCreateError(null);
    setCreatedKey("");
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 1 || trimmedName.length > 60) {
      setNameError("Enter a name between 1 and 60 characters.");
      return;
    }
    if (!expiryOptions.includes(Number(expiresInDays))) {
      setCreateError({ message: "Choose an expiry of 30, 90, or 365 days.", status: 400 });
      return;
    }

    setNameError("");
    setCreateError(null);
    try {
      await createApiKey.mutateAsync({
        name: trimmedName,
        expiresInDays: Number(expiresInDays),
        onCreated: setCreatedKey,
      });
    } catch (error) {
      setCreateError(error);
    }
  };

  const handleRevoke = async () => {
    if (!selectedKey) return;
    setRevokeError(null);
    try {
      await revokeApiKey.mutateAsync(selectedKey.prefix);
      showToast("API key revoked", "success");
      setSelectedKey(null);
    } catch (error) {
      setRevokeError(error);
    }
  };

  const useCreatedKey = () => {
    setApiKey(createdKey);
    closeCreateModal();
    navigate(ROUTES.bulk);
  };

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1 className="page-title">API</h1>
          <p className="page-subtitle">Create and manage keys for bulk URL shortening.</p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>Create key</Button>
      </header>

      <section className={styles.section}>
        <h2>Your API keys</h2>
        {apiKeys.isPending ? (
          <div className={styles.loading}><Skeleton rows={5} /></div>
        ) : apiKeys.isError ? (
          <ErrorMessage error={apiKeys.error} onRetry={() => apiKeys.refetch()} />
        ) : apiKeys.data.length === 0 ? (
          <EmptyState title="No API keys yet. Create one to use bulk shortening." description="" />
        ) : (
          <Table className={styles.keysTable}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Key</th>
                <th scope="col">Created</th>
                <th scope="col">Expires</th>
                <th scope="col">Last used</th>
                <th scope="col">Status</th>
                <th scope="col"><span className={styles.visuallyHidden}>Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {apiKeys.data.map((item) => {
                const status = getKeyStatus(item);
                return (
                  <tr key={item.prefix}>
                    <td>{item.name}</td>
                    <td className={styles.prefix}>bk_{item.prefix}_…</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>{item.expiresAt ? formatDate(item.expiresAt) : "Never"}</td>
                    <td>{item.lastUsedAt ? formatDate(item.lastUsedAt) : "Never"}</td>
                    <td>
                      <Badge tone={status === "Revoked" ? "danger" : status === "Expired" ? "warning" : "neutral"}>
                        {status}
                      </Badge>
                    </td>
                    <td>
                      {status === "Active" && (
                        <Button
                          variant="ghost"
                          size="small"
                          onClick={() => setSelectedKey(item)}
                          disabled={revokeApiKey.isPending}
                        >
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </section>

      <section className={styles.section}>
        <h2>Using a key</h2>
        <p>
          Send your key in the <code>x-api-key</code> header when calling the bulk-shortening endpoint.
        </p>
        <div className={styles.exampleHeading}>
          <span>Request example</span>
          <CopyButton value={bulkRequestExample} label="Copy request example" />
        </div>
        <pre className={styles.example}><code>{bulkRequestExample}</code></pre>
        <p>
          The response includes <code>total</code>, <code>created</code>, <code>failed</code>, and <code>results</code>.
          Each request can contain up to 500 URLs. Requests are rate limited per key.
        </p>
      </section>

      <Modal
        open={createOpen}
        title={createdKey ? "Your API key" : "Create an API key"}
        onClose={closeCreateModal}
        actions={createdKey ? (
          <>
            <Button variant="secondary" onClick={closeCreateModal}>Done</Button>
            <Button variant="primary" onClick={useCreatedKey}>Use this key for bulk shortening</Button>
          </>
        ) : null}
      >
        {createdKey ? (
          <div className={styles.createdKey}>
            <p className={styles.warning}>Copy this key now. You won't be able to see it again.</p>
            <div className={styles.keyValue}>
              <code spellCheck={false}>{createdKey}</code>
              <CopyButton value={createdKey} label="Copy API key" />
            </div>
          </div>
        ) : (
          <form className={styles.createForm} onSubmit={submitCreate} noValidate>
            <Input
              id="api-key-name"
              label="Name"
              autoComplete="off"
              maxLength={60}
              minLength={1}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError("");
              }}
              error={nameError}
              hint="Use 1 to 60 characters."
            />
            <label className={styles.expiryField} htmlFor="api-key-expiry">
              Expiry
              <select
                id="api-key-expiry"
                value={expiresInDays}
                onChange={(event) => setExpiresInDays(event.target.value)}
              >
                {expiryOptions.map((days) => (
                  <option value={days} key={days}>{days} days</option>
                ))}
              </select>
            </label>
            {createError && <ErrorMessage error={createError} />}
            <Button type="submit" variant="primary" disabled={createApiKey.isPending}>
              {createApiKey.isPending ? "Creating…" : "Create key"}
            </Button>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(selectedKey)}
        title="Revoke this API key?"
        onClose={() => {
          setSelectedKey(null);
          setRevokeError(null);
        }}
        actions={(
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedKey(null);
                setRevokeError(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleRevoke} disabled={revokeApiKey.isPending}>
              {revokeApiKey.isPending ? "Revoking…" : "Revoke key"}
            </Button>
          </>
        )}
      >
        <p>This action can't be undone. The key will no longer be able to create links.</p>
        {revokeError && <ErrorMessage error={revokeError} />}
      </Modal>
    </section>
  );
}
