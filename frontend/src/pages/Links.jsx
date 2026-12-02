import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Pause, Play, Trash2 } from "lucide-react";
import { ROUTES } from "../config/routes.js";
import { BRAND_NAME } from "../config/brand.js";
import { useDeleteLink, useLinks, useUpdateLink } from "../hooks/use_links.js";
import { useToast } from "../components/ui/Toast.jsx";
import Button from "../components/ui/Button.jsx";
import CopyButton from "../components/ui/CopyButton.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Illustration from "../components/ui/Illustration.jsx";
import Input from "../components/ui/Input.jsx";
import Modal from "../components/ui/Modal.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import Table from "../components/ui/Table.jsx";
import { formatDate, formatNumber } from "../utils/format.js";
import styles from "./Links.module.css";

export default function Links() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedLink, setSelectedLink] = useState(null);
  const { showToast } = useToast();
  const links = useLinks();
  const updateLink = useUpdateLink();
  const deleteLink = useDeleteLink();

  useEffect(() => {
    document.title = `Your links | ${BRAND_NAME}`;
  }, []);

  const filteredLinks = useMemo(() => {
    const rows = links.data || [];
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((item) =>
      [item.code, item.shortUrl, item.destination].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  }, [links.data, search]);
  const pageCount = Math.max(1, Math.ceil(filteredLinks.length / 20));
  const pageLinks = filteredLinks.slice((page - 1) * 20, page * 20);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const handleToggle = async (item) => {
    try {
      await updateLink.mutateAsync({ id: item.linkId, active: !item.active });
      showToast(item.active ? "Link disabled" : "Link enabled", "success");
    } catch (error) {
      showToast(error.message || "Could not update this link", "error");
    }
  };

  const handleDelete = async () => {
    if (!selectedLink) return;
    try {
      await deleteLink.mutateAsync(selectedLink.linkId);
      showToast("Link deleted", "success");
      setSelectedLink(null);
    } catch (error) {
      showToast(error.message || "Could not delete this link", "error");
    }
  };

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1 className="page-title">Your links</h1>
          <p className="page-subtitle">Search, organize, and review the links you have created.</p>
        </div>
        <Button as={Link} to={ROUTES.home} variant="primary">Create a link</Button>
      </header>

      <div className={styles.search}>
        <Input
          id="link-search"
          label="Search links"
          type="search"
          placeholder="Search by code or destination"
          hint="Searching the links loaded so far"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
      </div>

      {links.isPending ? (
        <div className={styles.loading}><Skeleton rows={6} /></div>
      ) : links.isError ? (
        <ErrorMessage error={links.error} onRetry={() => links.refetch()} />
      ) : filteredLinks.length === 0 ? (
        <EmptyState
          title={search ? "No links match that search" : "No links yet"}
          description={search ? "Try another code or destination URL." : ""}
          illustration={!search && <Illustration name="link" />}
          action={!search && (
            <Button as={Link} to={ROUTES.home} variant="primary">
              Shorten a link
            </Button>
          )}
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <th scope="col">Short link</th>
              <th scope="col">Destination</th>
              <th scope="col">Clicks</th>
              <th scope="col">Status</th>
              <th scope="col">Created</th>
              <th scope="col"><span className={styles.visuallyHidden}>Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {pageLinks.map((item) => {
              const expired = item.expiresOn && new Date(item.expiresOn).getTime() <= Date.now();
              const status = expired ? "Expired" : item.active ? "Active" : "Disabled";
              return (
                <tr key={item.id}>
                  <td>
                    <Link className={`${styles.shortLink} mono`} to={ROUTES.linkDetails(item.code)}>
                      {item.shortUrl}
                    </Link>
                  </td>
                  <td className={styles.destination} title={item.destination}>{item.destination}</td>
                  <td className={styles.clicks}>{formatNumber(item.clickCount)}</td>
                  <td>
                    <span className={styles.status}>
                      {item.active && !expired && <span className={styles.activeDot} aria-hidden="true" />}
                      <span className={expired || !item.active ? styles.inactive : ""}>{status}</span>
                    </span>
                  </td>
                  <td>{formatDate(item.createdOn)}</td>
                  <td>
                    <div className={styles.actions}>
                      <CopyButton value={item.shortUrl} label={`Copy ${item.shortUrl}`} />
                      <Link
                        className={styles.actionLink}
                        to={ROUTES.linkDetails(item.code)}
                        aria-label={`View analytics for ${item.code}`}
                      >
                        <ExternalLink size={16} aria-hidden="true" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="small"
                        aria-label={`${item.active ? "Disable" : "Enable"} ${item.code}`}
                        onClick={() => handleToggle(item)}
                        disabled={updateLink.isPending || expired}
                      >
                        {item.active ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="small"
                        aria-label={`Delete ${item.code}`}
                        onClick={() => setSelectedLink(item)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      {filteredLinks.length > 20 && (
        <div className={styles.pagination} aria-label="Link pages">
          <span>
            Showing {formatNumber((page - 1) * 20 + 1)}–{formatNumber(Math.min(page * 20, filteredLinks.length))} of {formatNumber(filteredLinks.length)}
          </span>
          <div>
            <Button variant="secondary" size="small" onClick={() => setPage((current) => current - 1)} disabled={page === 1}>
              Previous
            </Button>
            <Button variant="secondary" size="small" onClick={() => setPage((current) => current + 1)} disabled={page === pageCount}>
              Next
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selectedLink)}
        title="Delete this link?"
        onClose={() => setSelectedLink(null)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setSelectedLink(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete} disabled={deleteLink.isPending}>
              {deleteLink.isPending ? "Deleting…" : "Delete link"}
            </Button>
          </>
        }
      >
        <p>This action cannot be undone. The short link will no longer be available.</p>
      </Modal>
    </section>
  );
}
