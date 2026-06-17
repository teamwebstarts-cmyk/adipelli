import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, BarChart2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import type { IPromoProduct, PromoStatus } from '@adipeli/shared-types/src/promoProduct';
import { PROMO_STATUSES } from '@adipeli/shared-types/src/promoProduct';
import { promoProductService } from '../../services/promoProduct';
import { formatDate } from '../../utils/date';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

type StatusFilter = 'all' | PromoStatus;

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  ...PROMO_STATUSES.map((s) => ({ id: s, label: s.charAt(0).toUpperCase() + s.slice(1) })),
];

const PromoProductList: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<IPromoProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [detail, setDetail] = useState<IPromoProduct | null>(null);

  const fetchRows = useCallback(async () => {
    try {
      setLoading(true);
      const query: Record<string, string> = {};
      if (statusFilter !== 'all') query.status = statusFilter;
      const data = await promoProductService.list(query);
      setRows(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load promo products');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const enriched = r as IPromoProduct & {
        productName?: string;
        productCategory?: string;
        productUPC?: string;
      };
      const hay = [
        enriched.productName,
        enriched.productCategory,
        enriched.productUPC,
        String(r.productId),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rows, searchTerm]);

  const handleEnd = async (id: string) => {
    if (!window.confirm('End this promotional product?')) return;
    try {
      await promoProductService.end(id);
      toast.success('Promo ended');
      // Remove the row from local state immediately so the user sees
      // the delete take effect (the `end` endpoint only soft-deletes
      // by setting `status: "ended"`, so re-fetching alone would still
      // surface the row in the "All" tab).
      setRows((prev) => prev.filter((r) => String(r._id) !== id));
      setDetail((d) => (d && String(d._id) === id ? null : d));
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      toast.error(msg || 'Failed to end promo');
    }
  };

  const columns: Column<IPromoProduct>[] = [
    {
      header: 'Product',
      width: '36%',
      cell: (row) => {
        const enriched = row as IPromoProduct & {
          productName?: string;
          productCategory?: string;
          productImage?: string | null;
        };
        const name = enriched.productName || 'Untitled product';
        const category = enriched.productCategory
          ? String(enriched.productCategory).replace(/_/g, ' ')
          : '';
        return (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              minWidth: 0,
              maxWidth: '100%',
            }}
          >
            {enriched.productImage ? (
              <img
                src={enriched.productImage}
                alt={name}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  objectFit: 'cover',
                  background: '#f3f4f6',
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  background: '#f3f4f6',
                  flexShrink: 0,
                }}
              />
            )}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                minWidth: 0,
                flex: 1,
              }}
            >
              <span
                title={name}
                style={{
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                  display: 'block',
                }}
              >
                {name}
              </span>
              {category ? (
                <span
                  title={category}
                  style={{
                    fontSize: 12,
                    color: '#6b7280',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%',
                    display: 'block',
                  }}
                >
                  {category}
                </span>
              ) : null}
            </div>
          </div>
        );
      },
    },
    { header: 'Status', cell: (row) => <span>{row.status}</span> },
    { header: 'Coins', cell: (row) => <span>{row.coinReward}</span> },
    { header: 'Max claims', cell: (row) => <span>{row.maxClaims}</span> },
    { header: 'Spend $', cell: (row) => <span>{row.spendThreshold}</span> },
    {
      header: 'Active period',
      cell: (row) => (
        <span style={{ fontSize: 12 }}>
          {formatDate(row.startsAt)} → {formatDate(row.endsAt)}
        </span>
      ),
    },
    {
      header: '',
      align: 'right',
      cell: (row) => (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button
            size="sm"
            variant="ghost"
            icon={<BarChart2 size={14} />}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/promo-product/${String(row._id)}/progress`);
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/promo-product/edit/${String(row._id)}`);
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 size={14} />}
            onClick={(e) => {
              e.stopPropagation();
              handleEnd(String(row._id));
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1400, margin: '0 auto' }}>
      <SectionHeader title="Promotion Management" breadcrumb="Promo list" />

      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <Button variant="primary" icon={<Plus size={18} />} onClick={() => navigate('/promo-product/create')}>
          Create promo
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
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 14,
                  color: statusFilter === tab.id ? '#166534' : '#6b7280',
                  borderBottom: statusFilter === tab.id ? '2px solid #166534' : '2px solid transparent',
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
              placeholder="Search by product name, category, or UPC…"
              icon={<Search size={16} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              fullWidth
            />
          </div>
        </div>

        <Table
          data={filtered}
          columns={columns}
          isLoading={loading}
          onRowClick={(row) => setDetail(row)}
          getRowId={(row) => String(row._id ?? '')}
        />
      </Card>

      {detail && (
        <Modal
          isOpen
          onClose={() => setDetail(null)}
          title={
            (detail as IPromoProduct & { productName?: string }).productName
              ? `${(detail as IPromoProduct & { productName?: string }).productName} promo`
              : 'Promo product'
          }
          size="md"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, color: '#374151' }}>
            <div><strong>Status</strong> — {detail.status}</div>
            <div><strong>Coins / claim</strong> — {detail.coinReward}</div>
            <div><strong>Max claims</strong> — {detail.maxClaims}</div>
            <div><strong>Spend threshold</strong> — ${detail.spendThreshold}</div>
            <div>
              <strong>Active period</strong> — {formatDate(detail.startsAt)} → {formatDate(detail.endsAt)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
              <Button variant="primary" onClick={() => navigate(`/promo-product/edit/${String(detail._id)}`)}>
                Edit
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default PromoProductList;
