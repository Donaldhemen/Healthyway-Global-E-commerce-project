import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { returnService } from '../services/returnService';
import { AdminMetrics, AdminInventoryItem, OrderSummary, ReturnRequest, AuditLog } from '../types';
import { CurrencyDisplay } from '../components/common/CurrencyDisplay';
import { StockAdjustmentModal } from '../components/admin/StockAdjustmentModal';
import { RmaReviewModal } from '../components/admin/RmaReviewModal';
import { PicklistModal } from '../components/order/PicklistModal';
import { useToast } from '../context/ToastContext';

export const AdminDashboardPage: React.FC = () => {
  const { user, isStaff } = useAuth();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [inventory, setInventory] = useState<AdminInventoryItem[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'inventory' | 'returns' | 'audit'>('overview');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals state
  const [adjustingItem, setAdjustingItem] = useState<AdminInventoryItem | null>(null);
  const [reviewingRma, setReviewingRma] = useState<ReturnRequest | null>(null);
  const [viewingPicklistOrderId, setViewingPicklistOrderId] = useState<string | null>(null);

  // Status update inline modal
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<string>('DISPATCHED');
  const [statusNotes, setStatusNotes] = useState<string>('Consignment handed over to GIG Logistics van');

  const { showToast } = useToast();

  const loadAllAdminData = () => {
    setIsLoading(true);
    Promise.all([
      adminService.getMetrics(),
      adminService.getInventory(),
      adminService.getOrders(),
      returnService.listReturns(),
      adminService.getAuditLogs(30),
    ])
      .then(([m, inv, ords, retList, logs]) => {
        setMetrics(m);
        setInventory(inv);
        setOrders(ords);
        setReturns(retList);
        setAuditLogs(logs);
      })
      .catch((err) => {
        showToast(err.message || 'Failed to fetch admin data', 'error');
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    if (isStaff) {
      loadAllAdminData();
    }
  }, [isStaff]);

  if (!isStaff) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-rose-100 shadow-subtle text-center text-xs space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-xl">
          🚫
        </div>
        <h3 className="text-base font-extrabold text-slate-900">Restricted Back-Office Portal</h3>
        <p className="text-slate-500">
          This administration dashboard requires an authorized Healthy Way Global staff credential (ADMIN, INVENTORY_MANAGER, FULFILMENT_MANAGER).
        </p>
        <p className="text-[11px] text-slate-400">
          Please sign in with <code className="bg-slate-100 p-1 rounded font-mono">admin@healthywayglobal.ng</code>
        </p>
      </div>
    );
  }

  const handleUpdateOrderStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingOrderId) return;
    try {
      await adminService.updateOrderStatus(updatingOrderId, {
        order_status: newStatus,
        notes: statusNotes,
      });
      showToast(`Order status updated to ${newStatus}. Milestone logged.`, 'success', 'Status Transitioned');
      setUpdatingOrderId(null);
      loadAllAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update order status', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Admin Title Bar */}
      <div className="p-8 rounded-3xl bg-slate-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-elevated">
        <div>
          <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400 block mb-1">
            Back-Office Operations Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Executive Sales & Fulfillment Suite</h1>
          <p className="text-xs text-slate-400 mt-1">
            Signed in as <strong className="text-white">{user?.first_name} {user?.last_name}</strong> ({user?.role})
          </p>
        </div>

        <button
          onClick={loadAllAdminData}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs self-start md:self-auto flex items-center gap-2"
        >
          <span>🔄</span>
          <span>Refresh Live KPIs</span>
        </button>
      </div>

      {/* KPI Cards (FR-ADM-01) */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-subtle">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Realized GMV</span>
            <CurrencyDisplay amount={metrics.total_revenue_ngn} className="text-lg font-black text-slate-900 block" />
            <span className="text-[9px] font-bold text-emerald-600">Settled via Paystack</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-subtle">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Total Orders</span>
            <span className="text-lg font-black text-slate-900 block">{metrics.total_orders_count}</span>
            <span className="text-[9px] font-bold text-slate-500">Gross Lifetime</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-subtle">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Avg Order Value</span>
            <CurrencyDisplay amount={metrics.average_order_value_ngn} className="text-lg font-black text-slate-900 block" />
            <span className="text-[9px] font-bold text-slate-500">Per Customer</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-subtle">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Pending Dispatch</span>
            <span className="text-lg font-black text-amber-600 block">{metrics.pending_dispatch_count}</span>
            <span className="text-[9px] font-bold text-amber-700">Awaiting Van Pickup</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-subtle">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Low Stock SKUs</span>
            <span className="text-lg font-black text-rose-600 block">{metrics.low_stock_items_count}</span>
            <span className="text-[9px] font-bold text-rose-700">Under Threshold</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-subtle">
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Pending RMA</span>
            <span className="text-lg font-black text-purple-600 block">{metrics.pending_returns_count}</span>
            <span className="text-[9px] font-bold text-purple-700">Needs QA Sign-Off</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-bold text-slate-500 overflow-x-auto pb-1">
        {[
          { id: 'overview', label: 'Recent Orders Queue' },
          { id: 'inventory', label: `Inventory & Stock Replenishment (${inventory.length})` },
          { id: 'returns', label: `RMA Defect Claims (${returns.length})` },
          { id: 'audit', label: `Audit Trail Logs (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === t.id ? 'border-brand-700 text-brand-900 font-black' : 'border-transparent hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ORDERS QUEUE */}
      {activeTab === 'overview' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-subtle overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                  <th className="p-3">Order Number</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Items</th>
                  <th className="p-3">Grand Total</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-mono font-bold text-slate-900">{o.order_number}</td>
                    <td className="p-3 font-semibold text-slate-800">{o.customer_name}</td>
                    <td className="p-3 font-bold text-slate-600">{o.total_items}</td>
                    <td className="p-3 font-black text-slate-900"><CurrencyDisplay amount={o.grand_total_ngn} /></td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        o.order_status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : o.order_status === 'DISPATCHED'
                          ? 'bg-blue-100 text-blue-800'
                          : o.order_status === 'DELIVERED'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {o.order_status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 font-mono text-[11px]">
                      {new Date(o.created_at).toLocaleDateString('en-GB')}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => setViewingPicklistOrderId(o.order_number)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                      >
                        Picklist
                      </button>
                      <button
                        onClick={() => setUpdatingOrderId(o.order_number)}
                        className="px-2.5 py-1 rounded-lg bg-brand-800 hover:bg-brand-900 text-white font-bold"
                      >
                        Transition
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY TABLE & ADJUSTMENT */}
      {activeTab === 'inventory' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-subtle overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                  <th className="p-3">SKU</th>
                  <th className="p-3">Product & Variant</th>
                  <th className="p-3">Price (NGN)</th>
                  <th className="p-3">On-Hand</th>
                  <th className="p-3">Reserved (15m Lock)</th>
                  <th className="p-3">Available</th>
                  <th className="p-3">Location</th>
                  <th className="p-3 text-right">Replenish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.map((inv) => (
                  <tr key={inv.variant_id} className={`hover:bg-slate-50/50 ${inv.is_low_stock ? 'bg-rose-50/30' : ''}`}>
                    <td className="p-3 font-mono font-bold text-slate-900">{inv.sku}</td>
                    <td className="p-3">
                      <p className="font-extrabold text-slate-900">{inv.product_name}</p>
                      <p className="text-[11px] text-slate-500">{inv.variant_name}</p>
                    </td>
                    <td className="p-3 font-black text-slate-900"><CurrencyDisplay amount={inv.price_ngn} /></td>
                    <td className="p-3 font-bold text-slate-900">{inv.quantity_on_hand}</td>
                    <td className="p-3 font-bold text-amber-700">{inv.quantity_reserved}</td>
                    <td className="p-3 font-black text-emerald-700">{inv.available_stock}</td>
                    <td className="p-3 text-slate-500">{inv.warehouse_location}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setAdjustingItem(inv)}
                        className="px-3 py-1 rounded-lg bg-brand-800 text-white font-bold text-xs"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: RMA RETURNS REVIEW */}
      {activeTab === 'returns' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-subtle overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Requested At</th>
                  <th className="p-3">Proof URL</th>
                  <th className="p-3 text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-mono font-bold text-slate-900">{r.order_number}</td>
                    <td className="p-3 font-semibold text-slate-800">{r.reason}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        r.status === 'REFUNDED' ? 'bg-purple-100 text-purple-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500">{new Date(r.requested_at).toLocaleDateString('en-GB')}</td>
                    <td className="p-3 text-slate-500 max-w-xs truncate">{r.proof_media_url || 'None'}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setReviewingRma(r)}
                        className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold text-xs"
                      >
                        Review Sign-Off
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-subtle overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                  <th className="p-3">Action</th>
                  <th className="p-3">Entity</th>
                  <th className="p-3">Details</th>
                  <th className="p-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-mono font-bold text-brand-900">{l.action}</td>
                    <td className="p-3 font-semibold text-slate-700">{l.entity_name}</td>
                    <td className="p-3 text-slate-600 font-medium">{l.details}</td>
                    <td className="p-3 font-mono text-[11px] text-slate-400">
                      {new Date(l.created_at).toLocaleString('en-GB')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <StockAdjustmentModal
        isOpen={!!adjustingItem}
        onClose={() => setAdjustingItem(null)}
        item={adjustingItem}
        onSuccess={loadAllAdminData}
      />

      <RmaReviewModal
        isOpen={!!reviewingRma}
        onClose={() => setReviewingRma(null)}
        rma={reviewingRma}
        onSuccess={loadAllAdminData}
      />

      <PicklistModal
        isOpen={!!viewingPicklistOrderId}
        onClose={() => setViewingPicklistOrderId(null)}
        orderNumber={viewingPicklistOrderId || ''}
      />

      {/* Order Status Transition Inline Modal */}
      {updatingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full space-y-4 text-xs">
            <h3 className="font-black text-sm text-slate-900">Transition Order {updatingOrderId}</h3>
            
            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Order Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold"
              >
                <option value="DISPATCHED">DISPATCHED (Out on Courier Delivery)</option>
                <option value="DELIVERED">DELIVERED (Customer Signed Manifest)</option>
                <option value="PROCESSING">PROCESSING (Under Warehouse Packing)</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Milestone Tracking Note</label>
              <textarea
                rows={2}
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUpdatingOrderId(null)}
                className="px-4 py-2 rounded-xl text-slate-500 font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateOrderStatus}
                className="px-5 py-2.5 rounded-xl bg-brand-800 text-white font-bold"
              >
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

