import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Trash2, List } from 'lucide-react';
import toast from 'react-hot-toast';
import type { ITask } from '@adipeli/shared-types/src/task';
import { TASK_CATEGORIES, normalizeTaskReward, type TaskCategory } from '@adipeli/shared-types/src/task';
import { taskService } from '../../services/task';
import { formatDate } from '../../utils/date';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

type CategoryFilter = 'all' | TaskCategory;

function displayReward(reward: string): string {
  return normalizeTaskReward(reward);
}

const TaskList: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<ITask[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [detailTask, setDetailTask] = useState<ITask | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const query: Record<string, string> = {};
      if (categoryFilter !== 'all') query.category = categoryFilter;
      const data = await taskService.find(query);
      setTasks(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load tasks');
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const filteredTasks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((t) => {
      const hay = [
        t.heading,
        t.subHeading,
        t.reward,
        t.description,
        t.storeTypeTags?.join(' '),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [tasks, searchTerm]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await taskService.delete(id);
      toast.success('Task deleted');
      fetchTasks();
      setDetailTask((d) => (d && String(d._id) === id ? null : d));
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      toast.error(msg || 'Failed to delete task');
    }
  };

  const categoryTabs: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: 'All tasks' },
    ...TASK_CATEGORIES.map((c) => ({
      id: c,
      label: c.charAt(0).toUpperCase() + c.slice(1),
    })),
  ];

  const columns: Column<ITask>[] = [
    {
      header: '',
      width: 56,
      cell: (row) =>
        row.image ? (
          <img
            src={row.image}
            alt=""
            style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', border: '1px solid #e5e7eb' }}
          />
        ) : (
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: '#f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <List size={18} color="#9ca3af" />
          </div>
        ),
    },
    {
      header: 'Heading',
      cell: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{row.heading}</div>
          {row.subHeading ? (
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{row.subHeading}</div>
          ) : null}
        </div>
      ),
    },
    {
      header: 'Type',
      cell: (row) => (
        <span style={{ textTransform: 'capitalize', fontSize: 13, color: '#374151' }}>{row.category}</span>
      ),
    },
    {
      header: 'Reward',
      cell: (row) => (
        <span style={{ fontSize: 13, color: '#166534', fontWeight: 500 }}>{displayReward(row.reward)}</span>
      ),
    },
    {
      header: 'Expires',
      cell: (row) => <span style={{ fontSize: 13 }}>{formatDate(row.expiresAt)}</span>,
    },
    {
      header: '',
      align: 'right',
      cell: (row) => (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setDetailTask(row);
            }}
          >
            Details
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 size={14} />}
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(String(row._id));
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1400, margin: '0 auto' }}>
      <SectionHeader title="Task Management" breadcrumb="Task list" />

      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <Button variant="primary" icon={<Plus size={18} />} onClick={() => navigate('/task/create')}>
          Create task
        </Button>
      </div>

      <Card noPadding>
        <div style={{ padding: 16, borderBottom: '1px solid #f3f4f6' }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              marginBottom: 16,
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 14,
                  color: categoryFilter === tab.id ? '#166534' : '#6b7280',
                  borderBottom: categoryFilter === tab.id ? '2px solid #166534' : '2px solid transparent',
                  marginBottom: -1,
                  background: 'none',
                  border: 'none',
                  fontFamily: 'inherit',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ maxWidth: 360 }}>
            <Input
              placeholder="Search heading, reward, description, categories…"
              icon={<Search size={16} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              fullWidth
            />
          </div>
        </div>

        <Table
          data={filteredTasks}
          columns={columns}
          isLoading={loading}
          onRowClick={(row) => setDetailTask(row)}
          getRowId={(row) => String(row._id ?? '')}
        />
      </Card>

      {detailTask && (
        <Modal isOpen onClose={() => setDetailTask(null)} title={detailTask.heading} size="md">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, color: '#374151' }}>
            {detailTask.image ? (
              <img
                src={detailTask.image}
                alt=""
                style={{ maxWidth: '100%', maxHeight: 180, borderRadius: 8, objectFit: 'cover' }}
              />
            ) : null}
            {detailTask.subHeading ? (
              <div>
                <strong>Sub-heading</strong> — {detailTask.subHeading}
              </div>
            ) : null}
            <div>
              <strong>Reward</strong> — {displayReward(detailTask.reward)}
            </div>
            <div>
              <strong>Expires</strong> — {formatDate(detailTask.expiresAt)}
            </div>
            <div>
              <strong>Type</strong> — <span style={{ textTransform: 'capitalize' }}>{detailTask.category}</span>
            </div>
            {detailTask.badge ? (
              <div>
                <strong>Badge</strong> — {detailTask.badge.toUpperCase()}
              </div>
            ) : null}
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <span>
                <strong>In-store only</strong> — {detailTask.inStoreOnly ? 'Yes' : 'No'}
              </span>
              <span>
                <strong>Receipt required</strong> — {detailTask.receiptRequired ? 'Yes' : 'No'}
              </span>
            </div>
            {detailTask.storeTypeTags && detailTask.storeTypeTags.length > 0 ? (
              <div>
                <strong>Store categories</strong> — {detailTask.storeTypeTags.map((n) => n.replace(/_/g, ' ')).join(', ')}
              </div>
            ) : null}
            <div>
              <strong>Description</strong>
              <p style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{detailTask.description}</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <Button variant="outline" onClick={() => setDetailTask(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                icon={<Trash2 size={16} />}
                onClick={() => {
                  handleDelete(String(detailTask._id));
                }}
              >
                Delete task
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TaskList;
