import { useState, useEffect, useCallback } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/Loader/Loader';
import { Edit2, Package, Flag, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { issueService } from '../../services';
import { useNavigate } from 'react-router-dom';
import { ReportIssueModal } from '../../components/common/ReportIssueModal';
import styles from './ProductList.module.css';

type ProductWithIssues = {
  _id: string;
  name: string;
  category?: string;
  images?: string[];
  sku?: string;
  upc?: string;
  issueCount: number;
  openCount: number;
  inProgressCount: number;
};

const ProductsWithIssues: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductWithIssues[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportIssueProduct, setReportIssueProduct] = useState<{ id: string; name: string } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await issueService.getProductsWithIssues('product');
      setProducts(data);
    } catch (error) {
      console.error('Failed to fetch products with issues', error);
      toast.error('Failed to fetch products with issues');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columns: Column<ProductWithIssues>[] = [
    {
      header: 'Product',
      cell: (row) => (
        <div className={styles.productCell}>
          <div style={{ position: 'relative' }}>
            {row.images?.[0] ? (
              <img src={row.images[0]} alt="" className={styles.productImage} loading="lazy" />
            ) : (
              <div
                className={styles.productImage}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#f1f5f9',
                  color: '#94a3b8',
                }}
              >
                <Package size={20} />
              </div>
            )}
          </div>
          <div>
            <div
              className={styles.productName}
              style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}
            >
              {row.name}
            </div>
            <div className={styles.productId}>ID: {row._id}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Category',
      cell: (row) => <span>{(row.category || '-').replace(/_/g, ' ')}</span>,
    },
    {
      header: 'Issues',
      cell: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '13px' }}>
          <span style={{ fontWeight: 600, color: '#111827' }}>Total: {row.issueCount}</span>
          {row.openCount > 0 && (
            <span style={{ color: '#ef4444', fontWeight: 500 }}>Open: {row.openCount}</span>
          )}
          {row.inProgressCount > 0 && (
            <span style={{ color: '#f59e0b', fontWeight: 500 }}>In Progress: {row.inProgressCount}</span>
          )}
        </div>
      ),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className={styles.actionCell} style={{ display: 'flex', gap: '8px' }}>
          <Button
            size="sm"
            variant="outline"
            icon={<Flag size={16} />}
            onClick={(e) => {
              e.stopPropagation();
              setReportIssueProduct({ id: row._id, name: row.name });
            }}
            title="View / manage issues"
          >
            Manage
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Edit2 size={16} />}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/product/edit/${row._id}`);
            }}
          />
        </div>
      ),
    },
  ];

  if (loading) {
    return <Loader message="Loading products with issues..." />;
  }

  return (
    <div className={styles.page}>
      <SectionHeader
        title="Product Management"
        breadcrumb="Products with Issues"
      />

      <Card noPadding>
        {products.length === 0 ? (
          <div
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              color: '#6b7280',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <AlertCircle size={48} color="#9ca3af" />
            <p style={{ fontSize: '16px', color: '#374151' }}>No products with issues</p>
            <p style={{ fontSize: '14px' }}>Issues reported by users will appear here.</p>
          </div>
        ) : (
          <Table
            data={products}
            columns={columns}
            isLoading={false}
          />
        )}
      </Card>

      <ReportIssueModal
        visible={!!reportIssueProduct}
        onClose={() => {
          setReportIssueProduct(null);
          fetchData(); // Refresh list when modal closes (issues may have been resolved)
        }}
        entityType="product"
        entityId={reportIssueProduct?.id || ''}
        entityTitle={reportIssueProduct?.name}
        adminMode
      />
    </div>
  );
};

export default ProductsWithIssues;
