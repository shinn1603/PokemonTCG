"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductDetail, ProductType, ProductVariant, TcgSet } from "@/lib/types";
import { ACTOR_LABEL, formatDateTime, formatVnd, INVENTORY_CHANGE_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

interface TcgApiPreview {
  externalId: string;
  name: string;
  setCode: string;
  setName: string;
  series: string;
  cardNumber: string;
  rarity: string;
  supertype: string;
  subtypes: string;
  pokemonType: string;
  hp?: number;
  artist: string;
  imageUrl: string;
  suggestedVndPrice: number;
}

interface InventoryLogItem {
  id: number;
  variantId: number;
  sku: string;
  productName: string;
  changeType: string;
  quantityDelta: number;
  referenceCode?: string;
  note?: string;
  createdBy?: string;
  createdAt: string;
}

interface CatalogTabProps {
  products: ProductDetail[];
  onReload: () => void;
  warehouseOnly?: boolean;
  initialFilter?: { search?: string; statusFilter?: "ALL" | "ACTIVE" | "HIDDEN" | "LOW_STOCK"; nonce: number } | null;
}

export default function CatalogTab({ products, onReload, warehouseOnly = false, initialFilter = null }: CatalogTabProps) {
  const { toast } = useApp();
  const [subTab, setSubTab] = useState<"products" | "import" | "sets" | "logs">("products");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "HIDDEN" | "LOW_STOCK">("ALL");

  const [sets, setSets] = useState<TcgSet[]>([]);
  const [logs, setLogs] = useState<InventoryLogItem[]>([]);
  const [logSearch, setLogSearch] = useState("");
  const [logTypeFilter, setLogTypeFilter] = useState("ALL");

  // TCG API import
  const [apiQuery, setApiQuery] = useState("Charizard");
  const [apiResults, setApiResults] = useState<TcgApiPreview[]>([]);
  const [searchingApi, setSearchingApi] = useState(false);

  // Create / Edit Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDetail | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    productType: "SINGLE" as ProductType,
    setId: "",
    shortDescription: "",
    description: "",
    baseImageUrl: "",
    featured: false,
    preorder: false,
    sku: "",
    language: "EN",
    finish: "HOLO",
    cardCondition: "NM",
    price: 100000,
    stock: 5
  });

  // Edit SKU modal
  const [editSku, setEditSku] = useState<{ product: ProductDetail; variant: ProductVariant } | null>(null);
  const [skuForm, setSkuForm] = useState({ price: 0, originalPrice: 0, availableStock: 0, active: true, note: "" });

  // Add SKU modal
  const [addSkuProduct, setAddSkuProduct] = useState<ProductDetail | null>(null);
  const [newSkuForm, setNewSkuForm] = useState({
    sku: "", language: "EN", finish: "HOLO", cardCondition: "NM",
    gradingCompany: "", gradeScore: "", certNumber: "", price: 100000, stock: 1
  });

  // Set form
  const [editingSetId, setEditingSetId] = useState<number | null>(null);
  const [setForm, setSetForm] = useState({ code: "", name: "", series: "Scarlet & Violet", releaseDate: "", totalCards: 165, logoUrl: "" });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProdModalOpen(false);
        setEditSku(null);
        setAddSkuProduct(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const loadSets = useCallback(() => {
    if (warehouseOnly) return;
    apiFetch<TcgSet[]>("/api/v1/admin/catalog/sets").then((r) => setSets(r.data || [])).catch(() => {});
  }, [warehouseOnly]);

  const loadLogs = useCallback(() => {
    apiFetch<InventoryLogItem[]>("/api/v1/admin/inventory/logs").then((r) => setLogs(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialFilter) return;
    setSubTab("products");
    setTypeFilter("ALL");
    setSearch(initialFilter.search || "");
    setStatusFilter(initialFilter.statusFilter || "ALL");
  }, [initialFilter]);

  useEffect(() => {
    loadSets();
    loadLogs();
  }, [loadSets, loadLogs]);

  const filteredProducts = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return products.filter((p) => {
      if (typeFilter !== "ALL" && p.productType !== typeFilter) return false;
      if (statusFilter === "ACTIVE" && !p.active) return false;
      if (statusFilter === "HIDDEN" && p.active) return false;
      if (statusFilter === "LOW_STOCK" && !p.variants.some((v) => v.active && v.availableStock <= 3)) return false;
      if (!kw) return true;
      return (
        p.name.toLowerCase().includes(kw) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(kw))
      );
    });
  }, [products, search, typeFilter, statusFilter]);

  const filteredLogs = useMemo(() => {
    const kw = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (logTypeFilter !== "ALL" && l.changeType !== logTypeFilter) return false;
      if (!kw) return true;
      return (
        l.sku.toLowerCase().includes(kw) ||
        l.productName.toLowerCase().includes(kw) ||
        (l.note || "").toLowerCase().includes(kw) ||
        (l.createdBy || "").toLowerCase().includes(kw)
      );
    });
  }, [logs, logSearch, logTypeFilter]);

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProdForm({
      name: "", productType: "SINGLE", setId: sets[0]?.id ? String(sets[0].id) : "",
      shortDescription: "", description: "", baseImageUrl: "",
      featured: false, preorder: false, sku: "", language: "EN", finish: "HOLO", cardCondition: "NM", price: 100000, stock: 5
    });
    setProdModalOpen(true);
  };

  const openEditProduct = (p: ProductDetail) => {
    setEditingProduct(p);
    setProdForm({
      name: p.name, productType: p.productType, setId: p.set?.id ? String(p.set.id) : "",
      shortDescription: p.shortDescription || "", description: p.description || "",
      baseImageUrl: p.baseImageUrl || "", featured: p.featured, preorder: p.preorder,
      sku: "", language: "EN", finish: "HOLO", cardCondition: "NM", price: 100000, stock: 0
    });
    setProdModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await apiFetch(`/api/v1/admin/catalog/products/${editingProduct.id}`, {
          method: "PUT",
          body: JSON.stringify({
            name: prodForm.name,
            productType: prodForm.productType,
            setId: prodForm.setId ? Number(prodForm.setId) : null,
            shortDescription: prodForm.shortDescription,
            description: prodForm.description,
            baseImageUrl: prodForm.baseImageUrl || null,
            featured: prodForm.featured,
            preorder: prodForm.preorder
          })
        });
        toast("Đã cập nhật sản phẩm.");
      } else {
        await apiFetch("/api/v1/admin/catalog/products", {
          method: "POST",
          body: JSON.stringify({
            name: prodForm.name,
            productType: prodForm.productType,
            setId: prodForm.setId ? Number(prodForm.setId) : null,
            shortDescription: prodForm.shortDescription,
            description: prodForm.description,
            baseImageUrl: prodForm.baseImageUrl || null,
            featured: prodForm.featured,
            preorder: prodForm.preorder,
            variants: [{
              sku: prodForm.sku,
              language: prodForm.language,
              finish: prodForm.finish,
              cardCondition: prodForm.cardCondition,
              price: Number(prodForm.price),
              originalPrice: Number(prodForm.price),
              availableStock: Number(prodForm.stock)
            }]
          })
        });
        toast("Đã tạo sản phẩm mới.");
      }
      setProdModalOpen(false);
      onReload();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const toggleProduct = async (id: number) => {
    try {
      await apiFetch(`/api/v1/admin/catalog/products/${id}/toggle`, { method: "PATCH" });
      toast("Đã cập nhật trạng thái sản phẩm.");
      onReload();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteProduct = async (p: ProductDetail) => {
    if (!confirm(`Xóa hoặc ẩn sản phẩm "${p.name}"?`)) return;
    try {
      const res = await apiFetch(`/api/v1/admin/catalog/products/${p.id}`, { method: "DELETE" });
      toast(res.message);
      onReload();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const openSkuEdit = (product: ProductDetail, variant: ProductVariant) => {
    setEditSku({ product, variant });
    setSkuForm({
      price: Number(variant.price),
      originalPrice: Number(variant.originalPrice || variant.price),
      availableStock: variant.availableStock,
      active: variant.active,
      note: ""
    });
  };

  const saveSkuEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSku) return;
    try {
      const payload = warehouseOnly
        ? {
            availableStock: Number(skuForm.availableStock),
            note: skuForm.note.trim() || "Nhân viên kho kiểm kê / nhập hàng"
          }
        : {
            price: Number(skuForm.price),
            originalPrice: Number(skuForm.originalPrice),
            availableStock: Number(skuForm.availableStock),
            active: skuForm.active,
            note: skuForm.note.trim() || "Điều chỉnh giá/tồn kho từ Admin"
          };
      await apiFetch(`/api/v1/admin/catalog/variants/${editSku.variant.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      toast(`Đã cập nhật SKU ${editSku.variant.sku}.`);
      setEditSku(null);
      onReload();
      loadLogs();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteSku = async (variant: ProductVariant) => {
    if (!confirm(`Xóa hoặc tạm ngưng SKU "${variant.sku}"?`)) return;
    try {
      const res = await apiFetch(`/api/v1/admin/catalog/variants/${variant.id}`, { method: "DELETE" });
      toast(res.message);
      setEditSku(null);
      onReload();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const saveNewSku = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSkuProduct) return;
    try {
      await apiFetch(`/api/v1/admin/catalog/products/${addSkuProduct.id}/variants`, {
        method: "POST",
        body: JSON.stringify({
          sku: newSkuForm.sku,
          language: newSkuForm.language,
          finish: newSkuForm.finish,
          cardCondition: newSkuForm.cardCondition,
          gradingCompany: newSkuForm.gradingCompany || null,
          gradeScore: newSkuForm.gradeScore || null,
          certNumber: newSkuForm.certNumber || null,
          price: Number(newSkuForm.price),
          originalPrice: Number(newSkuForm.price),
          availableStock: Number(newSkuForm.stock)
        })
      });
      toast("Đã thêm SKU mới.");
      setAddSkuProduct(null);
      onReload();
      loadLogs();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const searchTcgApi = async () => {
    if (!apiQuery.trim()) return;
    setSearchingApi(true);
    try {
      const res = await apiFetch<TcgApiPreview[]>(`/api/v1/admin/catalog/tcg-api/search?q=${encodeURIComponent(apiQuery.trim())}`);
      setApiResults(res.data || []);
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    } finally {
      setSearchingApi(false);
    }
  };

  const importCard = async (c: TcgApiPreview) => {
    try {
      await apiFetch("/api/v1/admin/catalog/tcg-api/import", {
        method: "POST",
        body: JSON.stringify({
          externalId: c.externalId, name: c.name, setCode: c.setCode, setName: c.setName,
          series: c.series, cardNumber: c.cardNumber, rarity: c.rarity, supertype: c.supertype,
          subtypes: c.subtypes, pokemonType: c.pokemonType, hp: c.hp, artist: c.artist,
          imageUrl: c.imageUrl, language: "EN", finish: "HOLO", cardCondition: "NM",
          price: c.suggestedVndPrice, stock: 5
        })
      });
      toast(`Đã nhập sản phẩm ${c.name}.`);
      onReload();
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const saveSet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        code: setForm.code,
        name: setForm.name,
        series: setForm.series,
        releaseDate: setForm.releaseDate || null,
        totalCards: Number(setForm.totalCards) || null,
        logoUrl: setForm.logoUrl || null
      };
      if (editingSetId) {
        await apiFetch(`/api/v1/admin/catalog/sets/${editingSetId}`, { method: "PUT", body: JSON.stringify(payload) });
        toast("Đã cập nhật bộ mở rộng.");
      } else {
        await apiFetch("/api/v1/admin/catalog/sets", { method: "POST", body: JSON.stringify(payload) });
        toast("Đã tạo bộ mở rộng mới.");
      }
      setEditingSetId(null);
      setSetForm({ code: "", name: "", series: "Scarlet & Violet", releaseDate: "", totalCards: 165, logoUrl: "" });
      loadSets();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  const deleteSet = async (s: TcgSet) => {
    if (!confirm(`Xóa bộ mở rộng "${s.name}"?`)) return;
    try {
      await apiFetch(`/api/v1/admin/catalog/sets/${s.id}`, { method: "DELETE" });
      toast("Đã xóa bộ mở rộng.");
      loadSets();
    } catch (err: unknown) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="space-y-6 animate-tab-panel">
      <SlidingTabs
        tabs={
          warehouseOnly
            ? [
                { id: "products", label: `Tồn kho SKU (${products.length})` },
                { id: "logs", label: `Nhật ký kho (${logs.length})` }
              ]
            : [
                { id: "products", label: `Sản phẩm & SKU (${products.length})` },
                { id: "import", label: "Nhập từ TCG API" },
                { id: "sets", label: `Bộ mở rộng (${sets.length})` },
                { id: "logs", label: `Nhật ký kho (${logs.length})` }
              ]
        }
        activeId={subTab}
        onChange={setSubTab}
        variant="pill"
      />

      {subTab === "products" && (
        <div className="space-y-4 animate-tab-panel">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên sản phẩm hoặc mã SKU..."
                className="w-full sm:w-64 px-3 py-2 border border-neutral-300 bg-white focus:border-black text-xs"
              />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-2 border border-neutral-300 bg-white text-xs"
              >
                <option value="ALL">Tất cả danh mục</option>
                <option value="SINGLE">Thẻ lẻ</option>
                <option value="SEALED">Sản phẩm Sealed</option>
                <option value="GRADED">Thẻ chấm điểm</option>
                <option value="ACCESSORY">Phụ kiện</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="px-2.5 py-2 border border-neutral-300 bg-white text-xs"
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="ACTIVE">Đang bán</option>
                <option value="HIDDEN">Đang ẩn</option>
                <option value="LOW_STOCK">Sắp hết hàng (≤ 3)</option>
              </select>
            </div>
            {!warehouseOnly && (
              <button type="button" onClick={openCreateProduct} className="px-4 py-2 bg-black hover:bg-neutral-800 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Thêm sản phẩm
              </button>
            )}
          </div>

          <div className="border border-neutral-200 bg-white overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-neutral-500">
                  <th className="py-2.5 px-3 font-medium">Sản phẩm</th>
                  <th className="py-2.5 px-3 font-medium">Loại / Trạng thái</th>
                  <th className="py-2.5 px-3 font-medium">
                    {warehouseOnly ? "Biến thể SKU (bấm để nhập / kiểm kê tồn kho)" : "Biến thể SKU (bấm để sửa giá/tồn)"}
                  </th>
                  {!warehouseOnly && <th className="py-2.5 px-3 font-medium text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredProducts.length === 0 ? (
                  <tr><td colSpan={warehouseOnly ? 3 : 4} className="py-8 text-center text-neutral-500">Không có sản phẩm phù hợp.</td></tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr key={p.id} className={p.active ? "" : "opacity-60 bg-neutral-50"}>
                      <td className="py-3 px-3 min-w-[220px]">
                        <div className="flex items-center gap-2.5">
                          <img src={p.baseImageUrl || ""} alt={p.name} className="w-10 h-10 object-contain bg-[#FAFAFA] border border-neutral-100 p-0.5 shrink-0" />
                          <div>
                            <div className="font-medium text-black">{p.name}</div>
                            <div className="text-[11px] text-neutral-500">{p.set?.name || "Phụ kiện"} · Đã bán {p.soldCount}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-neutral-700">{PRODUCT_TYPE_LABEL[p.productType] || p.productType}</div>
                        <span className={`inline-block mt-1 px-2 py-0.5 border text-[10px] font-medium ${p.active ? "border-black text-black bg-white" : "border-neutral-300 text-neutral-500 bg-neutral-100"}`}>
                          {p.active ? "Đang bán" : "Đang ẩn"}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1.5">
                          {p.variants.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => openSkuEdit(p, v)}
                              className={`text-left px-2 py-1 border text-[11px] cursor-pointer transition-colors duration-150 ${
                                !v.active
                                  ? "bg-neutral-100 border-neutral-200 text-neutral-400 line-through"
                                  : v.availableStock <= 3
                                  ? "bg-amber-50 border-amber-300 hover:border-black"
                                  : "bg-[#FAFAFA] border-neutral-200 hover:border-black"
                              }`}
                            >
                              <strong className="text-black">{v.sku}</strong>: {formatVnd(v.price)} (Kho: {v.availableStock}{v.reservedStock > 0 ? `, giữ: ${v.reservedStock}` : ""})
                            </button>
                          ))}
                          {!warehouseOnly && (
                            <button
                              type="button"
                              onClick={() => {
                                setAddSkuProduct(p);
                                setNewSkuForm({ sku: "", language: "EN", finish: "HOLO", cardCondition: "NM", gradingCompany: "", gradeScore: "", certNumber: "", price: Number(p.minPrice || 100000), stock: 1 });
                              }}
                              className="px-2 py-1 border border-dashed border-neutral-400 text-[11px] text-neutral-700 hover:border-black hover:text-black cursor-pointer"
                            >
                              + SKU
                            </button>
                          )}
                        </div>
                      </td>
                      {!warehouseOnly && (
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button type="button" onClick={() => openEditProduct(p)} title="Sửa SP" className="p-1.5 border border-neutral-200 hover:border-black text-black cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => toggleProduct(p.id)} title={p.active ? "Ẩn SP" : "Hiện SP"} className="p-1.5 border border-neutral-200 hover:border-black text-black cursor-pointer">
                              {p.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button type="button" onClick={() => deleteProduct(p)} title="Xóa khỏi kho" className="p-1.5 border border-red-200 hover:border-red-600 text-red-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "import" && !warehouseOnly && (
        <div className="bg-[#FAFAFA] border border-neutral-200 p-6 space-y-4 animate-tab-panel">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-black">Nhập thẻ từ Pokémon TCG API</h3>
          <div className="flex gap-2">
            <input
              value={apiQuery}
              onChange={(e) => setApiQuery(e.target.value)}
              placeholder="Nhập tên Pokémon (VD: Gengar, Rayquaza, Umbreon)..."
              className="flex-1 px-3 py-2 border border-neutral-300 bg-white focus:border-black text-sm"
            />
            <button type="button" onClick={searchTcgApi} disabled={searchingApi} className="px-5 py-2 bg-black text-white text-xs font-medium uppercase cursor-pointer">
              {searchingApi ? "Đang tìm..." : "Tìm kiếm"}
            </button>
          </div>
          {apiResults.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              {apiResults.slice(0, 8).map((c) => (
                <div key={c.externalId} className="bg-white border border-neutral-200 p-3 text-xs flex flex-col">
                  <img src={c.imageUrl} alt={c.name} className="h-36 object-contain mb-2" />
                  <div className="font-medium text-black line-clamp-1">{c.name}</div>
                  <div className="text-neutral-500 text-[11px]">{c.setName} #{c.cardNumber}</div>
                  <div className="text-black font-bold mt-1">{formatVnd(c.suggestedVndPrice)}</div>
                  <button type="button" onClick={() => importCard(c)} className="mt-2 py-1.5 bg-black hover:bg-neutral-800 text-white font-medium cursor-pointer">
                    Thêm vào kho
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === "sets" && !warehouseOnly && (
        <div className="grid md:grid-cols-3 gap-6 items-start animate-tab-panel">
          <form onSubmit={saveSet} className="bg-[#FAFAFA] border border-neutral-200 p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm text-black uppercase tracking-wide">{editingSetId ? "Sửa bộ mở rộng" : "Thêm bộ mở rộng"}</h3>
            <input required placeholder="Mã Set (VD: SV9)" value={setForm.code} onChange={(e) => setSetForm({ ...setForm, code: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input required placeholder="Tên bộ mở rộng" value={setForm.name} onChange={(e) => setSetForm({ ...setForm, name: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input required placeholder="Series (VD: Scarlet & Violet)" value={setForm.series} onChange={(e) => setSetForm({ ...setForm, series: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input type="date" value={setForm.releaseDate} onChange={(e) => setSetForm({ ...setForm, releaseDate: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input type="number" placeholder="Tổng số thẻ" value={setForm.totalCards} onChange={(e) => setSetForm({ ...setForm, totalCards: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <input placeholder="URL logo" value={setForm.logoUrl} onChange={(e) => setSetForm({ ...setForm, logoUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300 bg-white" />
            <div className="flex gap-2">
              <button className="flex-1 py-2.5 bg-black hover:bg-neutral-800 text-white font-medium uppercase cursor-pointer">
                {editingSetId ? "Lưu thay đổi" : "Tạo Set"}
              </button>
              {editingSetId && (
                <button type="button" onClick={() => { setEditingSetId(null); setSetForm({ code: "", name: "", series: "Scarlet & Violet", releaseDate: "", totalCards: 165, logoUrl: "" }); }} className="px-3 border border-neutral-300 bg-white cursor-pointer">
                  Hủy
                </button>
              )}
            </div>
          </form>

          <div className="md:col-span-2 divide-y divide-neutral-200 border border-neutral-200 bg-white">
            {sets.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  {s.logoUrl && <img src={s.logoUrl} alt={s.name} className="h-8 w-16 object-contain" />}
                  <div>
                    <div className="font-semibold text-black">{s.code} — {s.name}</div>
                    <div className="text-neutral-500">{s.series}{s.totalCards ? ` · ${s.totalCards} thẻ` : ""}</div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSetId(s.id);
                      setSetForm({ code: s.code, name: s.name, series: s.series, releaseDate: s.releaseDate || "", totalCards: s.totalCards || 0, logoUrl: s.logoUrl || "" });
                    }}
                    className="px-2.5 py-1 border border-neutral-300 hover:border-black cursor-pointer"
                  >
                    Sửa
                  </button>
                  <button type="button" onClick={() => deleteSet(s)} className="px-2.5 py-1 border border-red-200 text-red-700 hover:border-red-600 cursor-pointer">
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "logs" && (
        <div className="border border-neutral-200 bg-white overflow-x-auto animate-tab-panel">
          <div className="p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-black">Nhật ký nhập / xuất kho (100 dòng mới nhất)</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Lọc theo SKU, tên SP, ghi chú..."
                className="px-3 py-1.5 border border-neutral-300 bg-white focus:border-black"
              />
              <select
                value={logTypeFilter}
                onChange={(e) => setLogTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-neutral-300 bg-white"
              >
                <option value="ALL">Mọi loại biến động</option>
                {Object.entries(INVENTORY_CHANGE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <button type="button" onClick={loadLogs} className="px-3 py-1.5 border border-neutral-300 hover:border-black cursor-pointer">Tải lại</button>
            </div>
          </div>
          <table className="w-full min-w-[680px] text-xs text-left">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-neutral-500">
                <th className="py-2.5 px-3 font-medium">Thời gian</th>
                <th className="py-2.5 px-3 font-medium">SKU / Sản phẩm</th>
                <th className="py-2.5 px-3 font-medium">Loại</th>
                <th className="py-2.5 px-3 font-medium text-right">Thay đổi</th>
                <th className="py-2.5 px-3 font-medium">Ghi chú</th>
                <th className="py-2.5 px-3 font-medium">Người thực hiện</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredLogs.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-neutral-500">Chưa có biến động tồn kho phù hợp.</td></tr>
              ) : (
                filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-3 text-neutral-500 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-medium text-black">{l.sku}</div>
                      <div className="text-[11px] text-neutral-500 line-clamp-1">{l.productName}</div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-medium text-neutral-800">
                      {INVENTORY_CHANGE_LABEL[l.changeType] || l.changeType}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-semibold whitespace-nowrap ${l.quantityDelta > 0 ? "text-emerald-700" : l.quantityDelta < 0 ? "text-red-700" : "text-neutral-500"}`}>
                      {l.changeType === "COMMIT" && l.quantityDelta === 0
                        ? "0 (chốt giữ chỗ)"
                        : `${l.quantityDelta > 0 ? "+" : ""}${l.quantityDelta}`}
                    </td>
                    <td className="py-2.5 px-3 text-neutral-700">{l.note || "—"}</td>
                    <td className="py-2.5 px-3 text-neutral-500">{(l.createdBy && ACTOR_LABEL[l.createdBy]) || l.createdBy || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {prodModalOpen && !warehouseOnly && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={saveProduct} className="animate-modal-in bg-white border border-neutral-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">{editingProduct ? "Sửa sản phẩm" : "Thêm sản phẩm mới"}</h3>
              <button type="button" onClick={() => setProdModalOpen(false)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Tên sản phẩm *" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <div className="grid grid-cols-2 gap-2">
              <select value={prodForm.productType} onChange={(e) => setProdForm({ ...prodForm, productType: e.target.value as ProductType })} className="px-3 py-2 border border-neutral-300 bg-white">
                <option value="SINGLE">Thẻ lẻ</option>
                <option value="SEALED">Sản phẩm Sealed</option>
                <option value="GRADED">Thẻ chấm điểm (PSA / CGC)</option>
                <option value="ACCESSORY">Phụ kiện</option>
              </select>
              <select value={prodForm.setId} onChange={(e) => setProdForm({ ...prodForm, setId: e.target.value })} className="px-3 py-2 border border-neutral-300 bg-white">
                <option value="">-- Không thuộc Set --</option>
                {sets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <input placeholder="URL hình ảnh (VD: https://...)" value={prodForm.baseImageUrl} onChange={(e) => setProdForm({ ...prodForm, baseImageUrl: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <input placeholder="Mô tả ngắn" value={prodForm.shortDescription} onChange={(e) => setProdForm({ ...prodForm, shortDescription: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <textarea rows={3} placeholder="Mô tả chi tiết" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full p-3 border border-neutral-300" />
            <div className="flex gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={prodForm.featured} onChange={(e) => setProdForm({ ...prodForm, featured: e.target.checked })} className="accent-black" /> Nổi bật</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={prodForm.preorder} onChange={(e) => setProdForm({ ...prodForm, preorder: e.target.checked })} className="accent-black" /> Sắp về (Pre-order)</label>
            </div>

            {!editingProduct && (
              <div className="pt-3 border-t border-neutral-200 space-y-2">
                <div className="font-semibold text-black">Biến thể SKU mặc định</div>
                <input required placeholder="Mã SKU * (VD: SV151-TEST-01)" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
                <div className="grid grid-cols-3 gap-2">
                  <select value={prodForm.language} onChange={(e) => setProdForm({ ...prodForm, language: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                    <option value="EN">EN</option><option value="JP">JP</option><option value="CN">CN</option><option value="KR">KR</option><option value="NA">NA</option>
                  </select>
                  <select value={prodForm.finish} onChange={(e) => setProdForm({ ...prodForm, finish: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                    <option value="NORMAL">Thường</option><option value="HOLO">Holo</option><option value="FULL_ART">Full Art</option><option value="ALT_ART">Alt Art</option><option value="SEALED">Nguyên seal</option><option value="NA">Không áp dụng</option>
                  </select>
                  <select value={prodForm.cardCondition} onChange={(e) => setProdForm({ ...prodForm, cardCondition: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                    <option value="NM">NM</option><option value="LP">LP</option><option value="MP">MP</option><option value="SEALED">Nguyên seal</option><option value="GRADED">Đã chấm điểm</option><option value="NEW">Mới</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={1000} required placeholder="Giá bán (VNĐ)" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
                  <input type="number" min={0} required placeholder="Tồn kho" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProdModalOpen(false)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">{editingProduct ? "Lưu thay đổi" : "Tạo sản phẩm"}</button>
            </div>
          </form>
        </div>
      )}

      {/* Edit SKU Modal (Warehouse can restock; Admin can edit price + stock + delete) */}
      {editSku && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={saveSkuEdit} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">
                {warehouseOnly ? "Nhập / kiểm kê tồn kho" : "Cập nhật SKU"} — {editSku.variant.sku}
              </h3>
              <button type="button" onClick={() => setEditSku(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-neutral-500">{editSku.product.name} · {editSku.variant.summaryLabel}</p>
            {!warehouseOnly && (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-neutral-600">Giá bán (VNĐ)</span>
                  <input type="number" min={1000} required value={skuForm.price} onChange={(e) => setSkuForm({ ...skuForm, price: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300" />
                </label>
                <label className="space-y-1">
                  <span className="text-neutral-600">Giá gốc (VNĐ)</span>
                  <input type="number" min={0} value={skuForm.originalPrice} onChange={(e) => setSkuForm({ ...skuForm, originalPrice: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300" />
                </label>
              </div>
            )}
            <label className="block space-y-1">
              <span className="text-neutral-600">Tồn kho khả dụng (hiện đang giữ chỗ: {editSku.variant.reservedStock})</span>
              <input type="number" min={0} required value={skuForm.availableStock} onChange={(e) => setSkuForm({ ...skuForm, availableStock: Number(e.target.value) })} className="w-full px-3 py-2 border border-neutral-300" />
            </label>
            <input placeholder="Lý do điều chỉnh kho (lưu vào Nhật ký kho)" value={skuForm.note} onChange={(e) => setSkuForm({ ...skuForm, note: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            {!warehouseOnly && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={skuForm.active} onChange={(e) => setSkuForm({ ...skuForm, active: e.target.checked })} className="accent-black" />
                Đang kinh doanh
              </label>
            )}
            <div className="flex items-center justify-between pt-2">
              {!warehouseOnly ? (
                <button type="button" onClick={() => deleteSku(editSku.variant)} className="px-3 py-2 border border-red-300 text-red-700 hover:border-red-600 cursor-pointer">
                  Xóa / Ẩn SKU
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => setEditSku(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Đóng</button>
                <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Lưu</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Add SKU Modal */}
      {addSkuProduct && !warehouseOnly && (
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form onSubmit={saveNewSku} className="animate-modal-in bg-white border border-neutral-200 max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-black">Thêm SKU — {addSkuProduct.name}</h3>
              <button type="button" onClick={() => setAddSkuProduct(null)} className="text-neutral-400 hover:text-black cursor-pointer" aria-label="Đóng"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Mã SKU mới *" value={newSkuForm.sku} onChange={(e) => setNewSkuForm({ ...newSkuForm, sku: e.target.value })} className="w-full px-3 py-2 border border-neutral-300" />
            <div className="grid grid-cols-3 gap-2">
              <select value={newSkuForm.language} onChange={(e) => setNewSkuForm({ ...newSkuForm, language: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                <option value="EN">EN</option><option value="JP">JP</option><option value="CN">CN</option><option value="KR">KR</option><option value="NA">NA</option>
              </select>
              <select value={newSkuForm.finish} onChange={(e) => setNewSkuForm({ ...newSkuForm, finish: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                <option value="NORMAL">Thường</option><option value="HOLO">Holo</option><option value="FULL_ART">Full Art</option><option value="ALT_ART">Alt Art</option><option value="SEALED">Nguyên seal</option><option value="NA">Không áp dụng</option>
              </select>
              <select value={newSkuForm.cardCondition} onChange={(e) => setNewSkuForm({ ...newSkuForm, cardCondition: e.target.value })} className="px-2 py-2 border border-neutral-300 bg-white">
                <option value="NM">NM</option><option value="LP">LP</option><option value="MP">MP</option><option value="SEALED">Nguyên seal</option><option value="GRADED">Đã chấm điểm</option><option value="NEW">Mới</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input placeholder="Hãng grade (PSA)" value={newSkuForm.gradingCompany} onChange={(e) => setNewSkuForm({ ...newSkuForm, gradingCompany: e.target.value })} className="px-2 py-2 border border-neutral-300" />
              <input placeholder="Điểm (10)" value={newSkuForm.gradeScore} onChange={(e) => setNewSkuForm({ ...newSkuForm, gradeScore: e.target.value })} className="px-2 py-2 border border-neutral-300" />
              <input placeholder="Mã Cert" value={newSkuForm.certNumber} onChange={(e) => setNewSkuForm({ ...newSkuForm, certNumber: e.target.value })} className="px-2 py-2 border border-neutral-300" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={1000} required placeholder="Giá bán" value={newSkuForm.price} onChange={(e) => setNewSkuForm({ ...newSkuForm, price: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
              <input type="number" min={0} required placeholder="Tồn kho ban đầu" value={newSkuForm.stock} onChange={(e) => setNewSkuForm({ ...newSkuForm, stock: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddSkuProduct(null)} className="px-4 py-2 border border-neutral-300 cursor-pointer">Hủy</button>
              <button className="px-4 py-2 bg-black text-white font-medium cursor-pointer">Thêm SKU</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
