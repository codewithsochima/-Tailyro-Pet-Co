
import { useEffect, useMemo, useState } from 'react';
import type { AdminUser } from '../services/adminAuthService';
import {
  fetchAdminOrder,
  fetchAdminOrders,
  updateAdminOrderStatus,
  type AdminOrder,
  type AdminOrderPagination,
} from '../services/adminOrderService';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Download,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Package,
  PawPrint,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Truck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';

type Section =
  | 'Overview'
  | 'Orders'
  | 'Products'
  | 'Inventory'
  | 'Customers'
  | 'Fulfilment'
  | 'Payments'
  | 'Analytics'
  | 'Marketing'
  | 'Reviews & Support'
  | 'Team & Permissions'
  | 'Settings'
  | 'Activity Log';

type NavigationItem = {
  label: Section;
  icon: LucideIcon;
};

const navigation: {
  title: string;
  items: NavigationItem[];
}[] = [
  {
    title: 'STORE',
    items: [
      { label: 'Overview', icon: LayoutDashboard },
      { label: 'Orders', icon: ClipboardList },
      { label: 'Products', icon: Package },
      { label: 'Inventory', icon: Box },
      { label: 'Customers', icon: Users },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Fulfilment', icon: Truck },
      { label: 'Payments', icon: CreditCard },
      { label: 'Analytics', icon: Activity },
    ],
  },
  {
    title: 'GROWTH',
    items: [
      { label: 'Marketing', icon: Tag },
      { label: 'Reviews & Support', icon: LifeBuoy },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Team & Permissions', icon: ShieldCheck },
      { label: 'Activity Log', icon: Activity },
      { label: 'Settings', icon: Settings },
    ],
  },
];

const kpis = [
  {
    label: 'Total revenue',
    value: '—',
    change: 'Awaiting data',
    icon: CreditCard,
  },
  {
    label: 'Total orders',
    value: '—',
    change: 'Awaiting data',
    icon: ShoppingBag,
  },
  {
    label: 'Customers',
    value: '—',
    change: 'Awaiting data',
    icon: Users,
  },
  {
    label: 'Products',
    value: '—',
    change: 'Awaiting data',
    icon: Package,
  },
];

