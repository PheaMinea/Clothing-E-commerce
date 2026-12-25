import React, { useCallback, useState, useEffect } from 'react';
import { productsAPI, resolveMediaUrl } from '../services/api';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ProductForm from './ProductForm';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  ListBulletIcon,
  PencilSquareIcon,
  TrashIcon,
  TagIcon
} from '@heroicons/react/24/outline';

const Products = () => {
  const { id } = useParams();
  const location = useLocation();
  // The static /products/new route has no :id param, so mark it explicitly.
  const productId = id || (location.pathname === '/products/new' ? 'new' : null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showTestProducts, setShowTestProducts] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'table'
  const [categories, setCategories] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await productsAPI.getAll(showTestProducts);
      setProducts(response.data);
      
      const uniqueCats = ['all', ...new Set(response.data.map(p => p.category).filter(Boolean))];
      setCategories(uniqueCats);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products from database');
    } finally {
      setLoading(false);
    }
  }, [showTestProducts]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    setSearchTerm(searchParams.get('search') || '');
  }, [searchParams]);

  const handleDelete = async (id, name) => {
    try {
      await productsAPI.delete(id);
      toast.success(`Product "${name}" deleted successfully`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error('Failed to delete product');
    }
  };

  const filteredProducts = products.filter(product => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = (product.name || '').toLowerCase().includes(term) ||
                          (product.description || '').toLowerCase().includes(term) ||
                          (product.category || '').toLowerCase().includes(term);
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  return (
    <div className="space-y-8">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Product Catalog
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Manage inventory, clothing variants, pricing, and stock levels ({filteredProducts.length} items){loading ? ' · Refreshing catalog…' : ''}.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/products/new"
            className="button-primary"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Create Product</span>
          </Link>
        </div>
      </div>

      {/* Filter, Search & View Toggle Bar */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <MagnifyingGlassIcon className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search products by title, category, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>

          {/* Controls: Test products toggle & Grid/Table toggle */}
          <div className="flex items-center space-x-4">
            
            {/* Test Products Toggle */}
            <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-slate-300 select-none">
              <input
                type="checkbox"
                checked={showTestProducts}
                onChange={(e) => setShowTestProducts(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-950"
              />
              <span>Include Test Products ($0.01)</span>
            </label>

            {/* Grid / Table View Switcher */}
            <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Grid View"
              >
                <Squares2X2Icon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Table View"
              >
                <ListBulletIcon className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product List Content */}
      {filteredProducts.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800/80">
          <TagIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Products Found</h3>
          <p className="text-xs text-slate-400 mb-6">
            Try adjusting your search criteria or add a new product to your inventory.
          </p>
          <Link
            to="/products/new"
            className="button-primary"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Add New Product</span>
          </Link>
        </div>
      ) : viewMode === 'grid' ? (
        
        /* Grid Cards View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((p) => {
            const colors = Array.isArray(p.colors) ? p.colors : [];
            const sizes = Array.isArray(p.sizes) ? p.sizes : [];
            const isDiscounted = p.discount_percent > 0;

            return (
              <div key={p.id} className="glass-card rounded-2xl overflow-hidden border border-slate-800/80 flex flex-col justify-between group">
                <div>
                  {/* Product Image preview */}
                  <div className="relative h-48 w-full bg-slate-900 overflow-hidden">
                    {p.image_url ? (
                      <img
                        src={resolveMediaUrl(p.image_url)}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=500';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600">
                        <TagIcon className="w-12 h-12" />
                      </div>
                    )}

                    {/* Badges */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-950/80 backdrop-blur-md text-slate-200 border border-white/10">
                        {p.category || 'General'}
                      </span>
                      {isDiscounted && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-500 text-white shadow-md shadow-rose-500/30">
                          -{p.discount_percent}% OFF
                        </span>
                      )}
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                        p.stock_quantity > 10
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : p.stock_quantity > 0
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}>
                        {p.stock_quantity > 0 ? `${p.stock_quantity} in stock` : 'Out of Stock'}
                      </span>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-5 space-y-3">
                    <h3 className="text-sm font-bold text-white truncate" title={p.name}>
                      {p.name}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {p.description || 'No description provided.'}
                    </p>

                    {/* Price Block */}
                    <div className="flex items-baseline space-x-2 pt-1">
                      <span className="text-lg font-extrabold text-white">
                        {formatCurrency(p.final_price || p.regular_price)}
                      </span>
                      {isDiscounted && (
                        <span className="text-xs text-slate-500 line-through">
                          {formatCurrency(p.regular_price)}
                        </span>
                      )}
                    </div>

                    {/* Variants: Colors & Sizes chips */}
                    {(colors.length > 0 || sizes.length > 0) && (
                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5 text-[10px]">
                        {colors.slice(0, 3).map((c, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-md bg-slate-900 text-slate-300 border border-slate-800">
                            {c}
                          </span>
                        ))}
                        {sizes.slice(0, 3).map((s, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-md bg-indigo-950/40 text-indigo-300 border border-indigo-500/20 font-mono">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-4 bg-slate-900/60 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-mono">
                    ID: #{p.id}
                  </span>

                  <div className="flex items-center space-x-2">
                    <Link
                      to={`/products/${p.id}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
                      title="Edit Product"
                    >
                      <PencilSquareIcon className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete Product"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

      ) : (

        /* Table View */
        <div className="glass-panel rounded-2xl border border-slate-800/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Regular Price</th>
                  <th className="px-6 py-4">Discount</th>
                  <th className="px-6 py-4">Final Price</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 overflow-hidden flex-shrink-0 border border-slate-800">
                          {p.image_url ? (
                            <img src={resolveMediaUrl(p.image_url)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <TagIcon className="w-5 h-5 m-auto text-slate-600 mt-2.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate max-w-xs">{p.name}</p>
                          <p className="text-[10px] text-slate-500">ID: #{p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 capitalize text-slate-300">
                      {p.category || 'General'}
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {formatCurrency(p.regular_price)}
                    </td>
                    <td className="px-6 py-4">
                      {p.discount_percent > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          -{p.discount_percent}%
                        </span>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-bold text-emerald-400">
                      {formatCurrency(p.final_price || p.regular_price)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.stock_quantity > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {p.stock_quantity} units
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Link
                          to={`/products/${p.id}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
                        >
                          <PencilSquareIcon className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      )}

      {productId && <ProductForm productId={productId} onClose={() => navigate('/products')} onSaved={async () => { await fetchProducts(); navigate('/products'); }} />}
      {deleteTarget && <Modal title="Delete product?" onClose={() => setDeleteTarget(null)}><div className="delete-confirm-copy">Delete <strong>{deleteTarget.name}</strong>? This action cannot be undone.</div><div className="admin-modal-actions"><button type="button" className="button-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className="button-danger" onClick={() => handleDelete(deleteTarget.id, deleteTarget.name)}>Delete product</button></div></Modal>}
    </div>
  );
};

export default Products;
