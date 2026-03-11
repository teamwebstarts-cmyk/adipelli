import { useState, useEffect, useCallback } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';
import { issueService } from '../../../services';
import type { IIssue, IIssueComment, IssueStatus } from '@adipeli/shared-types/src/issue';
import toast from 'react-hot-toast';
import styles from './ReportIssueModal.module.css';

export interface ReportIssueModalProps {
  visible: boolean;
  onClose: () => void;
  entityType: string;
  entityId: string;
  entityTitle?: string;
  /** Admin mode: view all issues, update status, reply - no create */
  adminMode?: boolean;
}

const STATUS_LABELS: Record<IssueStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const STATUS_COLORS: Record<IssueStatus, string> = {
  open: '#EF4444',
  in_progress: '#F59E0B',
  resolved: '#10B981',
  closed: '#6B7280',
};

function getErrorMessage(err: unknown): string {
  const msg = (err as any)?.response?.data?.message || (err as any)?.message || 'Something went wrong';
  return typeof msg === 'string' ? msg : 'Something went wrong';
}

export function ReportIssueModal({
  visible,
  onClose,
  entityType,
  entityId,
  entityTitle,
  adminMode = false,
}: ReportIssueModalProps) {
  const [issues, setIssues] = useState<IIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newDescription, setNewDescription] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<IIssue | null>(null);
  const [commentText, setCommentText] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchIssues = useCallback(async () => {
    if (!visible || !entityId) return;
    setLoading(true);
    try {
      const list = await issueService.list(entityType, entityId);
      setIssues(list);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [visible, entityType, entityId]);

  useEffect(() => {
    if (visible) {
      fetchIssues();
      setSelectedIssue(null);
      setNewDescription('');
      setCommentText('');
    }
  }, [visible, fetchIssues]);

  const handleCreateIssue = async () => {
    const desc = newDescription.trim();
    if (!desc) {
      toast.error('Please describe the issue');
      return;
    }
    setSubmitting(true);
    try {
      const created = await issueService.create(entityType, entityId, desc);
      setIssues((prev) => [created, ...prev]);
      setNewDescription('');
      setSelectedIssue(created);
      toast.success('Issue reported successfully');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async () => {
    const text = commentText.trim();
    if (!text || !selectedIssue) return;
    setAddingComment(true);
    try {
      const updated = await issueService.addComment(selectedIssue._id!, text);
      setIssues((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));
      setSelectedIssue(updated);
      setCommentText('');
      toast.success('Comment added');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAddingComment(false);
    }
  };

  const handleUpdateStatus = async (status: IssueStatus) => {
    if (!selectedIssue) return;
    setUpdatingStatus(true);
    try {
      const updated = await issueService.updateStatus(selectedIssue._id!, status);
      setIssues((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));
      setSelectedIssue(updated);
      toast.success('Status updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const formatDate = (d: Date | string) => {
    const date = typeof d === 'string' ? new Date(d) : d;
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getUserName = (c: IIssueComment & { userId?: { name?: string; email?: string } }) => {
    const u = (c as any).userId;
    if (u?.name) return u.name;
    if (u?.email) return u.email;
    return c.role === 'admin' ? 'Admin' : 'User';
  };

  const getReporterName = (issue: IIssue) => {
    const u = (issue as any).userId;
    if (u?.name) return u.name;
    if (u?.email) return u.email;
    return 'Unknown';
  };

  if (!visible) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <AlertCircle color="#166534" size={24} />
            <h3 className={styles.headerTitle}>
              {entityTitle ? `Report Issue - ${entityTitle}` : 'Report Issue'}
            </h3>
          </div>
          <button onClick={onClose} className={styles.closeBtn}>
            <X size={24} />
          </button>
        </div>

        {selectedIssue ? (
          <div className={styles.conversation}>
            <button className={styles.backButton} onClick={() => setSelectedIssue(null)}>
              ← Back to issues
            </button>
            <div className={styles.issueMetaRow}>
              <span
                className={styles.statusBadge}
                style={{ backgroundColor: STATUS_COLORS[selectedIssue.status] }}
              >
                {STATUS_LABELS[selectedIssue.status]}
              </span>
              {adminMode && (
                <select
                  className={styles.statusSelect}
                  value={selectedIssue.status}
                  onChange={(e) => handleUpdateStatus(e.target.value as IssueStatus)}
                  disabled={updatingStatus}
                >
                  {(Object.keys(STATUS_LABELS) as IssueStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {adminMode && (
              <p className={styles.reporterInfo}>
                Reported by: <strong>{getReporterName(selectedIssue)}</strong>
              </p>
            )}
            <p className={styles.issueDesc}>{selectedIssue.description}</p>
            <h4 className={styles.commentsTitle}>Conversation</h4>
            <div className={styles.commentsList}>
              {selectedIssue.comments?.map((c: any) => (
                <div
                  key={c._id}
                  className={`${styles.commentBubble} ${
                    c.role === 'admin' ? styles.commentAdmin : styles.commentUser
                  }`}
                >
                  <span className={styles.commentRole}>{getUserName(c)}</span>
                  <p className={styles.commentText}>{c.text}</p>
                  <span className={styles.commentTime}>{formatDate(c.createdAt)}</span>
                </div>
              ))}
            </div>
            <div className={styles.commentInputRow}>
              <textarea
                className={styles.commentInput}
                placeholder={adminMode ? 'Reply to user...' : 'Add a comment...'}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={2}
                maxLength={1000}
                disabled={addingComment}
              />
              <button
                className={styles.sendBtn}
                onClick={handleAddComment}
                disabled={!commentText.trim() || addingComment}
              >
                {addingComment ? (
                  <span className={styles.spinner} />
                ) : (
                  <Send size={20} />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.content}>
            {!adminMode && (
              <div className={styles.newIssueSection}>
                <label className={styles.sectionLabel}>Report a new issue</label>
                <textarea
                  className={styles.descInput}
                  placeholder="Describe the issue..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  rows={3}
                  maxLength={500}
                  disabled={submitting}
                />
                <button
                  className={styles.submitBtn}
                  onClick={handleCreateIssue}
                  disabled={submitting || !newDescription.trim()}
                >
                  {submitting ? <span className={styles.spinner} /> : 'Submit Issue'}
                </button>
              </div>
            )}

            <h4 className={styles.issuesTitle}>{adminMode ? 'Issues' : 'Your issues'}</h4>
            {loading ? (
              <div className={styles.loader}>Loading...</div>
            ) : issues.length === 0 ? (
              <p className={styles.emptyText}>
                {adminMode ? 'No issues reported for this product' : 'No issues reported yet'}
              </p>
            ) : (
              <div className={styles.issueList}>
                {issues.map((issue) => (
                  <div
                    key={issue._id}
                    className={styles.issueCard}
                    onClick={() => setSelectedIssue(issue)}
                  >
                    <div className={styles.issueCardHeader}>
                      <span
                        className={styles.issueStatusBadge}
                        style={{
                          backgroundColor: STATUS_COLORS[issue.status] + '20',
                          color: STATUS_COLORS[issue.status],
                        }}
                      >
                        {STATUS_LABELS[issue.status]}
                      </span>
                      <span className={styles.issueDate}>{formatDate(issue.createdAt)}</span>
                    </div>
                    {adminMode && (
                      <span className={styles.issueReporter}>By: {getReporterName(issue)}</span>
                    )}
                    <p className={styles.issueDescPreview}>{issue.description}</p>
                    {issue.comments?.length ? (
                      <span className={styles.commentCount}>
                        {issue.comments.length} comment{issue.comments.length !== 1 ? 's' : ''}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
