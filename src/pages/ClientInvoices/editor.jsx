import { useState, useMemo, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { priceFor, bonusFor, colorChargeFor, fmtUSD, fmtVND } from '../../utils/pricing.js';
import AddModel from '../../components/AddModel.jsx';
import { notifySuccess, notifyWarning } from '../../utils/toast.js';
import { Pencil, Printer, X } from 'lucide-react';
import { api, loadInvoices, loadModels } from '../../services/api.js';
import { printInvoice, showInvoicePdf } from '../../utils/printInvoice.js';
const DEFAULT_FROM = {
  name: 'Lạc Việt Studio',
  email: 'lacvietstu@gmail.com',
  address: 'Lk16.29 Hinode Royal Park city, Ha Noi, Viet Nam',
};

const EMPTY_TO = { name: 'BuildCores LLC', email: 'mohit@buildcores.com', address: '993 Throop St Dickson City, PA 18519 United States of America' };
const partySnapshot = (party = {}) => ({
  name: party.name ?? '',
  email: party.email ?? '',
  address: party.address ?? '',
});
const modelSnapshot = (models = []) => models.map((model) => ({
  id: String(model.id ?? model._id ?? ''),
  name: model.name ?? '',
  type: model.type ?? '',
  status: model.status ?? '',
  milestone: model.milestone ?? 0,
  deadline: model.deadline ?? 'OK',
  staff: model.staff ?? '',
  colorCount: model.colorCount ?? 0,
  hasBonus: model.hasBonus,
  clientPaid: Boolean(model.clientPaid),
  freelancerPaid: Boolean(model.freelancerPaid),
}));

function ClientInvoiceEditor() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams(); // Lấy id từ URL (undefined nếu là /create)
  const type = location.pathname.startsWith('/freelancer-invoices') ? 'freelancer' : 'customer';
  const audience = type === 'customer' ? 'client' : 'freelancer';
  const invoicePath = type === 'customer' ? '/client-invoices' : '/freelancer-invoices';

  const clientPrices = useSelector((s) => s.clientPrices);
  const freelancerPrices = useSelector((s) => s.freelancerPrices);

  // Xác định mode dựa trên sự tồn tại của id
  const isCreateMode = !id;
  const listedInvoice = useSelector((s) => s.invoices.list.find((item) => item.id === id && item.type === type));
  const [fetchedInvoice, setFetchedInvoice] = useState(null);
  const invoice = listedInvoice || (fetchedInvoice?.id === id ? fetchedInvoice : null);

  // On a hard refresh Redux starts empty. Fetch this invoice by URL id while
  // the application's initial list request is still in flight.
  useEffect(() => {
    if (!id || listedInvoice) {
      setFetchedInvoice(null);
      return;
    }
    let active = true;
    api(`/invoices/${id}`)
      .then((result) => {
        if (!active) return;
        if (result.type !== type) throw new Error('Invoice type mismatch');
        setFetchedInvoice(result);
      })
      .catch(() => {
        if (!active) return;
        notifyWarning('Không tìm thấy hóa đơn!');
      });
    return () => { active = false; };
  }, [id, listedInvoice, type]);

  const [isModelModalOpen, setIsModelModalOpen] = useState(false);

  // Draft state — nguồn dữ liệu duy nhất, luôn cho phép chỉnh sửa
  const [draftFrom, setDraftFrom] = useState(DEFAULT_FROM);
  const [draftTo, setDraftTo] = useState(EMPTY_TO);
  const [draftModels, setDraftModels] = useState([]);
  const [draftPaid, setDraftPaid] = useState(false);
  const [editingModelId, setEditingModelId] = useState(null);
  const [modelEditForm, setModelEditForm] = useState(null);

  // Đồng bộ draft state khi invoice thay đổi (lần đầu load hoặc khi id đổi)
  useEffect(() => {
    if (invoice) {
      setDraftFrom(invoice.from ?? DEFAULT_FROM);
      setDraftTo(invoice.to ?? EMPTY_TO);
      setDraftModels(invoice.models ?? []);
      setDraftPaid(Boolean(invoice.paid));
    } else {
      // Create mode
      setDraftFrom(DEFAULT_FROM);
      setDraftTo(EMPTY_TO);
      setDraftModels([]);
      setDraftPaid(false);
    }
  }, [invoice]);
  const total = useMemo(
    () =>
      draftModels.reduce(
        (sum, m) =>
          sum +
          priceFor(m, audience, clientPrices, freelancerPrices) +
          (m.bonus ?? bonusFor(m, audience, clientPrices, freelancerPrices)) +
          colorChargeFor(m, audience),
        0
      ),
    [draftModels, clientPrices, freelancerPrices]
  );

  const originalFrom = invoice?.from ?? DEFAULT_FROM;
  const originalTo = invoice?.to ?? EMPTY_TO;
  const originalModels = invoice?.models ?? [];
  const hasUnsavedChanges =
    JSON.stringify(partySnapshot(draftFrom)) !== JSON.stringify(partySnapshot(originalFrom)) ||
    JSON.stringify(partySnapshot(draftTo)) !== JSON.stringify(partySnapshot(originalTo)) ||
    JSON.stringify(modelSnapshot(draftModels)) !== JSON.stringify(modelSnapshot(originalModels)) ||
    draftPaid !== Boolean(invoice?.paid);

  const handleFromChange = (e) => {
    const { name, value } = e.target;
    setDraftFrom((prev) => ({ ...prev, [name]: value }));
  };

  const handleToChange = (e) => {
    const { name, value } = e.target;
    setDraftTo((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddModel = (newModel) => {
    setDraftModels((prev) => [...prev, newModel]);
  };

  const handleRemoveModel = (modelId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa?')) return;
    setDraftModels((prev) => prev.filter((m) => m.id !== modelId));
  };

  const startModelEdit = (model) => {
    setEditingModelId(model.id);
    setModelEditForm({
      name: model.name || '',
      type: model.type || '',
      status: String(model.status || 'New').toLowerCase().replace(/\s+/g, ''),
      milestone: model.milestone ?? 0,
      colorCount: model.colorCount ?? 0,
      deadline: model.deadline || 'OK',
      staff: model.staff || '',
    });
  };

  const handleSaveModelEdit = (event) => {
    event.preventDefault();
    if (!editingModelId || !modelEditForm) return;
    setDraftModels((current) => current.map((model) => model.id === editingModelId
      ? {
          ...model,
          ...modelEditForm,
          milestone: Number(modelEditForm.milestone) || 0,
          colorCount: Math.max(0, Number(modelEditForm.colorCount) || 0),
          price: undefined,
          bonus: undefined,
        }
      : model));
    setEditingModelId(null);
    setModelEditForm(null);
  };

  const handleSave = async () => {
    if (!draftTo.name.trim() || !draftTo.email.trim()) {
      notifyWarning('Vui lòng nhập đầy đủ thông tin khách hàng (To)!');
      return;
    }
    if (draftModels.length === 0) {
      notifyWarning('Hóa đơn cần ít nhất 1 model!');
      return;
    }

    try {
      if (isCreateMode) {
        await api('/invoices', { method: 'POST', body: JSON.stringify({ type, from: draftFrom, to: draftTo, models: draftModels }) });
        notifySuccess('Đã tạo hóa đơn mới!');
      } else {
        const paidChanged = draftPaid !== Boolean(invoice.paid);
        const saveInvoice = () => api(`/invoices/${invoice.id}`, {
          method: 'PUT',
          body: JSON.stringify({ from: draftFrom, to: draftTo, models: draftModels }),
        });
        const savePayment = () => api(`/invoices/${invoice.id}/pay`, {
          method: 'PATCH',
          body: JSON.stringify({ isPaid: draftPaid }),
        });

        // Hóa đơn đã thanh toán phải được chuyển về chưa thanh toán trước khi
        // API cho phép sửa nội dung hóa đơn.
        if (paidChanged && invoice.paid && !draftPaid) await savePayment();
        await saveInvoice();
        if (paidChanged && !invoice.paid && draftPaid) await savePayment();
        notifySuccess(`Đã lưu hóa đơn ${invoice.invoiceNumber}`);
      }

      dispatch({ type: 'SET_INVOICES', payload: [...await loadInvoices('customer'), ...await loadInvoices('freelancer')] });
      dispatch({ type: 'SET_MODELS', payload: await loadModels() });
      navigate(invoicePath);
    } catch (error) { notifyWarning(error.message); }
  };

  const handleTogglePaid = async () => {
    if (!invoice) return;
    setDraftPaid((current) => !current);
  };

  const handlePrint = () => {
    if (!invoice || draftModels.length === 0) return;
    const rows = draftModels.map((model, index) => ({
      num: index + 1,
      name: model.name,
      type: model.type,
      variant: model.status,
      milestone: model.milestone,
      deadline: model.deadline,
      colorCount: model.colorCount ?? 0,
      colorCharge: model.colorCharge ?? colorChargeFor(model, audience),
      price: model.price ?? priceFor(model, audience, clientPrices, freelancerPrices),
      bonus: model.bonus ?? bonusFor(model, audience, clientPrices, freelancerPrices),
      note: '',
    }));
    const printTotal = rows.reduce((sum, row) => sum + row.price + row.colorCharge + row.bonus, 0);
    showInvoicePdf(printInvoice({
      invoice: { ...invoice, from: draftFrom, to: draftTo, type },
      rows,
      total: printTotal,
    }));
  };

  const handleBack = () => {
  navigate(invoicePath);
  };

  // Nếu đang ở edit mode mà chưa tìm thấy invoice, không render gì
  // (useEffect sẽ điều hướng về danh sách)
  if (!isCreateMode && !invoice) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className='flex flex-row'>
            <div>
            <h2 className="text-lg font-semibold text-gray-900">
                    {isCreateMode ? `Tạo hóa đơn mới (${type === 'customer' ? 'USD' : 'VND'})` : `Hóa đơn #${invoice.invoiceNumber} (${type === 'customer' ? 'USD' : 'VND'})`}
                </h2>
                {!isCreateMode && (
                    <p className="text-sm text-gray-400 mt-0.5">Ngày tạo: {invoice.createdAt}</p>
                )}
            </div>
            {!isCreateMode && (
                <span
                className={`text-xs font-medium px-2 py-1 rounded-full ${
                    draftPaid ? ' text-emerald-600' : ' text-amber-600 d-block'
                }`}
                >
                {draftPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                </span>
            )}
        </div>
        
        
        <div className="flex items-center gap-3">
          {!isCreateMode && (
            <button type="button" onClick={handlePrint} className="text-sm font-medium text-gray-600 hover:text-gray-900 flex flex-row items-center cursor-pointer mr-4">
              <Printer width={16} className='mr-2'/>
              In hóa đơn
            </button>
          )}
          <button type="button" onClick={handleBack} className="text-sm text-gray-500 hover:text-gray-800">
            ← Quay lại danh sách
          </button>
        </div>
      </div>

      {/* From / To — luôn ở dạng nhập */}
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-400 uppercase mb-2">From</p>
          <input
            type="text"
            name="name"
            value={draftFrom.name}
            onChange={handleFromChange}
            placeholder="Tên công ty"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
          />
          <input
            type="email"
            name="email"
            value={draftFrom.email}
            onChange={handleFromChange}
            placeholder="Email"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
          />
          <input
            type="text"
            name="address"
            value={draftFrom.address}
            onChange={handleFromChange}
            placeholder="Địa chỉ"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-400 uppercase mb-2">To</p>
          <input
            type="text"
            name="name"

            value={draftTo.name}
            onChange={handleToChange}
            placeholder="Tên khách hàng"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
          />
          <input
            type="email"
            name="email"
            value={draftTo.email}
            onChange={handleToChange}
            placeholder="Email"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
          />
          <input
            type="text"
            name="address"
            value={draftTo.address}
            onChange={handleToChange}
            placeholder="Địa chỉ"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10"
          />
        </div>
      </div>

      {/* Bảng Model — luôn cho thêm/xóa */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">Danh sách Model</p>
          <button
            type="button"
            onClick={() => setIsModelModalOpen(true)}
            className="rounded-full border border-gray-200 px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            + Thêm Model
          </button>
        </div>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-gray-400">
              <th className="pb-2 pr-3">Model</th>
              <th className="pb-2 px-3">Loại</th>
              <th className="pb-2 px-3">Trạng thái</th>
              <th className="pb-2 px-3 text-right">Số lượng màu</th>
              <th className="pb-2 px-3 text-right">Phí màu</th>
              <th className="pb-2 px-3 text-right">Đơn giá</th>
              <th className="pb-2 px-3 text-right">Bonus</th>
              <th className="pb-2 px-3 text-right">Thành tiền</th>
              <th className="pb-2 pl-3 text-right">Thao tác</th>
              <th className="pb-2 pl-3 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {draftModels.length === 0 && (
              <tr>
                <td colSpan={10} className="py-8 text-center text-gray-400">
                  Chưa có model nào — bấm "+ Thêm Model".
                </td>
              </tr>
            )}
            {draftModels.map((m) => {
              console.log(m)
              const price = priceFor(m, audience, clientPrices, freelancerPrices);
              const bonus = m.bonus ?? bonusFor(m, audience, clientPrices, freelancerPrices);
              const colorCharge = colorChargeFor(m, audience);
              return (
                <tr key={m.id} className="border-t border-gray-100">
                  <td className="py-2 pr-3 font-medium text-gray-900">{m.name}</td>
                  <td className="py-2 px-3 text-gray-500">{m.type}</td>
                  <td className="py-2 px-3 text-gray-500">{m.status}</td>
                  <td className="py-2 px-3 text-right font-mono">{m.colorCount ?? 0}</td>
                  <td className="py-2 px-3 text-right font-mono">{audience === 'client' ? fmtUSD(colorCharge) : fmtVND(colorCharge)}</td>
                  <td className="py-2 px-3 text-right font-mono">{audience === 'client' ? fmtUSD(price) : fmtVND(price)}</td>
                  <td className="py-2 px-3 text-right font-mono">{bonus ? (audience === 'client' ? fmtUSD(bonus) : fmtVND(bonus)) : '—'}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold">{audience === 'client' ? fmtUSD(price + bonus + colorCharge) : fmtVND(price + bonus + colorCharge)}</td>
                  <td className="py-2 pl-3 text-right">
                    <button type="button" onClick={() => startModelEdit(m)} className="mr-2 inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900">
                      <Pencil size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveModel(m.id)}
                      className="text-xs text-gray-400 hover:text-rose-500"
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {draftModels.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-900">
                <td colSpan={8} className="pt-3 font-semibold text-gray-900">Tổng cộng</td>
                <td className="pt-3 text-right font-mono font-semibold">{audience === 'client' ? fmtUSD(total) : fmtVND(total)}</td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
        {!isCreateMode && (
          <button
            type="button"
            onClick={handleTogglePaid}
            className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-lg mr-auto cursor-pointer"
          >
            {draftPaid ? 'Đánh dấu Chưa thanh toán' : 'Đánh dấu Đã thanh toán'}
          </button>
        )}
        <button
          type="button"
          onClick={handleBack}
          className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg cursor-pointer"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!hasUnsavedChanges}
          className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${hasUnsavedChanges ? 'bg-gray-900 hover:bg-gray-800 cursor-pointer' : 'bg-gray-300 cursor-not-allowed'}`}
        >
          {isCreateMode ? 'Lưu hóa đơn' : 'Lưu thay đổi'}
        </button>
      </div>

      <AddModel
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
        onAddModel={handleAddModel}
        audience={audience}
      />

      {editingModelId && modelEditForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) { setEditingModelId(null); setModelEditForm(null); } }}>
          <form onSubmit={handleSaveModelEdit} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Chỉnh sửa model trong hóa đơn</h2>
              <button type="button" onClick={() => { setEditingModelId(null); setModelEditForm(null); }} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={18} /></button>
            </div>
            <label className="block text-sm font-medium text-gray-700">Tên model
              <input required value={modelEditForm.name} onChange={(event) => setModelEditForm({ ...modelEditForm, name: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal" />
            </label>
            <label className="block text-sm font-medium text-gray-700">Loại model
              <select value={modelEditForm.type} onChange={(event) => setModelEditForm({ ...modelEditForm, type: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal">
                {Object.keys(audience === 'client' ? clientPrices : freelancerPrices).map((typeName) => <option key={typeName} value={typeName}>{typeName}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-gray-700">Trạng thái
                <select value={modelEditForm.status} onChange={(event) => setModelEditForm({ ...modelEditForm, status: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal">
                  <option value="new">New</option><option value="similar1">Similar 1</option><option value="similar2">Similar 2</option><option value="modular">Modular</option><option value="modularsimilar">Modular Similar</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-gray-700">Deadline
                <select value={modelEditForm.deadline} onChange={(event) => setModelEditForm({ ...modelEditForm, deadline: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal"><option value="OK">OK</option><option value="Miss">Miss</option></select>
              </label>
              <label className="block text-sm font-medium text-gray-700">Milestone
                <input type="number" min="0" value={modelEditForm.milestone} onChange={(event) => setModelEditForm({ ...modelEditForm, milestone: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal" />
              </label>
              <label className="block text-sm font-medium text-gray-700">Số lượng màu
                <input type="number" min="0" step="1" value={modelEditForm.colorCount} onChange={(event) => setModelEditForm({ ...modelEditForm, colorCount: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal" />
              </label>
            </div>
            <label className="block text-sm font-medium text-gray-700">Nhân viên phụ trách
              <input value={modelEditForm.staff} onChange={(event) => setModelEditForm({ ...modelEditForm, staff: event.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setEditingModelId(null); setModelEditForm(null); }} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700">Hủy</button>
              <button type="submit" className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white">Lưu model</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ClientInvoiceEditor;
