import React, { useState, useMemo } from 'react';
import { formatDate } from '../../utils/date';
import { Pagination } from '../../components/common/Pagination';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Badge } from '../../components/common/Badge';
import { Search, Calendar } from 'lucide-react';
import styles from './Activity.module.css';

interface ActivityLog {
  id: string;
  action: 'Edit' | 'Delete' | 'Approve' | 'Reject' | 'Create';
  module: 'Store' | 'Product' | 'Category' | 'User';
  description: string;
  performedBy: string;
  date: string; // ISO string 2023-10-25T10:00:00
}

const Activity: React.FC = () => {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [pageSize, setPageSize] = useState(10);

  const [activities] = useState<ActivityLog[]>([
    { id: '1', action: 'Approve', module: 'Store', description: 'Approved "Alpha Store" details', performedBy: 'Admin User', date: '2023-10-25T10:30:00' },
    { id: '2', action: 'Edit', module: 'Product', description: 'Updated price for "Wireless Headphones"', performedBy: 'Admin User', date: '2023-10-25T09:15:00' },
    { id: '3', action: 'Create', module: 'Category', description: 'Created new category "Smart Home"', performedBy: 'Manager', date: '2023-10-24T16:45:00' },
    { id: '4', action: 'Reject', module: 'Store', description: 'Rejected "Beta Shop" due to missing docs', performedBy: 'Admin User', date: '2023-10-24T14:20:00' },
    { id: '5', action: 'Delete', module: 'Product', description: 'Deleted "Old Inventory Item"', performedBy: 'Admin User', date: '2023-10-23T11:00:00' },
    { id: '6', action: 'Edit', module: 'User', description: 'Updated profile for User #123', performedBy: 'Super Admin', date: '2023-10-23T10:00:00' },
    { id: '7', action: 'Approve', module: 'Product', description: 'Approved "Gaming Mouse"', performedBy: 'Manager', date: '2023-10-22T09:30:00' },
  ]);

  const filteredActivities = useMemo(() => {
    return activities.filter(act => {
      const matchesSearch = act.description.toLowerCase().includes(search.toLowerCase()) ||
        act.performedBy.toLowerCase().includes(search.toLowerCase());
      const matchesModule = moduleFilter === 'All' || act.module === moduleFilter;
      const matchesAction = actionFilter === 'All' || act.action === actionFilter;
      const matchesDate = !dateFilter || act.date.startsWith(dateFilter);

      return matchesSearch && matchesModule && matchesAction && matchesDate;
    });
  }, [activities, search, moduleFilter, actionFilter, dateFilter]);

  const columns: Column<ActivityLog>[] = [
    {
      header: 'Action / Module',
      cell: (row) => (
        <div className={styles.actionCell}>
          <div className={styles.actionContent}>
            {row.action}
            <span className={styles.moduleText}>• {row.module}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Description',
      accessorKey: 'description',
      width: '40%'
    },
    {
      header: 'Performed By',
      accessorKey: 'performedBy',
      cell: (row) => <span className={styles.userText}>{row.performedBy}</span>
    },
    {
      header: 'Date & Time',
      cell: (row) => {
        const d = new Date(row.date);
        return (
          <div className={styles.dateCell}>
            <div>{formatDate(d)}</div>
            <div className={styles.timeText}>{d.toLocaleTimeString()}</div>
          </div>
        );
      }
    },
    {
      header: 'Status',
      cell: (row) => {
        let variant: any = 'neutral';
        if (row.action === 'Approve') variant = 'success';
        if (row.action === 'Reject') variant = 'danger';
        if (row.action === 'Create') variant = 'info';
        if (row.action === 'Edit') variant = 'warning';

        return <Badge variant={variant}>{row.action}</Badge>;
      }
    }
  ];

  return (
    <div className={styles.page}>
      <SectionHeader
        title="Activity Log"
        breadcrumb="System / Activity"
      />

      <Card noPadding>
        {/* Filters */}
        <div className={styles.filters}>
          <div className={styles.filterSelect}>
            <Select
              options={[
                { value: 'All', label: 'All Modules' },
                { value: 'Store', label: 'Store' },
                { value: 'Product', label: 'Product' },
                { value: 'Category', label: 'Category' },
                { value: 'User', label: 'User' },
              ]}
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>
          <div className={styles.filterSelect}>
            <Select
              options={[
                { value: 'All', label: 'All Actions' },
                { value: 'Create', label: 'Create' },
                { value: 'Edit', label: 'Edit' },
                { value: 'Delete', label: 'Delete' },
                { value: 'Approve', label: 'Approve' },
                { value: 'Reject', label: 'Reject' },
              ]}
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>
          <div className={styles.filterDate}>
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ marginBottom: 0 }}
              icon={<Calendar size={16} />}
            />
          </div>
          <div className={styles.filterSearch}>
            <Input
              placeholder="Search description or user..."
              icon={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: 0 }}
              fullWidth
            />
          </div>
        </div>

        <Table
          data={filteredActivities}
          columns={columns}
        />
        <Pagination
          currentPage={1}
          totalPages={Math.ceil(filteredActivities.length / pageSize)}
          totalItems={filteredActivities.length}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          onPageChange={() => { }}
        />
      </Card>
    </div>
  );
};

export default Activity;
