import React, { useEffect, useMemo, useState } from "react";
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Modal } from '../../components/common/Modal';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Loader } from '../../components/Loader/Loader';
import { Search, CheckCircle, AlertCircle, ArrowUpDown, ArrowUp, ArrowDown, Coffee } from 'lucide-react';
import { storeService } from '../../services/store';
import { type IStore } from '@adipeli/shared-types/src/store';
import styles from './StoreList.module.css';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { categoryService } from '../../services/category';
import { type ICategory } from '@adipeli/shared-types/src/category';

import { Button } from '../../components/common/Button';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const StoreList: React.FC = () => {
  const [stores, setStores] = useState<IStore[]>([]);
  const [categories, setCategories] = useState<ICategory[]>([]); // Derived from store + system
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // const [filterStatus, setFilterStatus] = useState<string>("ALL"); // Removed
  const [filterVerified, setFilterVerified] = useState<string>("ALL"); // New Filter
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [selectedStore, setSelectedStore] = useState<IStore | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null); // Store ID to delete
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [verifyConfirm, setVerifyConfirm] = useState<{ id: string, name: string, newStatus: boolean } | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const [storesData, categoriesData] = await Promise.all([
        storeService.find(),
        categoryService.find({ type: 'store' })
      ]);
      setStores(storesData);
      setCategories(categoriesData);
    } catch (error) {
      console.error("Failed to fetch data", error);
      toast.error("Failed to fetch stores");
    } finally {
      if (showLoader) setLoading(false);
    }
  };


  const handleDelete = async () => {
    if (!showDeleteConfirm) return;
    try {
      await storeService.remove(showDeleteConfirm);
      await fetchData(); // Keep loader or not? Delete is significant, maybe keep loader or use false
      setShowDeleteConfirm(null);
      toast.success("Store deleted successfully");
    } catch (err) {
      console.error("Delete failed", err);
      toast.error("Failed to delete store");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await Promise.all(selectedIds.map(id => storeService.remove(id)));
      await fetchData();
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
      toast.success(`${selectedIds.length} store(s) deleted successfully`);
    } catch (err) {
      console.error("Bulk delete failed", err);
      toast.error("Failed to delete some stores");
    }
  };

  const handleVerifyToggle = (store: IStore) => {
    const currentVerified = store.verified || false;
    const id = (store as any).id || (store as any)._id;
    setVerifyConfirm({ id, name: store.name, newStatus: !currentVerified });
  };

  const confirmVerify = async () => {
    if (!verifyConfirm) return;
    setIsVerifying(true);
    try {
      await storeService.updateVerification(verifyConfirm.id, verifyConfirm.newStatus);
      await fetchData(false); // Do not show loader
      setVerifyConfirm(null);
      toast.success(`Store ${verifyConfirm.newStatus ? 'Verified' : 'Unverified'} Successfully`);
    } catch (err) {
      console.error("Verify update failed", err);
      toast.error("Failed to update verification status");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // ... filter logic ...
  const filterOptions = useMemo(() => {
    const storeCats = new Set(stores.map(s => s.category).filter((c): c is string => !!c));
    const systemCats = new Set(categories.map(c => c.name || '').filter((c): c is string => !!c));
    const combined = Array.from(new Set([...storeCats, ...systemCats])).sort();
    return combined.map(c => ({ value: c, label: c }));
  }, [stores, categories]);

  const processedData = useMemo(() => {
    let data = stores.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase());

      let matchesVerified = true;
      if (filterVerified === "VERIFIED") matchesVerified = !!s.verified;
      if (filterVerified === "UNVERIFIED") matchesVerified = !s.verified;

      const matchesCategory = filterCategory === "ALL" || s.category === filterCategory;
      return matchesSearch && matchesVerified && matchesCategory;
    });

    if (sortConfig) {
      data = [...data].sort((a, b) => {
        let aValue: any = '';
        let bValue: any = '';

        if (sortConfig.key === 'name') {
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
        } else if (sortConfig.key === 'rating') {
          aValue = a.rating?.avg || 0;
          bValue = b.rating?.avg || 0;
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return data;
  }, [stores, search, filterVerified, filterCategory, sortConfig]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return processedData.slice(start, start + pageSize);
  }, [processedData, currentPage, pageSize]);

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortConfig?.key !== columnKey) return <ArrowUpDown size={14} style={{ marginLeft: 6, opacity: 0.3 }} />;
    return sortConfig.direction === 'asc'
      ? <ArrowUp size={14} style={{ marginLeft: 6, color: '#4f46e5' }} />
      : <ArrowDown size={14} style={{ marginLeft: 6, color: '#4f46e5' }} />;
  };

  const columns: Column<IStore>[] = [
    {
      header: (
        <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => handleSort('name')}>
          Store Name <SortIcon columnKey="name" />
        </div>
      ),
      cell: (row) => (
        <div>
          <div className={styles.storeName}>{row.name}</div>
          <div className={styles.ownerId}>
            {typeof row.ownerId === 'object' && row.ownerId !== null
              ? (row.ownerId as any).name || (row.ownerId as any).email
              : row.ownerId}
          </div>
        </div>
      )
    },
    {
      header: 'Category',
      accessorKey: 'category',
      cell: (row) => <span>{(row.category || '').replace(/_/g, ' ')}</span>
    },
    {
      header: 'Location',
      cell: (row) => <span style={{ fontSize: '13px', color: '#6b7280' }}>{row.location?.address || 'N/A'}</span>
    },
    {
      header: 'Verified',
      cell: (row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <label className={styles.switch}>
            <input
              type="checkbox"
              checked={!!row.verified}
              onChange={() => handleVerifyToggle(row)}
            />
            <span className={styles.slider}></span>
          </label>
        </div>
      )
    },
    {
      header: 'Status',
      cell: (row) => {
        const status = (row.status as string || '').toLowerCase();
        const variant = status === 'active' ? 'success' :
          status === 'pending' ? 'warning' : 'neutral';
        return <Badge variant={variant as any}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
      }
    },
    {
      header: 'Streak',
      cell: (row: any) => {
        const isPartner = row.isStreakPartner && row.streakConfig?.isActive;
        return isPartner ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600, background: '#dcfce7', color: '#166534' }}>
            <Coffee size={12} /> Active
          </span>
        ) : (
          <span style={{ fontSize: '11px', color: '#9ca3af' }}>—</span>
        );
      }
    },
    {
      header: (
        <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => handleSort('rating')}>
          Rating <SortIcon columnKey="rating" />
        </div>
      ),
      cell: (row) => <span className={styles.rating}>{row.rating?.avg || 0} <span className={styles.ratingCount}>({row.rating?.count || 0})</span></span>
    },
    {
      header: 'Action',
      cell: (row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="outline" size="sm" style={{ color: '#ef4444', borderColor: '#fee2e2' }} onClick={(e) => {
            e.stopPropagation();
            const storeId = (row as any).id || (row as any)._id;
            setShowDeleteConfirm(storeId);
          }}>
            <Trash2 size={14} />
          </Button>
        </div>
      )
    }
  ];

  if (loading) {
    return <Loader message="Loading stores..." />;
  }

  return (
    <div className={styles.page}>
      <SectionHeader title="Store Management" breadcrumb="Store List" />

      <Card noPadding>
        {/* Filters */}
        <div className={styles.filters}>
          <div style={{ width: '220px' }}>
            <SearchableSelect
              options={filterOptions}
              value={filterCategory === 'ALL' ? '' : filterCategory}
              onChange={(val) => setFilterCategory(val || 'ALL')}
              placeholder="All Categories"
            />
          </div>
          <div className={styles.filterSelect}>
            <Select
              options={[
                { value: 'ALL', label: 'All Status' },
                { value: 'VERIFIED', label: 'Verified' },
                { value: 'UNVERIFIED', label: 'Unverified' }
              ]}
              value={filterVerified}
              onChange={(e) => setFilterVerified(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>
          <div className={styles.filterSearch}>
            <Input
              placeholder="Search stores..."
              icon={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className={styles.selectionBar}>
            <span className={styles.selectionCount}>{selectedIds.length} selected</span>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>Clear selection</Button>
            <Button variant="outline" size="sm" style={{ color: '#dc2626', borderColor: '#fecaca' }} icon={<Trash2 size={14} />} onClick={() => setShowBulkDeleteConfirm(true)}>Delete selected</Button>
          </div>
        )}
        <Table
          data={paginated}
          columns={columns}
          onRowClick={(store) => setSelectedStore(store as IStore)}
          isLoading={false}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          getRowId={(row) => String((row as any)._id ?? (row as any).id ?? '')}
        />
        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(processedData.length / pageSize)}
          totalItems={processedData.length}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          onPageChange={setCurrentPage}
        />
      </Card>

      {/* Detail / Edit Modal */}
      <Modal
        isOpen={!!selectedStore && !showDeleteConfirm && !verifyConfirm}
        onClose={() => { setSelectedStore(null); }}
        title="Store Details"
        size="lg"
      >
        {selectedStore && (
          <div className={styles.detailView}>
            {/* Detail UI */}
            <div className={styles.detailHeader}>
              <div style={{ width: '64px', height: '64px', borderRadius: '12px', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold', color: '#9ca3af' }}>
                {selectedStore.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>{selectedStore.name}</h3>
                <div style={{ display: 'flex', gap: '8px', fontSize: '13px', color: '#6b7280' }}>
                  <span>{(selectedStore.category || '').replace(/_/g, ' ')}</span>
                  <span>•</span>
                  <span>{selectedStore.location?.address || 'No Address'}</span>
                </div>
              </div>
            </div>

            <div className={styles.detailGrid}>
              <div className={styles.detailCard}>
                <div className={styles.detailLabel}>Description</div>
                <div className={styles.detailValue}>{selectedStore.description || 'No description provided.'}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className={styles.detailCard}>
                  <div className={styles.detailLabel}>Status</div>
                  <Badge variant={(selectedStore.status as any) === 'ACTIVE' ? 'success' : (selectedStore.status as any) === 'PENDING' ? 'warning' : 'neutral'}>
                    {selectedStore.status}
                  </Badge>
                </div>
                <div className={styles.detailCard}>
                  <div className={styles.detailLabel}>Verified</div>
                  <Badge variant={selectedStore.verified ? 'info' : 'neutral'}>
                    {selectedStore.verified ? 'Yes' : 'No'}
                  </Badge>
                </div>
              </div>

              <div className={styles.detailCard}>
                <div className={styles.detailLabel}>Contact Info</div>
                <div className={styles.detailValue}>
                  {typeof selectedStore.ownerId === 'object' && selectedStore.ownerId !== null ? (
                    <>
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>{(selectedStore.ownerId as any).name || 'Unknown Name'}</div>
                      <div style={{ color: '#4b5563' }}>{(selectedStore.ownerId as any).email || 'No email provided'}</div>
                      <div style={{ color: '#6b7280', fontSize: '13px' }}>{(selectedStore.ownerId as any).phone || 'No phone number'}</div>
                    </>
                  ) : (
                    <div style={{ color: '#9ca3af', fontStyle: 'italic' }}>
                      No contact information found.
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.detailCard}>
                <div className={styles.detailLabel}>Documents</div>
                <div className={styles.docList}>
                  {selectedStore.gstDocument && (
                    <div className={`${styles.docBox} ${styles.clickable}`} onClick={() => window.open(selectedStore.gstDocument, '_blank')}>
                      <CheckCircle size={16} color="#16a34a" /> GST Document
                    </div>
                  )}
                  {selectedStore.licenseDocument && (
                    <div className={`${styles.docBox} ${styles.clickable}`} onClick={() => window.open(selectedStore.licenseDocument, '_blank')}>
                      <AlertCircle size={16} color="#ca8a04" /> License
                    </div>
                  )}
                  {!selectedStore.gstDocument && !selectedStore.licenseDocument && (
                    <div className={styles.docBox} style={{ color: '#9ca3af' }}>No documents uploaded</div>
                  )}
                </div>
              </div>

              {/* Streak Partner Section */}
              <div className={styles.detailCard}>
                <div className={styles.detailLabel} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Coffee size={14} color="#166534" /> Coffee Streak Partner
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
                  <div style={{ fontSize: '13px', color: '#6b7280' }}>
                    {(selectedStore as any).isStreakPartner
                      ? 'This store is enrolled in the Coffee Streak program'
                      : 'Not enrolled in Coffee Streak'}
                  </div>
                  <label className={styles.switch}>
                    <input
                      type="checkbox"
                      checked={!!(selectedStore as any).isStreakPartner && (selectedStore as any).streakConfig?.isActive}
                      onChange={async () => {
                        const storeId = (selectedStore as any)._id || (selectedStore as any).id;
                        const currentlyActive = (selectedStore as any).isStreakPartner && (selectedStore as any).streakConfig?.isActive;
                        try {
                          await storeService.update(storeId, {
                            isStreakPartner: !currentlyActive,
                            streakConfig: {
                              ...((selectedStore as any).streakConfig || {}),
                              isActive: !currentlyActive,
                              enrolledAt: !currentlyActive ? new Date() : (selectedStore as any).streakConfig?.enrolledAt,
                            }
                          } as any);
                          toast.success(currentlyActive ? 'Streak partner disabled' : 'Streak partner enabled');
                          fetchData(false);
                          setSelectedStore(null);
                        } catch (err) {
                          toast.error('Failed to update streak status');
                        }
                      }}
                    />
                    <span className={styles.slider}></span>
                  </label>
                </div>
                {(selectedStore as any).isStreakPartner && (selectedStore as any).streakConfig && (
                  <div style={{ marginTop: '12px', padding: '10px', background: '#f9fafb', borderRadius: '8px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: '#6b7280' }}>Min Purchase</span>
                      <span style={{ fontWeight: 500 }}>${(selectedStore as any).streakConfig.minPurchaseAmount?.toFixed(2) || '0.00'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: '#6b7280' }}>Aliases</span>
                      <span style={{ fontWeight: 500 }}>{(selectedStore as any).streakConfig.aliases?.join(', ') || 'None'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6b7280' }}>Enrolled</span>
                      <span style={{ fontWeight: 500 }}>{(selectedStore as any).streakConfig.enrolledAt ? new Date((selectedStore as any).streakConfig.enrolledAt).toLocaleDateString() : '—'}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Delete Store"
        size="sm"
      >
        <div style={{ padding: '0 0 10px 0' }}>
          <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>Are you sure you want to delete this store? This action cannot be undone.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="ghost" onClick={() => setShowDeleteConfirm(null)}>Cancel</Button>
            <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Modal>

      {/* Bulk Delete Confirmation */}
      <Modal
        isOpen={showBulkDeleteConfirm}
        onClose={() => setShowBulkDeleteConfirm(false)}
        title="Delete selected stores"
        size="sm"
      >
        <div style={{ padding: '0 0 10px 0' }}>
          <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>Are you sure you want to delete {selectedIds.length} store(s)? This action cannot be undone.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="ghost" onClick={() => setShowBulkDeleteConfirm(false)}>Cancel</Button>
            <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleBulkDelete}>Delete all</Button>
          </div>
        </div>
      </Modal>

      {/* Verification Confirmation */}
      <Modal
        isOpen={!!verifyConfirm}
        onClose={() => setVerifyConfirm(null)}
        title={verifyConfirm?.newStatus ? "Verify Store" : "Unverify Store"}
        size="sm"
      >
        <div style={{ padding: '0 0 10px 0' }}>
          <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>
            Are you sure you want to {verifyConfirm?.newStatus ? 'verify' : 'unverify'} <strong>{verifyConfirm?.name}</strong>?
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="ghost" type="button" onClick={() => setVerifyConfirm(null)} disabled={isVerifying}>Cancel</Button>
            <Button variant="primary" type="button" onClick={confirmVerify} disabled={isVerifying}>
              {isVerifying ? <Loader inline message="" /> : 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default StoreList;