const styles = `
  .admin-root {
    --admin-bg: #f4f7fc;
    --admin-surface: #ffffff;
    --admin-text: #172b48;
    --admin-muted: #718096;
    --admin-border: #e2e8f0;
    --admin-accent: #0754c7;
    --admin-accent-soft: #e9f0ff;
    min-height: 100vh;
    background: var(--admin-bg);
    color: var(--admin-text);
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    display: flex;
    font-size: 14px;
  }

  .admin-root.dark {
    --admin-bg: #111117;
    --admin-surface: #1b1b24;
    --admin-text: #f5f5f7;
    --admin-muted: #a0a0ad;
    --admin-border: #30303b;
    --admin-accent-soft: #173b70;
  }

  .admin-root * { box-sizing: border-box; }
  .admin-sidebar {
    width: 252px;
    flex-shrink: 0;
    background: #092b62;
    color: #ffffff;
    min-height: 100vh;
    padding: 25px 15px;
    display: flex;
    flex-direction: column;
    transition: width .2s ease;
  }
  .admin-sidebar.collapsed { width: 82px; }
  .admin-brand {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 0 10px 30px;
  }
  .admin-brand-mark {
    height: 38px;
    width: 38px;
    border-radius: 12px;
    background: #0754c7;
    color: white;
    display: grid;
    place-items: center;
    font-weight: 800;
    font-size: 19px;
  }
  .admin-brand-name { font-size: 19px; font-weight: 750; letter-spacing: -.7px; }
  .admin-brand-caption { color: #c7d7ef; font-size: 10px; margin-top: 2px; }
  .admin-nav-group { margin-bottom: 22px; }
  .admin-nav-title {
    color: #9fb4d1;
    font-size: 10px;
    font-weight: 750;
    letter-spacing: 1.1px;
    padding: 0 12px 9px;
  }
  .admin-nav-item {
    width: 100%;
    border: 0;
    background: transparent;
    color: #dbe7f7;
    border-radius: 9px;
    padding: 11px 12px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    font: inherit;
    cursor: pointer;
    margin: 2px 0;
    transition: background .15s, color .15s;
  }
  .admin-nav-item:hover { background: #123c83; color: white; }
  .admin-nav-item.active { background: #173b70; color: #ffce36; font-weight: 650; }
  .admin-nav-item svg { flex-shrink: 0; }
  .admin-sidebar.collapsed .admin-brand { justify-content: center; padding-left: 0; padding-right: 0; }
  .admin-sidebar.collapsed .admin-nav-title,
  .admin-sidebar.collapsed .admin-nav-item span,
  .admin-sidebar.collapsed .admin-brand-copy,
  .admin-sidebar.collapsed .admin-sidebar-bottom span { display: none; }
  .admin-sidebar.collapsed .admin-nav-item { justify-content: center; padding: 12px 0; }
  .admin-sidebar-bottom { margin-top: auto; border-top: 1px solid #254b7b; padding-top: 16px; }
  .admin-profile {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 8px 0;
  }
  .admin-avatar {
    height: 34px;
    width: 34px;
    flex-shrink: 0;
    border-radius: 50%;
    background: #123c83;
    color: #ffce36;
    display: grid;
    place-items: center;
    font-weight: 750;
  }
  .admin-profile-name { font-size: 12px; font-weight: 650; }
  .admin-profile-role { color: #c7d7ef; font-size: 10px; margin-top: 3px; }
  .admin-main { min-width: 0; flex: 1; }
  .admin-topbar {
    height: 74px;
    background: var(--admin-surface);
    border-bottom: 1px solid var(--admin-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 34px;
    gap: 20px;
    position: sticky;
    top: 0;
    z-index: 5;
  }
  .admin-top-left, .admin-top-right { display: flex; align-items: center; gap: 15px; }
  .admin-breadcrumb { color: var(--admin-muted); font-size: 12px; }
  .admin-breadcrumb strong { color: var(--admin-text); font-weight: 650; }
  .admin-search {
    display: flex;
    align-items: center;
    gap: 9px;
    background: var(--admin-bg);
    border: 1px solid var(--admin-border);
    border-radius: 9px;
    padding: 9px 12px;
    width: 230px;
    color: var(--admin-muted);
  }
  .admin-search input {
    background: transparent;
    border: 0;
    outline: 0;
    width: 100%;
    color: var(--admin-text);
    font: inherit;
    font-size: 12px;
  }
  .admin-icon-button {
    border: 1px solid var(--admin-border);
    background: var(--admin-surface);
    color: var(--admin-muted);
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: 9px;
    cursor: pointer;
    position: relative;
  }
  .admin-icon-button:hover { color: var(--admin-accent); border-color: var(--admin-accent); }
  .admin-notification-dot {
    position: absolute;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ffce36;
    top: 7px;
    right: 7px;
    border: 1px solid var(--admin-surface);
  }
  .admin-content { padding: 32px 34px 48px; max-width: 1600px; margin: auto; }
  .admin-page-heading {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 18px;
    margin-bottom: 26px;
  }
  .admin-eyebrow { color: var(--admin-accent); font-size: 10px; font-weight: 750; letter-spacing: 1.2px; text-transform: uppercase; margin-bottom: 8px; }
  .admin-page-heading h1 { margin: 0; font-size: 27px; letter-spacing: -1px; font-weight: 750; }
  .admin-page-heading p { color: var(--admin-muted); margin: 8px 0 0; font-size: 13px; }
  .admin-button {
    border: 1px solid var(--admin-border);
    background: var(--admin-surface);
    color: var(--admin-text);
    border-radius: 9px;
    padding: 10px 14px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font: inherit;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
  }
  .admin-button.primary { background: var(--admin-accent); color: white; border-color: var(--admin-accent); }
  .admin-button:hover { filter: brightness(.96); }
  .admin-button:disabled { opacity: .55; cursor: not-allowed; }
  .admin-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: 19px; }
  .admin-card {
    background: var(--admin-surface);
    border: 1px solid var(--admin-border);
    border-radius: 13px;
    padding: 19px;
    min-width: 0;
  }
  .admin-kpi-top { display: flex; justify-content: space-between; align-items: center; }
  .admin-kpi-icon {
    height: 36px;
    width: 36px;
    border-radius: 10px;
    background: var(--admin-accent-soft);
    color: var(--admin-accent);
    display: grid;
    place-items: center;
  }
  .admin-kpi-label { color: var(--admin-muted); font-size: 12px; font-weight: 550; }
  .admin-kpi-value { font-size: 27px; font-weight: 750; letter-spacing: -.8px; margin-top: 17px; }
  .admin-kpi-foot { color: var(--admin-muted); font-size: 11px; margin-top: 7px; }
  .admin-kpi-foot span { color: var(--admin-accent); font-weight: 650; }
  .admin-grid-two { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(260px, .9fr); gap: 18px; margin-bottom: 19px; }
  .admin-card-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .admin-card-heading h2 { font-size: 14px; margin: 0; font-weight: 700; }
  .admin-card-heading p { color: var(--admin-muted); font-size: 11px; margin: 6px 0 0; }
  .admin-select-wrap { position: relative; display: inline-flex; align-items: center; }
  .admin-select {
    appearance: none;
    border: 1px solid var(--admin-border);
    background: var(--admin-surface);
    color: var(--admin-text);
    border-radius: 7px;
    padding: 7px 29px 7px 9px;
    font: inherit;
    font-size: 11px;
    cursor: pointer;
  }
  .admin-select-wrap svg {
    position: absolute;
    right: 9px;
    pointer-events: none;
    color: var(--admin-muted);
  }
  .admin-chart-placeholder {
    height: 225px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--admin-muted);
    text-align: center;
    gap: 9px;
  }
  .admin-chart-placeholder strong { color: var(--admin-text); font-size: 12px; }
  .admin-chart-placeholder span { font-size: 11px; }
  .admin-chart-placeholder svg { color: #8fb5ef; }
  .admin-chart-legend {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 15px;
    margin-top: 17px;
  }
  .admin-chart-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--admin-muted);
    font-size: 10px;
  }
  .admin-chart-legend-item.increase svg { color: #15966a; }
  .admin-chart-legend-item.decrease svg { color: #d14c5a; }
  .admin-insight-list { margin-top: 20px; }
  .admin-insight {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 13px 0;
    border-bottom: 1px solid var(--admin-border);
    gap: 10px;
  }
  .admin-insight:last-child { border-bottom: 0; }
  .admin-insight-label { font-size: 12px; font-weight: 600; }
  .admin-insight-sub { color: var(--admin-muted); font-size: 10px; margin-top: 4px; }
  .admin-neutral-value { color: var(--admin-muted); font-size: 12px; font-weight: 650; }
  .admin-table-card { padding: 0; overflow: hidden; }
  .admin-table-head { padding: 19px 20px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .admin-table-head h2 { margin: 0; font-size: 14px; }
  .admin-table-head p { margin: 5px 0 0; color: var(--admin-muted); font-size: 11px; }
  .admin-table-wrap { overflow-x: auto; }
  .admin-table { border-collapse: collapse; width: 100%; min-width: 680px; text-align: left; }
  .admin-table th {
    background: var(--admin-bg);
    color: var(--admin-muted);
    padding: 12px 20px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .45px;
    text-transform: uppercase;
    border-top: 1px solid var(--admin-border);
    border-bottom: 1px solid var(--admin-border);
  }
  .admin-table td { padding: 16px 20px; border-bottom: 1px solid var(--admin-border); font-size: 12px; }
  .admin-empty { padding: 42px 20px; text-align: center; color: var(--admin-muted); }
  .admin-empty-icon { margin: 0 auto 12px; height: 42px; width: 42px; border-radius: 12px; display: grid; place-items: center; background: var(--admin-bg); color: var(--admin-accent); }
  .admin-orders-toolbar {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    padding: 16px 20px;
    border-top: 1px solid var(--admin-border);
  }
  .admin-orders-toolbar .admin-select { min-width: 150px; }
  .admin-order-number { color: var(--admin-accent); font-weight: 700; }
  .admin-order-customer strong { display: block; font-size: 12px; }
  .admin-order-customer span { display: block; color: var(--admin-muted); font-size: 10px; margin-top: 4px; }
  .admin-order-status {
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    padding: 5px 9px;
    background: var(--admin-accent-soft);
    color: var(--admin-accent);
    font-size: 10px;
    font-weight: 700;
    white-space: nowrap;
  }
  .admin-order-status[data-status="DELIVERED"] { background: #e7f7ef; color: #147a4b; }
  .admin-order-status[data-status="CANCELLED"],
  .admin-order-status[data-status="REJECTED"] { background: #fdebed; color: #b42332; }
  .admin-order-status[data-status="PENDING"] { background: #fff4d6; color: #916300; }
  .admin-order-action { color: var(--admin-accent); border: 0; background: transparent; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
  .admin-order-action:hover { text-decoration: underline; }
  .admin-orders-message { padding: 28px 20px; color: var(--admin-muted); text-align: center; font-size: 12px; }
  .admin-orders-message.error { color: #c03945; }
  .admin-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--admin-border); color: var(--admin-muted); font-size: 11px; }
  .admin-pagination-controls { display: flex; gap: 7px; }
  .admin-pagination .admin-button { padding: 7px 10px; }
  .admin-order-detail { margin-top: 18px; }
  .admin-order-detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 17px; }
  .admin-order-detail h3 { font-size: 12px; margin: 0 0 9px; }
  .admin-order-detail p { color: var(--admin-muted); font-size: 11px; line-height: 1.7; margin: 3px 0; overflow-wrap: anywhere; }
  .admin-order-detail-items { border-top: 1px solid var(--admin-border); margin-top: 15px; padding-top: 12px; }
  .admin-order-detail-item { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; font-size: 11px; border-bottom: 1px solid var(--admin-border); }
  .admin-order-detail-total { display: flex; justify-content: space-between; font-weight: 750; padding-top: 13px; font-size: 13px; }
  .admin-order-status-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; margin-top: 12px; }
  .admin-order-status-controls .admin-select { min-width: 155px; }
  .admin-order-status-message { color: var(--admin-muted); font-size: 11px; margin-top: 9px; }
  .admin-order-status-message.error { color: #c03945; }

  @media (max-width: 600px) {
    .admin-order-detail-grid { grid-template-columns: 1fr; }
    .admin-pagination { align-items: flex-start; flex-direction: column; }
  }

  .admin-empty strong { display: block; color: var(--admin-text); font-size: 13px; margin-bottom: 6px; }
  .admin-empty p { margin: 0; font-size: 11px; }
  .admin-status-note {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    border: 1px solid #cbdcf8;
    background: var(--admin-accent-soft);
    color: var(--admin-text);
    border-radius: 11px;
    padding: 14px 16px;
    margin-bottom: 20px;
  }
  .admin-status-note svg { color: var(--admin-accent); flex-shrink: 0; margin-top: 1px; }
  .admin-status-note strong { display: block; font-size: 12px; margin-bottom: 4px; }
  .admin-status-note p { color: var(--admin-muted); font-size: 11px; margin: 0; line-height: 1.6; }
  .admin-section-empty {
    min-height: 300px;
    display: grid;
    place-items: center;
    text-align: center;
  }
  .admin-section-empty h2 { margin: 12px 0 6px; font-size: 18px; }
  .admin-section-empty p { color: var(--admin-muted); font-size: 12px; max-width: 390px; line-height: 1.7; }
  .admin-section-empty .admin-empty-icon { height: 54px; width: 54px; }
  .admin-mobile-menu { display: none; }
  .admin-footer { color: var(--admin-muted); font-size: 10px; padding: 22px 0 0; display: flex; justify-content: space-between; gap: 12px; }
  @media (max-width: 1050px) {
    .admin-sidebar { width: 220px; }
    .admin-content { padding: 27px 22px; }
    .admin-topbar { padding: 0 22px; }
    .admin-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 760px) {
    .admin-sidebar { position: fixed; z-index: 20; left: -260px; top: 0; bottom: 0; width: 252px; transition: left .2s; }
    .admin-sidebar.mobile-open { left: 0; }
    .admin-sidebar.collapsed { width: 252px; }
    .admin-sidebar.collapsed .admin-nav-title,
    .admin-sidebar.collapsed .admin-nav-item span,
    .admin-sidebar.collapsed .admin-brand-copy,
    .admin-sidebar.collapsed .admin-sidebar-bottom span { display: initial; }
    .admin-sidebar.collapsed .admin-nav-item { justify-content: flex-start; padding: 11px 12px; }
    .admin-sidebar.collapsed .admin-brand { justify-content: flex-start; }
    .admin-mobile-menu { display: grid; }
    .admin-topbar { height: 64px; padding: 0 15px; }
    .admin-content { padding: 24px 15px; }
    .admin-search { width: min(38vw, 190px); }
    .admin-grid-two { grid-template-columns: 1fr; }
    .admin-page-heading h1 { font-size: 23px; }
    .admin-page-heading { flex-direction: column; }
    .admin-top-right { gap: 7px; }
  }
  @media (max-width: 470px) {
    .admin-kpi-grid { grid-template-columns: 1fr 1fr; gap: 9px; }
    .admin-card { padding: 14px; }
    .admin-kpi-value { font-size: 22px; }
    .admin-search { width: 38px; padding: 9px; }
    .admin-search input { display: none; }
    .admin-topbar { gap: 8px; }
    .admin-breadcrumb { font-size: 11px; }
    .admin-page-heading h1 { font-size: 21px; }
    .admin-footer { flex-direction: column; }
  }
`;

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="admin-empty">
      <div className="admin-empty-icon">
        <Icon size={19} />
      </div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

