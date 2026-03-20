import React, { useEffect, useState } from 'react';
import { formatDate } from '../../utils/date';
import { Pagination } from '../../components/common/Pagination';

import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/Loader/Loader';
import { Search, Calendar } from 'lucide-react';
import { storeService } from '../../services/store';
import { type IDeletedStorePopulated } from '@adipeli/shared-types/src/deletedStore';
import styles from './StoreList.module.css';
import toast from 'react-hot-toast';

const DeletedStores: React.FC = () => {
  const [deletedStores, setDeletedStores] = useState<IDeletedStorePopulated[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Debounce search
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1); // Reset to page 1 on new search
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Initial load
  useEffect(() => {
    fetchDeletedStores();
  }, [currentPage, pageSize, debouncedSearch]);

  const fetchDeletedStores = async () => {
    try {
      setLoading(true);
      const result = await storeService.getDeletedStores({
        storeName: debouncedSearch || undefined,
        limit: pageSize,
        skip: (currentPage - 1) * pageSize,
      });
      setDeletedStores(result.deletedStores);
      setTotal(result.total);
    } catch (error) {
      console.error('Failed to fetch deleted stores', error);
      toast.error('Failed to fetch deleted stores');
    } finally {
      setLoading(false);
    }
  };



  const columns: Column<IDeletedStorePopulated>[] = [
    {
      header: 'Store Name',
      cell: (row) => (
        <div>
          <div className={styles.storeName}>{row.storeName}</div>
          {row.category && (
            <div style={{ fontSize: '12px', color: '#6b7280' }}>
              {row.category.replace(/_/g, ' ')}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Owner',
      cell: (row) => (
        <div>
          {row.ownerId ? (
            <>
              <div style={{ fontWeight: 500 }}>{row.ownerId.name}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                {row.ownerId.email}
              </div>
            </>
          ) : row.metadata?.ownerName ? (
            <>
              <div style={{ fontWeight: 500 }}>{row.metadata.ownerName}</div>
              {row.metadata.ownerEmail && (
                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                  {row.metadata.ownerEmail}
                </div>
              )}
            </>
          ) : (
            <span style={{ color: '#9ca3af' }}>N/A</span>
          )}
        </div>
      ),
    },
    {
      header: 'Location',
      cell: (row) => (
        <div style={{ fontSize: '13px', color: '#6b7280' }}>
          {row.location?.address || 'N/A'}
        </div>
      ),
    },
    {
      header: 'Deleted Date',
      cell: (row) => (
        <div style={{ fontSize: '13px' }}>
          <div>{formatDate(row.deletedAt)}</div>
          {row.deletedBy ? (
            <div style={{ fontSize: '11px', color: '#6b7280' }}>
              by {row.deletedBy.name}
            </div>
          ) : row.metadata?.deletedByName ? (
            <div style={{ fontSize: '11px', color: '#6b7280' }}>
              by {row.metadata.deletedByName}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      header: 'Records Deleted',
      cell: (row) => {
        const meta = row.metadata || {};
        const totalRecords =
          (meta.totalInventoryItems || 0) +
          (meta.totalPurchases || 0) +
          (meta.totalCarts || 0) +
          (meta.totalEvents || 0) +
          (meta.totalCouponRedemptions || 0);

        return (
          <div style={{ fontSize: '13px' }}>
            <div style={{ fontWeight: 600 }}>{totalRecords} records</div>
            <div style={{ fontSize: '11px', color: '#6b7280' }}>
              {meta.totalInventoryItems || 0} inventory,{' '}
              {meta.totalPurchases || 0} purchases
            </div>
          </div>
        );
      },
    },
    {
      header: 'Status Before Deletion',
      cell: (row) => {
        const meta = row.metadata || {};
        const verified = meta.verified;
        const status = meta.status || 'UNKNOWN';

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <Badge variant={verified ? 'success' : 'neutral'}>
              {verified ? 'Verified' : 'Unverified'}
            </Badge>
            <div style={{ fontSize: '11px' }}>
              <Badge variant="neutral">
                {status}
              </Badge>
            </div>
          </div>
        );
      },
    },
  ];

  // Only show full page loader if we have no data at all (initial load)
  if (loading && deletedStores.length === 0 && !search) {
    return <Loader message="Loading deleted stores..." />;
  }

  return (
    <div className={styles.page}>
      <SectionHeader title="Deleted Stores" breadcrumb="Store Management > Deleted Stores" />

      <Card noPadding>
        {/* Search Filter */}
        <div className={styles.filters}>
          <div className={styles.filterSearch} style={{ maxWidth: '400px' }}>
            <Input
              placeholder="Search deleted stores..."
              icon={<Search size={16} />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                // Page reset is handled in debounce effect
              }}
              style={{ marginBottom: 0 }}
            />
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280', padding: '0 16px' }}>
            <Calendar size={14} style={{ display: 'inline', marginRight: '4px' }} />
            Total: {total} deleted stores
          </div>
        </div>

        <Table
          data={deletedStores}
          columns={columns}
          onRowClick={() => { }}
          isLoading={loading}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(total / pageSize)}
          totalItems={total}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          onPageChange={setCurrentPage}
        />
      </Card>
    </div>
  );
};

export default DeletedStores;
