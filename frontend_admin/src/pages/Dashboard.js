import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  ArrowPathIcon, ArrowTrendingUpIcon, BanknotesIcon, CubeIcon,
  ExclamationTriangleIcon, PlusIcon, ShoppingBagIcon, ShoppingCartIcon, UsersIcon,
} from '@heroicons/react/24/outline';
import { auditLogsAPI, dashboardAPI, inventoryAPI, resolveMediaUrl } from '../services/api';

const STATUS_COLORS = ['#e3a93b', '#5f8dd3', '#38a486', '#8068c8', '#d45d69', '#8090a4'];

const currency = (value) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 2,
}).format(Number(value) || 0);

const dateLabel = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const statusClass = (value) => {
  const status = String(value || '').toLowerCase();
  if (['paid', 'success', 'delivered', 'succeeded'].includes(status)) return 'status-pill status-success';
  if (['pending', 'processing', 'packed'].includes(status)) return 'status-pill status-pending';
  if (['shipped', 'in_transit'].includes(status)) return 'status-pill status-info';
  if (['failed', 'cancelled', 'rejected'].includes(status)) return 'status-pill status-danger';
  return 'status-pill';
};

const Dashboard = ({ reportMode = false }) => {
  const [stats, setStats] = useState(null);
  const [sales, setSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [activities, setActivities] = useState([]);
  const [period, setPeriod] = useState('12m');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, salesRes, orderTrendRes, ordersRes, topRes, inventoryRes, activityRes] = await Promise.all([
        dashboardAPI.getStats(),
        period === '30d' ? dashboardAPI.getSalesOverview(30) : dashboardAPI.getMonthlyOverview(12),
        dashboardAPI.getOrdersOverview(period),
        dashboardAPI.getRecentOrders(8),
        dashboardAPI.getTopProducts(5),
        inventoryAPI.list({ low_stock: true, threshold: 5, limit: 5 }),
        auditLogsAPI.list({ limit: 6 }),
      ]);
      setStats(statsRes.data);
      const revenueRows = Array.isArray(salesRes.data) ? salesRes.data : [];
      const orderRows = Array.isArray(orderTrendRes.data) ? orderTrendRes.data : [];
      const trends = new Map();
      revenueRows.forEach((row) => trends.set(row.month || row.date, { ...row, orders: 0 }));
      orderRows.forEach((row) => trends.set(row.date, { ...trends.get(row.date), ...row }));
      setSales(Array.from(trends.values()));
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
      setTopProducts(Array.isArray(topRes.data) ? topRes.data : []);
      setLowStock((Array.isArray(inventoryRes.data) ? inventoryRes.data : []).map((product) => ({
        ...product, id: product.product_id,
      })).sort((a, b) => Number(a.stock_quantity) - Number(b.stock_quantity)));
      setActivities(Array.isArray(activityRes.data) ? activityRes.data : []);
    } catch (requestError) {
      console.error('Dashboard data request failed', {
        status: requestError.response?.status,
        url: requestError.config?.url,
        code: requestError.code,
      });
      setError('Dashboard data could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { refresh(); }, [refresh]);

  const chartData = useMemo(() => sales.map((row) => ({
    ...row,
    day: row.month || dateLabel(row.date),
    sales: Number(row.revenue ?? row.sales) || 0,
    orders: Number(row.orders) || 0,
  })), [sales]);

  const cards = [
    { label: 'Total revenue', value: stats ? currency(stats.totalSales) : '—', icon: BanknotesIcon, tone: 'blue', note: 'Successful payments' },
    { label: 'Orders', value: stats?.totalOrders ?? '—', icon: ShoppingCartIcon, tone: 'violet', note: 'All order statuses' },
    { label: 'Products', value: stats?.totalProducts ?? '—', icon: CubeIcon, tone: 'cyan', note: 'Catalog records' },
    { label: 'Customers', value: stats?.totalCustomers ?? stats?.totalUsers ?? '—', icon: UsersIcon, tone: 'green', note: 'Registered accounts' },
    { label: 'Pending orders', value: stats?.pendingOrders ?? '—', icon: ShoppingBagIcon, tone: 'amber', note: 'Awaiting processing' },
    { label: 'Low stock', value: stats?.lowStockProducts ?? lowStock.length, icon: ExclamationTriangleIcon, tone: 'rose', note: 'Five units or fewer' },
  ];

  if (loading && !stats) {
    return <div className="dashboard-loading"><span className="spinner" /><span>Loading live store data…</span></div>;
  }

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <p className="page-kicker">{reportMode ? 'Store analytics' : 'Store overview'}</p>
          <h1>{reportMode ? 'Reports & analytics' : 'Dashboard'}</h1>
          <p className="page-description">{reportMode ? 'Monthly sales and order performance from successful database records.' : 'A live view of sales, orders, and inventory.'}</p>
        </div>
        <div className="page-actions">
          {!reportMode && <label className="dashboard-date-filter"><span className="sr-only">Chart date range</span><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="30d">Last 30 days</option><option value="12m">Last 12 months</option></select></label>}
          <button type="button" className="button-secondary" onClick={refresh} disabled={loading}>
            <ArrowPathIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <Link to="/products/new" className="button-primary"><PlusIcon className="h-4 w-4" /> Add product</Link>
        </div>
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          <div><strong>Could not refresh dashboard data</strong><span>{error}</span></div>
          <button type="button" onClick={refresh}>Try again</button>
        </div>
      )}

      <section className="metric-grid" aria-label="Store metrics">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article className="metric-card" key={card.label}>
              <div className="metric-card-top"><span>{card.label}</span><span className={`metric-icon ${card.tone}`}><Icon /></span></div>
              <div className="metric-value">{card.value}</div>
              <div className="metric-note">{card.note}</div>
            </article>
          );
        })}
      </section>

      <section className="dashboard-grid dashboard-grid-main">
        <article className="panel revenue-panel">
          <div className="panel-heading">
            <div><h2>Revenue overview</h2><p>{period === '30d' ? 'Daily revenue · last 30 days' : 'Monthly revenue · last 12 months'}</p></div>
            <div className="chart-legends"><span className="chart-legend"><i /> Revenue</span><span className="chart-legend chart-legend-orders"><i /> Orders</span></div>
          </div>
          {chartData.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -15, bottom: 0 }}>
                  <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b735b" stopOpacity={0.2} /><stop offset="100%" stopColor="#8b735b" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#e8edf4" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#78869a', fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#78869a', fontSize: 11 }} tickFormatter={(value) => `$${value}`} />
                  <YAxis yAxisId="orders" orientation="right" tickLine={false} axisLine={false} tick={{ fill: '#78869a', fontSize: 10 }} allowDecimals={false} />
                  <Tooltip formatter={(value, name) => [name === 'sales' ? currency(value) : value, name === 'sales' ? 'Revenue' : 'Orders']} labelStyle={{ color: '#17243a' }} contentStyle={{ border: '1px solid #e4e9f0', borderRadius: 12, boxShadow: '0 10px 30px rgba(15, 35, 60, .10)' }} />
                  <Area type="monotone" dataKey="sales" stroke="#8b735b" strokeWidth={2.5} fill="url(#revenueFill)" />
                  <Line type="monotone" dataKey="orders" yAxisId="orders" stroke="#171717" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="empty-panel"><ArrowTrendingUpIcon /><strong>No paid sales in this period</strong><span>Revenue appears here when paid orders are recorded.</span></div>}
        </article>

        <article className="panel orders-chart-panel">
          <div className="panel-heading"><div><h2>Orders overview</h2><p>{period === '30d' ? 'Orders by day' : 'Orders by month'}</p></div></div>
          {chartData.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 10, right: 3, left: -20, bottom: 0 }}><CartesianGrid stroke="#e8edf4" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#78869a', fontSize: 9 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#78869a', fontSize: 9 }} allowDecimals={false} /><Tooltip formatter={(value) => [value, 'Orders']} contentStyle={{ border: '1px solid #e4e9f0', borderRadius: 10 }} /><Bar dataKey="orders" fill="#3180df" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div> : <div className="empty-panel compact"><ShoppingCartIcon /><strong>No orders in this period</strong></div>}
        </article>

        <article className="panel status-panel">
          <div className="panel-heading"><div><h2>Order status</h2><p>Current order distribution</p></div></div>
          {(stats?.ordersByStatus || []).length ? (
            <div className="status-chart-layout">
              <div className="status-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={stats.ordersByStatus} dataKey="count" nameKey="status" innerRadius="58%" outerRadius="82%" paddingAngle={3}>{stats.ordersByStatus.map((item, index) => <Cell key={item.status || index} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><strong>{stats.totalOrders || 0}</strong></div>
              <div className="status-list">
              {stats.ordersByStatus.map((item, index) => {
                const total = Number(stats.totalOrders) || 0;
                const count = Number(item.count) || 0;
                return <div className="status-row" key={item.status}><div className="status-row-label"><span className="status-key"><i style={{ background: STATUS_COLORS[index % STATUS_COLORS.length] }} />{item.status || 'Unknown'}</span><strong>{count}</strong></div><div className="status-track"><span style={{ width: `${total ? Math.max((count / total) * 100, 2) : 0}%`, background: STATUS_COLORS[index % STATUS_COLORS.length] }} /></div></div>;
              })}
              </div>
            </div>
          ) : <div className="empty-panel compact"><ShoppingBagIcon /><strong>No orders yet</strong><span>Order counts will show here.</span></div>}
        </article>
      </section>

      <section className="dashboard-grid dashboard-grid-bottom">
        <article className="panel recent-orders-panel">
          <div className="panel-heading"><div><h2>Recent orders</h2><p>Latest orders from your store</p></div><Link className="text-link" to="/orders">View all orders →</Link></div>
          {orders.length ? <div className="table-scroll"><table className="dashboard-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead><tbody>{orders.slice(0, 5).map((order) => <tr key={order.id}><td><Link to={`/orders/${order.id}`} className="order-link">{order.transaction_id || `#${order.id}`}</Link></td><td>{order.customer_name || order.customer_email || 'Guest'}</td><td>{dateLabel(order.created_at)}</td><td className="amount-cell">{currency(order.total_amount)}</td><td><span className={statusClass(order.payment_status)}>{order.payment_status || 'pending'}</span></td><td><span className={statusClass(order.status)}>{order.status || 'pending'}</span></td><td><Link to={`/orders/${order.id}`} className="view-order-link" aria-label={`View order ${order.id}`}>View</Link></td></tr>)}</tbody></table></div> : <div className="empty-panel compact"><ShoppingCartIcon /><strong>No orders found</strong><span>Recent orders will appear here.</span></div>}
        </article>

        <article className="panel compact-panel top-products-panel">
          <div className="panel-heading"><div><h2>Top selling products</h2><p>By paid units sold</p></div><Link className="text-link" to="/products">View all →</Link></div>
          {topProducts.length ? <div className="product-rank-list">{topProducts.map((product, index) => <div className="product-rank" key={product.id}>{product.image_url ? <img src={resolveMediaUrl(product.image_url)} alt="" /> : <span className="product-image-fallback"><CubeIcon /></span>}<div className="rank-copy"><strong>{product.name}</strong><span>{Number(product.sold) || 0} sold</span></div><b>{currency(product.revenue)}</b></div>)}</div> : <div className="empty-inline">No paid product sales to rank yet.</div>}
        </article>

        <article className="panel compact-panel low-stock-panel">
            <div className="panel-heading"><div><h2>Low stock alerts</h2><p>Products with five units or fewer</p></div><Link className="text-link" to="/inventory">View all →</Link></div>
            {lowStock.length ? <div className="stock-list">{lowStock.map((product) => <Link to={`/products/${product.id}`} className="stock-row" key={product.id}>{product.image_url ? <img className="stock-image" src={resolveMediaUrl(product.image_url)} alt="" /> : <span className="stock-alert-icon"><ExclamationTriangleIcon /></span>}<span className="stock-copy"><strong>{product.name}</strong><small>{product.category || 'Uncategorized'}</small></span><b className={Number(product.stock_quantity) === 0 ? 'stock-zero' : ''}>Stock: {Number(product.stock_quantity) || 0}</b></Link>)}</div> : <div className="empty-inline">No products are at or below the low-stock threshold.</div>}
        </article>
      </section>
      <section className="dashboard-grid dashboard-grid-footer">
        <article className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activities</h2><p>Recorded events from the audit log</p></div><Link className="text-link" to="/audit">View all →</Link></div>{activities.length ? <div className="activity-list">{activities.slice(0, 4).map((item) => <div className="activity-row" key={item.id}><span className="activity-dot" /><div><strong>{String(item.action || 'Activity').replace(/[._]/g, ' ')}</strong><small>{item.resource_type}{item.resource_id ? ` · #${item.resource_id}` : ''}</small></div><time>{dateLabel(item.created_at)}</time></div>)}</div> : <div className="empty-inline">No audit activity has been recorded yet.</div>}</article>
        <article className="panel compact-panel quick-actions-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common store tasks</p></div></div><div className="quick-actions"><Link to="/products/new"><PlusIcon />Add Product</Link><Link to="/coupons"><ShoppingBagIcon />Create Coupon</Link><Link to="/reports"><ArrowTrendingUpIcon />View Reports</Link><Link to="/inventory"><CubeIcon />Manage Stock</Link></div></article>
      </section>
    </div>
  );
};

export default Dashboard;