type AdminDashboardProps = {
  admin: AdminUser;
  onSignOut: () => Promise<void>;
};

export default function AdminDashboard({
  admin,
  onSignOut,
}: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<Section>('Overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderPagination, setOrderPagination] = useState<AdminOrderPagination | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [selectedOrderLoading, setSelectedOrderLoading] = useState(false);
  const [selectedOrderError, setSelectedOrderError] = useState('');
  const [statusDraft, setStatusDraft] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (activeSection !== 'Orders') return;

    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setOrdersLoading(true);
      setOrdersError('');
      try {
        const result = await fetchAdminOrders({
          page: orderPage,
          limit: 10,
          status: orderStatus,
          search,
        });
        if (!cancelled) {
          setOrders(result.orders);
          setOrderPagination(result.pagination);
        }
      } catch (error) {
        if (!cancelled) {
          setOrdersError(
            error instanceof Error ? error.message : 'Unable to load orders.',
          );
        }
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [activeSection, orderPage, orderStatus, search]);

  async function openOrder(orderId: string) {
    setSelectedOrder(null);
    setSelectedOrderError('');
    setSelectedOrderLoading(true);
    try {
      const order = await fetchAdminOrder(orderId);
      setSelectedOrder(order);
      setStatusDraft(order.status);
      setStatusMessage('');
    } catch (error) {
      setSelectedOrderError(
        error instanceof Error ? error.message : 'Unable to load this order.',
      );
    } finally {
      setSelectedOrderLoading(false);
    }
  }

  function getNextOrderStatuses(status: string): string[] {
    const transitions: Record<string, string[]> = {
      PENDING: ['APPROVED', 'REJECTED', 'CANCELLED'],
      APPROVED: ['PROCESSING', 'CANCELLED'],
      PROCESSING: ['SHIPPED', 'CANCELLED'],
      SHIPPED: ['DELIVERED'],
      DELIVERED: [],
      REJECTED: [],
      CANCELLED: [],
    };
    return transitions[status] ?? [];
  }

  async function handleOrderStatusUpdate() {
    if (!selectedOrder || statusSaving || statusDraft === selectedOrder.status) return;

    const nextStatuses = getNextOrderStatuses(selectedOrder.status);
    if (!nextStatuses.includes(statusDraft)) {
      setStatusMessage('That status change is not available.');
      return;
    }

    setStatusSaving(true);
    setStatusMessage('');
    setSelectedOrderError('');

    try {
      const updated = await updateAdminOrderStatus(selectedOrder.id, statusDraft);
      const refreshedOrder = { ...selectedOrder, status: updated.status, updatedAt: updated.updatedAt };
      setSelectedOrder(refreshedOrder);
      setStatusDraft(updated.status);
      setStatusMessage('Order status updated successfully.');

      // Reload the selected order so its audit history appears immediately,
      // without requiring the administrator to refresh the whole page.
      try {
        const orderWithHistory = await fetchAdminOrder(selectedOrder.id);
        setSelectedOrder(orderWithHistory);
      } catch {
        setStatusMessage('Status updated. Refresh the order details to view its history.');
      }

      try {
        const result = await fetchAdminOrders({
          page: orderPage,
          limit: 10,
          status: orderStatus,
          search,
        });
        setOrders(result.orders);
        setOrderPagination(result.pagination);
      } catch {
        setOrdersError('The status was updated, but the order list could not refresh. Reload the Orders section.');
      }
    } catch (error) {
      setStatusDraft(selectedOrder.status);
      setStatusMessage(error instanceof Error ? error.message : 'Unable to update order status.');
    } finally {
      setStatusSaving(false);
    }
  }

  function formatOrderMoney(value: string | number, currency: string) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return String(value);
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: currency || 'USD',
      }).format(amount);
    } catch {
      return amount.toFixed(2) + ' ' + (currency || 'USD');
    }
  }

  function formatOrderDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Date unavailable'
      : date.toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
  }

  const activeIcon = useMemo(() => {
    return navigation
      .flatMap((group) => group.items)
      .find((item) => item.label === activeSection)?.icon ?? LayoutDashboard;
  }, [activeSection]);

  const ActiveIcon = activeIcon;

  const sectionDescriptions: Record<Section, string> = {
    Overview: 'Your store performance and daily operations at a glance.',
    Orders: 'Review customer orders, inspect details and manage order status.',
    Products: 'Manage your product catalogue, variants and product information.',
    Inventory: 'Monitor available stock and identify products that need attention.',
    Customers: 'View customer profiles and their order history.',
    Fulfilment: 'Manage approved orders and monitor shipment progress.',
    Payments: 'Review payment records, payment status and refunds.',
    Analytics: 'Understand store performance through business reports.',
    Marketing: 'Manage promotions, discounts and customer campaigns.',
    'Reviews & Support': 'Manage customer feedback and support requests.',
    'Team & Permissions': 'Manage administrator accounts and access permissions.',
    Settings: 'Configure store preferences and administration settings.',
    'Activity Log': 'Review important actions performed in the admin area.',
  };

  function selectSection(section: Section) {
    setActiveSection(section);
    setMobileOpen(false);
    setSearch('');
  }

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);
    setSignOutError('');

    try {
      await onSignOut();
    } catch (error) {
      setSignOutError(
        error instanceof Error
          ? error.message
          : 'Unable to sign out. Please try again.',
      );
    } finally {
      setSigningOut(false);
    }
  }

  function handleAddProduct() {
    window.alert(
      'Product management will be enabled when the secure product administration API is connected.',
    );
  }

  return (
    <div className={`admin-root${darkMode ? ' dark' : ''}`}>
      <style>{styles}</style>

      <aside
        className={[
          'admin-sidebar',
          collapsed ? 'collapsed' : '',
          mobileOpen ? 'mobile-open' : '',
        ].join(' ')}
      >
        <div className="admin-brand">
          <div className="admin-brand-mark"><PawPrint size={27} strokeWidth={2.5} /></div>
          <div className="admin-brand-copy">
            <div className="admin-brand-name">tailyro</div>
            <div className="admin-brand-caption">STORE ADMINISTRATION</div>
          </div>
          <button
            className="admin-icon-button"
            style={{ marginLeft: 'auto', background: 'transparent', border: 0, color: '#e9f0ff' }}
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <ChevronLeft size={17} />
          </button>
        </div>

        <nav aria-label="Admin navigation">
          {navigation.map((group) => (
            <div className="admin-nav-group" key={group.title}>
              <div className="admin-nav-title">{group.title}</div>
              {group.items.map(({ label, icon: Icon }) => (
                <button
                  key={label}
                  className={`admin-nav-item${activeSection === label ? ' active' : ''}`}
                  onClick={() => selectSection(label)}
                  title={collapsed ? label : undefined}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <button
            className="admin-nav-item"
            onClick={() => setDarkMode(!darkMode)}
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            <span>{darkMode ? 'Light appearance' : 'Dark appearance'}</span>
          </button>

          <button
            className="admin-nav-item"
            onClick={handleSignOut}
            disabled={signingOut}
            title={collapsed ? 'Sign out' : undefined}
          >
            <LogOut size={17} />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>

          {signOutError && (
            <p role="alert" style={{ color: '#ffd2d2', fontSize: 11, padding: '8px 9px' }}>
              {signOutError}
            </p>
          )}

          <div className="admin-profile">
            <div className="admin-avatar">
              {admin.fullName.trim().charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="admin-brand-copy">
              <div className="admin-profile-name">{admin.fullName}</div>
              <div className="admin-profile-role">{admin.role === 'SUPER_ADMIN' ? 'Super administrator' : 'Administrator'}</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-top-left">
            <button
              className="admin-icon-button admin-mobile-menu"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Open navigation"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="admin-breadcrumb">
              Tailyro <span style={{ padding: '0 7px' }}>/</span>
              <strong>{activeSection}</strong>
            </div>
          </div>

          <div className="admin-top-right">
            <label className="admin-search">
              <Search size={15} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${activeSection.toLowerCase()}...`}
                aria-label={`Search ${activeSection}`}
              />
            </label>
            <button
              className="admin-icon-button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Toggle appearance"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              className="admin-icon-button"
              aria-label="Notifications"
              title="Notifications will be connected to the backend"
            >
              <Bell size={16} />
              <span className="admin-notification-dot" />
            </button>
          </div>
        </header>

        <div className="admin-content">
          {activeSection === 'Overview' ? (
            <>
              <div className="admin-page-heading">
                <div>
                  <div className="admin-eyebrow">STORE OVERVIEW</div>
                  <h1>Good day, Administrator</h1>
                  <p>Here's what's happening with your Tailyro store.</p>
                </div>
                <button className="admin-button" onClick={() => selectSection('Orders')}>
                  <ClipboardList size={15} />
                  View orders
                </button>
              </div>

              <div className="admin-status-note">
                <Sparkles size={17} />
                <div>
                  <strong>Your admin workspace is being set up</strong>
                  <p>
                    Dashboard layout is ready. Live business figures, order
                    records and operational alerts will appear after the
                    secure backend connection is completed.
                  </p>
                </div>
              </div>

              <div className="admin-kpi-grid">
                {kpis.map(({ label, value, change, icon: Icon }) => (
                  <section className="admin-card" key={label}>
                    <div className="admin-kpi-top">
                      <span className="admin-kpi-label">{label}</span>
                      <span className="admin-kpi-icon"><Icon size={17} /></span>
                    </div>
                    <div className="admin-kpi-value">{value}</div>
                    <div className="admin-kpi-foot">{change}</div>
                  </section>
                ))}
              </div>

              <div className="admin-grid-two">
                <section className="admin-card">
                  <div className="admin-card-heading">
                    <div>
                      <h2>Sales overview</h2>
                      <p>Revenue performance over time</p>
                    </div>
                    <span className="admin-select-wrap">
                      <select className="admin-select" defaultValue="30 days" aria-label="Sales period">
                        <option>7 days</option>
                        <option>30 days</option>
                        <option>90 days</option>
                        <option>This year</option>
                      </select>
                      <ChevronDown size={13} />
                    </span>
                  </div>

                  <div className="admin-chart-legend">
                    <span className="admin-chart-legend-item increase">
                      <ArrowUpRight size={14} />
                      Increase
                    </span>
                    <span className="admin-chart-legend-item decrease">
                      <ArrowDownRight size={14} />
                      Decrease
                    </span>
                  </div>

                  <div className="admin-chart-placeholder">
                    <Activity size={27} />
                    <strong>Sales analytics will appear here</strong>
                    <span>Waiting for verified payment and revenue data.</span>
                  </div>
                </section>

                <section className="admin-card">
                  <div className="admin-card-heading">
                    <div>
                      <h2>Store activity</h2>
                      <p>Operational summary</p>
                    </div>
                    <MoreHorizontal size={18} color="var(--admin-muted)" />
                  </div>
                  <div className="admin-insight-list">
                    {[
                      ['Pending orders', 'Orders waiting for review'],
                      ['Awaiting payment', 'Orders not yet paid'],
                      ['Low stock products', 'Products needing replenishment'],
                      ['Fulfilment in progress', 'Approved orders being processed'],
                    ].map(([label, sub]) => (
                      <div className="admin-insight" key={label}>
                        <div>
                          <div className="admin-insight-label">{label}</div>
                          <div className="admin-insight-sub">{sub}</div>
                        </div>
                        <span className="admin-neutral-value">—</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section className="admin-card admin-table-card">
                <div className="admin-table-head">
                  <div>
                    <h2>Recent orders</h2>
                    <p>Your latest customer orders</p>
                  </div>
                  <button className="admin-button" onClick={() => selectSection('Orders')}>
                    All orders <ChevronRight size={14} />
                  </button>
                </div>
                <EmptyState
                  icon={ShoppingBag}
                  title="Order data is not connected yet"
                  description="Your customer orders will appear here when the secure admin API is connected."
                />
              </section>
            </>
          ) : (
            <>
              <div className="admin-page-heading">
                <div>
                  <div className="admin-eyebrow">TAILYRO ADMINISTRATION</div>
                  <h1>{activeSection}</h1>
                  <p>{sectionDescriptions[activeSection]}</p>
                </div>

                {activeSection === 'Products' ? (
                  <button className="admin-button primary" onClick={handleAddProduct}>
                    <Plus size={15} />
                    Add product
                  </button>
                ) : activeSection === 'Orders' ? (
                  <button
                    className="admin-button"
                    onClick={() => {
                      setOrderPage(1);
                      setSelectedOrder(null);
                    }}
                  >
                    <SlidersHorizontal size={15} />
                    Refresh orders
                  </button>
                ) : (
                  <button className="admin-button">
                    <Download size={15} />
                    Export
                  </button>
                )}
              </div>

              {activeSection === 'Orders' ? (
                <>
                  <section className="admin-card admin-table-card">
                    <div className="admin-table-head">
                      <div>
                        <h2>All orders</h2>
                        <p>
                          {orderPagination
                            ? orderPagination.total + ' order' + (orderPagination.total === 1 ? '' : 's') + ' found'
                            : 'Customer orders from the store'}
                        </p>
                      </div>
                    </div>
                    <div className="admin-orders-toolbar">
                      <label className="admin-select-wrap">
                        <select
                          className="admin-select"
                          value={orderStatus}
                          onChange={(event) => {
                            setOrderStatus(event.target.value);
                            setOrderPage(1);
                            setSelectedOrder(null);
                          }}
                          aria-label="Filter orders by status"
                        >
                          <option value="">All statuses</option>
                          <option value="PENDING">Pending</option>
                          <option value="APPROVED">Approved</option>
                          <option value="REJECTED">Rejected</option>
                          <option value="PROCESSING">Processing</option>
                          <option value="SHIPPED">Shipped</option>
                          <option value="DELIVERED">Delivered</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                        <ChevronDown size={13} />
                      </label>
                      <span style={{ color: 'var(--admin-muted)', fontSize: 11 }}>
                        Search by order number, customer name, email or phone using the search bar above.
                      </span>
                    </div>

                    {ordersLoading ? (
                      <div className="admin-orders-message">Loading orders...</div>
                    ) : ordersError ? (
                      <div className="admin-orders-message error" role="alert">{ordersError}</div>
                    ) : orders.length === 0 ? (
                      <EmptyState
                        icon={ShoppingBag}
                        title="No orders found"
                        description="Orders matching these search and status filters will appear here."
                      />
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Order</th>
                              <th>Customer</th>
                              <th>Date</th>
                              <th>Total</th>
                              <th>Payment</th>
                              <th>Status</th>
                              <th> </th>
                            </tr>
                          </thead>
                          <tbody>
                            {orders.map((order) => (
                              <tr key={order.id}>
                                <td><span className="admin-order-number">{order.orderNumber}</span></td>
                                <td className="admin-order-customer">
                                  <strong>{order.customerName}</strong>
                                  <span>{order.customerEmail}</span>
                                </td>
                                <td>{formatOrderDate(order.createdAt)}</td>
                                <td>{formatOrderMoney(order.total, order.currency)}</td>
                                <td>{order.paymentStatus}</td>
                                <td>
                                  <span className="admin-order-status" data-status={order.status}>
                                    {order.status}
                                  </span>
                                </td>
                                <td>
                                  <button className="admin-order-action" onClick={() => openOrder(order.id)}>
                                    View
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {orderPagination && (
                      <div className="admin-pagination">
                        <span>
                          Page {orderPagination.page} of {Math.max(orderPagination.totalPages, 1)}
                          {' · '}{orderPagination.total} total
                        </span>
                        <div className="admin-pagination-controls">
                          <button
                            className="admin-button"
                            disabled={orderPage <= 1 || ordersLoading}
                            onClick={() => setOrderPage((page) => Math.max(1, page - 1))}
                          >
                            <ChevronLeft size={14} /> Previous
                          </button>
                          <button
                            className="admin-button"
                            disabled={orderPage >= orderPagination.totalPages || ordersLoading}
                            onClick={() => setOrderPage((page) => page + 1)}
                          >
                            Next <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </section>

                  {(selectedOrderLoading || selectedOrderError || selectedOrder) && (
                    <section className="admin-card admin-order-detail">
                      <div className="admin-card-heading">
                        <div>
                          <h2>Order details</h2>
                          <p>
                            {selectedOrder
                              ? selectedOrder.orderNumber
                              : 'Loading selected order'}
                          </p>
                        </div>
                        <button
                          className="admin-button"
                          onClick={() => {
                            setSelectedOrder(null);
                            setSelectedOrderError('');
                          }}
                        >
                          Close
                        </button>
                      </div>
                      {selectedOrderLoading ? (
                        <div className="admin-orders-message">Loading order details...</div>
                      ) : selectedOrderError ? (
                        <div className="admin-orders-message error" role="alert">{selectedOrderError}</div>
                      ) : selectedOrder ? (
                        <>
                          <div className="admin-order-detail-grid">
                            <div>
                              <h3>Customer</h3>
                              <p>{selectedOrder.customerName}</p>
                              <p>{selectedOrder.customerEmail}</p>
                              <p>{selectedOrder.customerPhone}</p>
                            </div>
                            <div>
                              <h3>Delivery address</h3>
                              <p>{selectedOrder.addressLine1}</p>
                              {selectedOrder.addressLine2 && <p>{selectedOrder.addressLine2}</p>}
                              <p>
                                {[selectedOrder.city, selectedOrder.state, selectedOrder.postalCode]
                                  .filter(Boolean).join(', ')}
                              </p>
                              <p>{selectedOrder.country}</p>
                            </div>
                            <div>
                              <h3>Order status</h3>
                              <p>
                                <span className="admin-order-status" data-status={selectedOrder.status}>
                                  {selectedOrder.status}
                                </span>
                              </p>
                              <p>Payment: {selectedOrder.paymentStatus}</p>
                              <p>Placed: {formatOrderDate(selectedOrder.createdAt)}</p>
                              <p>Changing this status does not mark payment as paid or change stock.</p>
                              <div className="admin-order-status-controls">
                                <label className="admin-select-wrap">
                                  <select
                                    className="admin-select"
                                    value={statusDraft}
                                    onChange={(event) => setStatusDraft(event.target.value)}
                                    disabled={statusSaving || getNextOrderStatuses(selectedOrder.status).length === 0}
                                    aria-label="Choose next order status"
                                  >
                                    <option value={selectedOrder.status}>{selectedOrder.status}</option>
                                    {getNextOrderStatuses(selectedOrder.status).map((status) => (
                                      <option value={status} key={status}>{status}</option>
                                    ))}
                                  </select>
                                  <ChevronDown size={13} />
                                </label>
                                <button
                                  className="admin-button primary"
                                  onClick={handleOrderStatusUpdate}
                                  disabled={statusSaving || statusDraft === selectedOrder.status || !getNextOrderStatuses(selectedOrder.status).includes(statusDraft)}
                                >
                                  {statusSaving ? 'Saving...' : 'Update status'}
                                </button>
                              </div>
                              {statusMessage && (
                                <p className={`admin-order-status-message${statusMessage.includes('successfully') ? '' : ' error'}`} role="status">
                                  {statusMessage}
                                </p>
                              )}
                            </div>
                            <div>
                              <h3>Order summary</h3>
                              <p>Subtotal: {formatOrderMoney(selectedOrder.subtotal, selectedOrder.currency)}</p>
                              <p>Shipping: {formatOrderMoney(selectedOrder.shippingCost, selectedOrder.currency)}</p>
                              <div className="admin-order-detail-total">
                                <span>Total</span>
                                <span>{formatOrderMoney(selectedOrder.total, selectedOrder.currency)}</span>
                              </div>
                            </div>
                          </div>
                          <div className="admin-order-detail-items">
                            <h3>Items</h3>
                            {selectedOrder.items.map((item) => (
                              <div className="admin-order-detail-item" key={item.id}>
                                <span>{item.productName} × {item.quantity}</span>
                                <strong>{formatOrderMoney(item.lineTotal, selectedOrder.currency)}</strong>
                              </div>
                            ))}
                          </div>
                          <div className="admin-order-detail-items">
                            <h3>Status history</h3>
                            {selectedOrder.statusHistory?.length ? (
                              selectedOrder.statusHistory.map((entry) => (
                                <div className="admin-order-detail-item" key={entry.id}>
                                  <div>
                                    <strong>{entry.fromStatus} → {entry.toStatus}</strong>
                                    <div style={{ color: 'var(--admin-muted)', marginTop: 4 }}>
                                      By {entry.admin.fullName} · {formatOrderDate(entry.createdAt)}
                                    </div>
                                    {entry.note && <div style={{ color: 'var(--admin-muted)', marginTop: 4 }}>{entry.note}</div>}
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p>No status changes have been recorded yet.</p>
                            )}
                          </div>
                        </>
                      ) : null}
                    </section>
                  )}
                </>
              ) : (
                <section className="admin-card admin-section-empty">
                  <div>
                    <div className="admin-empty-icon"><ActiveIcon size={23} /></div>
                    <h2>{activeSection} workspace</h2>
                    <p>
                      This section is part of the Tailyro admin dashboard.
                      Its data, controls and actions will be connected to the
                      backend as we build each module.
                    </p>
                  </div>
                </section>
              )}
            </>
          )}

          <footer className="admin-footer">
            <span>© {new Date().getFullYear()} Tailyro Pet Co. Admin</span>
            <span>Store operations workspace</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
