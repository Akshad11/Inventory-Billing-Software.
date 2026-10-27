'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { BusinessSettings } from '../../types';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  Settings,
  Building,
  CreditCard,
  FileText,
  RotateCcw,
  Save,
  Check,
  ShieldAlert,
  Layers,
  Tag,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetDemoData, addToast } = useApp();

  const [formData, setFormData] = useState<BusinessSettings>({ ...settings });
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newBrand, setNewBrand] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
  };

  const handleAddCategory = () => {
    if (!newCategory.trim()) return;
    if (formData.defaultCategories.includes(newCategory.trim())) {
      addToast('Category already exists.', 'warning');
      return;
    }
    const updated = [...formData.defaultCategories, newCategory.trim()];
    setFormData({ ...formData, defaultCategories: updated });
    updateSettings({ defaultCategories: updated });
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    const updated = formData.defaultCategories.filter((c) => c !== cat);
    setFormData({ ...formData, defaultCategories: updated });
    updateSettings({ defaultCategories: updated });
  };

  const handleAddBrand = () => {
    if (!newBrand.trim()) return;
    if (formData.defaultBrands.includes(newBrand.trim())) {
      addToast('Brand already exists.', 'warning');
      return;
    }
    const updated = [...formData.defaultBrands, newBrand.trim()];
    setFormData({ ...formData, defaultBrands: updated });
    updateSettings({ defaultBrands: updated });
    setNewBrand('');
  };

  const handleRemoveBrand = (br: string) => {
    const updated = formData.defaultBrands.filter((b) => b !== br);
    setFormData({ ...formData, defaultBrands: updated });
    updateSettings({ defaultBrands: updated });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Business Profile & System Settings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure enterprise entity credentials, GSTIN registration, invoice layouts, bank settlement details, and demo resets.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Card 1: Enterprise Profile */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Commercial Business Profile</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Business Name *</label>
              <input
                type="text"
                required
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Tagline / Subtitle</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Store / Warehouse Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">City & State</label>
              <input
                type="text"
                value={`${formData.city}, ${formData.state}`}
                onChange={(e) => {
                  const parts = e.target.value.split(',');
                  setFormData({
                    ...formData,
                    city: parts[0]?.trim() || formData.city,
                    state: parts[1]?.trim() || formData.state,
                  });
                }}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Telephone / Mobile *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Official Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">GSTIN Number *</label>
              <input
                type="text"
                required
                value={formData.gstin}
                onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Billing & Bank Settlement Details */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <CreditCard className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Banking & Settlement Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Bank Name</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Bank Account Number</label>
              <input
                type="text"
                value={formData.accountNumber}
                onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">IFSC Code</label>
              <input
                type="text"
                value={formData.ifscCode}
                onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">UPI ID for Direct Transfers</label>
              <input
                type="text"
                value={formData.upiId}
                onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Card 3: Invoicing Numbering & Disclaimers */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="h-4 w-4 text-purple-600" />
            <h3 className="text-sm font-bold text-slate-900">Invoice Numbering & Terms</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={formData.invoicePrefix}
                onChange={(e) => setFormData({ ...formData, invoicePrefix: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Purchase Order Prefix</label>
              <input
                type="text"
                value={formData.poPrefix}
                onChange={(e) => setFormData({ ...formData, poPrefix: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Default GST Rate (%)</label>
              <input
                type="number"
                value={formData.defaultTaxRate}
                onChange={(e) => setFormData({ ...formData, defaultTaxRate: parseFloat(e.target.value) || 18 })}
                className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="font-semibold text-slate-700 block mb-1">Invoice Footer Greeting</label>
            <input
              type="text"
              value={formData.invoiceFooter}
              onChange={(e) => setFormData({ ...formData, invoiceFooter: e.target.value })}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="text-xs">
            <label className="font-semibold text-slate-700 block mb-1">Standard Terms & Conditions</label>
            <textarea
              rows={3}
              value={formData.termsAndConditions}
              onChange={(e) => setFormData({ ...formData, termsAndConditions: e.target.value })}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>

        {/* Card 4: Categories & Brand Master */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Catalog Categories & Brands Master</h3>
          </div>

          {/* Categories */}
          <div className="space-y-2 text-xs">
            <label className="font-semibold text-slate-700 block">Active Product Categories</label>
            <div className="flex flex-wrap gap-1.5">
              {formData.defaultCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-medium"
                >
                  {cat}
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    Ã—
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category name..."
                className="p-1.5 border border-slate-300 rounded-lg text-xs flex-1 max-w-xs bg-white"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs"
              >
                + Add Category
              </button>
            </div>
          </div>

          {/* Brands */}
          <div className="space-y-2 text-xs pt-3 border-t border-slate-100">
            <label className="font-semibold text-slate-700 block">Registered Brands</label>
            <div className="flex flex-wrap gap-1.5">
              {formData.defaultBrands.map((brand) => (
                <span
                  key={brand}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-xs font-medium border border-blue-200/60"
                >
                  {brand}
                  <button
                    type="button"
                    onClick={() => handleRemoveBrand(brand)}
                    className="text-blue-400 hover:text-rose-600"
                  >
                    Ã—
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newBrand}
                onChange={(e) => setNewBrand(e.target.value)}
                placeholder="New brand name..."
                className="p-1.5 border border-slate-300 rounded-lg text-xs flex-1 max-w-xs bg-white"
              />
              <button
                type="button"
                onClick={handleAddBrand}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs"
              >
                + Add Brand
              </button>
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-xs text-xs"
          >
            <Save className="h-4 w-4" />
            Save Profile & Configurations
          </button>
        </div>
      </form>

      {/* Danger Zone: Reset Demo Data */}
      <div className="bg-rose-50/50 p-5 rounded-xl border border-rose-200 shadow-2xs space-y-3">
        <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          <span>Demo Data Management & System Reset</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
          Restore the application database back to initial factory demo seed state (42 products, 20 customers, 10 suppliers, historical invoices, and audit movements). This will overwrite any custom mock additions.
        </p>
        <button
          type="button"
          onClick={() => setIsResetConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-2xs text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Database to Initial State
        </button>
      </div>

      {/* Confirm Reset Dialog */}
      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Database"
        message="Are you sure you want to reset all inventory records, sales transactions, customers, and ledger balances back to default demo state? All in-browser changes will be overwritten."
        confirmLabel="Yes, Reset Everything"
        variant="danger"
      />
    </div>
  );
};
