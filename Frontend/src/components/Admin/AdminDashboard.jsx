import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FaBook,
  FaChartLine,
  FaEdit,
  FaPlus,
  FaShoppingBag,
  FaTrash,
  FaUsers,
} from "react-icons/fa";
import toast from "react-hot-toast";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthProvider";
import { handleBookImageError } from "../../utils/bookCover";

const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const STATUS_BADGES = {
  pending: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  processing: "bg-stone-100 text-stone-700 dark:bg-stone-700 dark:text-stone-200",
  shipped: "bg-clay-50 text-clay-600 dark:bg-clay-500/20 dark:text-clay-400",
  delivered: "bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400",
  cancelled: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

const MONTH_NAMES = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const EMPTY_BOOK_FORM = {
  name: "",
  author: "",
  title: "",
  description: "",
  category: "",
  price: "14.99",
  stock: "25",
  isbn: "",
  publisher: "",
  pages: "",
  image: "",
};

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="surface-card p-6 flex items-center gap-4">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${accent}`}>
      <Icon className="w-4 h-4" />
    </div>
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
        {label}
      </p>
      <p className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8] mt-0.5 tabular-nums">
        {value}
      </p>
    </div>
  </div>
);

const AdminDashboard = () => {
  const { socket } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    books: 0,
    users: 0,
    orders: 0,
    revenue: [],
  });
  const [books, setBooks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [bookSearch, setBookSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");

  // Book modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);
  const [savingBook, setSavingBook] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const loadAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const [
        bookCountRes,
        userCountRes,
        orderCountRes,
        revenueRes,
        booksRes,
        ordersRes,
        usersRes,
      ] = await Promise.all([
        apiClient.get("/book/count"),
        apiClient.get("/user/count"),
        apiClient.get("/order/count"),
        apiClient.get("/order/revenue"),
        apiClient.get("/book"),
        apiClient.get("/order/all"),
        apiClient.get("/user/recent"),
      ]);

      setStats({
        books: bookCountRes.data?.count || 0,
        users: userCountRes.data?.count || 0,
        orders: orderCountRes.data?.count || 0,
        revenue: Array.isArray(revenueRes.data) ? revenueRes.data : [],
      });
      setBooks(Array.isArray(booksRes.data) ? booksRes.data : []);
      setOrders(Array.isArray(ordersRes.data?.orders) ? ordersRes.data.orders : []);
      setRecentUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
    } catch (error) {
      console.error("Failed to load admin data:", error);
      toast.error(error.response?.data?.message || "Failed to load admin dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // Real-time Socket.IO updates for incoming orders and status changes
  useEffect(() => {
    if (!socket) return undefined;

    const handleOrderCreated = ({ order }) => {
      if (!order?._id) return;
      setOrders((prev) => [order, ...prev.filter((o) => o._id !== order._id)]);
      setStats((prev) => ({ ...prev, orders: prev.orders + 1 }));
      toast.success(`New order received (#${String(order._id).slice(-6)})`);
    };

    const handleStatusUpdated = ({ orderId, status, order }) => {
      if (!orderId) return;
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? order || { ...o, status } : o))
      );
    };

    socket.on("order:created", handleOrderCreated);
    socket.on("order:statusUpdated", handleStatusUpdated);

    return () => {
      socket.off("order:created", handleOrderCreated);
      socket.off("order:statusUpdated", handleStatusUpdated);
    };
  }, [socket]);

  const totalRevenue = useMemo(
    () => stats.revenue.reduce((sum, entry) => sum + Number(entry.amount || 0), 0),
    [stats.revenue]
  );

  const maxMonthlyRevenue = useMemo(
    () => Math.max(1, ...stats.revenue.map((entry) => Number(entry.amount || 0))),
    [stats.revenue]
  );

  const filteredBooks = useMemo(() => {
    const query = bookSearch.trim().toLowerCase();
    if (!query) return books;
    return books.filter(
      (b) =>
        b.name?.toLowerCase().includes(query) ||
        b.author?.toLowerCase().includes(query) ||
        b.isbn?.toLowerCase().includes(query) ||
        b.category?.toLowerCase().includes(query) ||
        b.title?.toLowerCase().includes(query)
    );
  }, [books, bookSearch]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "all") return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const openCreateModal = () => {
    setEditingBook(null);
    setBookForm(EMPTY_BOOK_FORM);
    setModalOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setBookForm({
      name: book.name || "",
      author: book.author || "",
      title: book.title || "",
      description: book.description || "",
      category: book.category || "",
      price: String(book.price ?? 14.99),
      stock: String(book.stock ?? 25),
      isbn: book.isbn || "",
      publisher: book.publisher || "",
      pages: book.pages ? String(book.pages) : "",
      image: book.image || "",
    });
    setModalOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    try {
      setSavingBook(true);
      const payload = {
        name: bookForm.name.trim(),
        author: bookForm.author.trim() || "Unknown Author",
        title: bookForm.title.trim(),
        description: bookForm.description.trim(),
        category: bookForm.category.trim(),
        price: Number(bookForm.price),
        stock: Number(bookForm.stock),
        isbn: bookForm.isbn.trim(),
        publisher: bookForm.publisher.trim(),
        pages: bookForm.pages ? Number(bookForm.pages) : null,
        image: bookForm.image.trim(),
      };

      if (editingBook) {
        const { data } = await apiClient.put(`/book/${editingBook._id}`, payload);
        if (data?.book) {
          setBooks((prev) =>
            prev.map((b) => (b._id === editingBook._id ? data.book : b))
          );
        }
        toast.success("Book updated");
      } else {
        const { data } = await apiClient.post("/book", payload);
        if (data?.book) {
          setBooks((prev) => [data.book, ...prev]);
          setStats((prev) => ({ ...prev, books: prev.books + 1 }));
        }
        toast.success("Book created");
      }
      setModalOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save book");
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (book) => {
    if (!window.confirm(`Delete "${book.name}" from the catalog?`)) return;
    try {
      await apiClient.delete(`/book/${book._id}`);
      setBooks((prev) => prev.filter((b) => b._id !== book._id));
      setStats((prev) => ({ ...prev, books: Math.max(0, prev.books - 1) }));
      toast.success("Book deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete book");
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingOrderId(orderId);
      const { data } = await apiClient.patch(`/order/${orderId}/status`, {
        status: newStatus,
      });
      if (data?.order) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? data.order : o))
        );
      }
      toast.success(`Order updated to ${newStatus}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update order status");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "books", label: `Books (${books.length})` },
    { id: "orders", label: `Orders (${orders.length})` },
    { id: "users", label: `Users (${recentUsers.length})` },
  ];

  return (
    <div className="min-h-screen bg-paper dark:bg-espresso pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line dark:border-line-dark">
          <div>
            <p className="eyebrow mb-2">Store Management</p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink dark:text-[#F4EFE8]">
              Admin Console
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Manage your catalog, fulfill orders in real time, and track store performance.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={loadAdminData} className="btn-secondary !py-2.5 !px-5">
              Refresh
            </button>
            <button type="button" onClick={openCreateModal} className="btn-accent !py-2.5 !px-5">
              <FaPlus className="w-3 h-3" />
              <span>Add Book</span>
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-1.5 bg-parchment/70 dark:bg-umber p-1.5 rounded-full border border-line dark:border-line-dark w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-ink text-paper dark:bg-[#F4EFE8] dark:text-espresso"
                  : "text-stone-600 dark:text-stone-300 hover:text-ink dark:hover:text-[#F4EFE8]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-parchment/80 dark:bg-umber animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    icon={FaChartLine}
                    label="Total Revenue"
                    value={`$${totalRevenue.toFixed(2)}`}
                    accent="bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400"
                  />
                  <StatCard
                    icon={FaShoppingBag}
                    label="Total Orders"
                    value={stats.orders}
                    accent="bg-clay-50 text-clay-600 dark:bg-clay-500/20 dark:text-clay-400"
                  />
                  <StatCard
                    icon={FaBook}
                    label="Catalog Titles"
                    value={stats.books}
                    accent="bg-parchment text-ink dark:bg-umber-soft dark:text-[#F4EFE8]"
                  />
                  <StatCard
                    icon={FaUsers}
                    label="Registered Users"
                    value={stats.users}
                    accent="bg-stone-100 text-stone-700 dark:bg-stone-700 dark:text-stone-200"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Monthly Revenue */}
                  <div className="surface-card p-6 sm:p-7">
                    <h2 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8] mb-5">
                      Monthly Revenue
                    </h2>
                    {stats.revenue.length === 0 ? (
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        No revenue data yet.
                      </p>
                    ) : (
                      <div className="space-y-3.5">
                        {stats.revenue.map((entry, idx) => {
                          const monthIdx = entry._id?.month || 0;
                          const amt = Number(entry.amount || 0);
                          const pct = Math.max(4, Math.round((amt / maxMonthlyRevenue) * 100));
                          return (
                            <div key={`${monthIdx}-${idx}`} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                                <span>{MONTH_NAMES[monthIdx] || `Month ${monthIdx}`}</span>
                                <span>${amt.toFixed(2)}</span>
                              </div>
                              <div className="h-2 rounded-full bg-parchment dark:bg-umber-soft overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-clay-500 dark:bg-clay-400"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Recent Orders */}
                  <div className="surface-card p-6 sm:p-7">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
                        Recent Orders
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("orders")}
                        className="text-xs font-semibold text-clay-600 dark:text-clay-400 hover:underline"
                      >
                        Manage all →
                      </button>
                    </div>
                    {orders.length === 0 ? (
                      <p className="text-sm text-stone-500 dark:text-stone-400">
                        No orders yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-line dark:divide-line-dark">
                        {orders.slice(0, 5).map((order) => (
                          <div
                            key={order._id}
                            className="py-3 flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/orders/${order._id}`}
                                className="font-medium text-ink dark:text-[#F4EFE8] hover:text-clay-600 dark:hover:text-clay-400 truncate block"
                              >
                                #{String(order._id).slice(-6)} · {order.user?.fullname || "Customer"}
                              </Link>
                              <p className="text-xs text-stone-500 dark:text-stone-400">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-semibold text-ink dark:text-[#F4EFE8] tabular-nums">
                                ${Number(order.totalAmount || 0).toFixed(2)}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                  STATUS_BADGES[order.status] || ""
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Books Tab */}
            {activeTab === "books" && (
              <div className="surface-card overflow-hidden">
                <div className="p-4 border-b border-line dark:border-line-dark flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="search"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="Search catalog..."
                    className="input-editorial !rounded-full !py-2 sm:w-72"
                  />
                  <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    {filteredBooks.length} {filteredBooks.length === 1 ? "book" : "books"}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-parchment/60 dark:bg-umber-soft text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      <tr>
                        <th className="px-5 py-3">Book</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Price</th>
                        <th className="px-5 py-3">Stock</th>
                        <th className="px-5 py-3">Reviews</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line dark:divide-line-dark">
                      {filteredBooks.map((book) => {
                        const stockCount = Number(book.stock ?? 0);
                        return (
                        <tr key={book._id} className="hover:bg-parchment/35 dark:hover:bg-umber-soft/50 transition-colors">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3 min-w-[220px]">
                              <img
                                src={book.image}
                                alt={book.name}
                                onError={handleBookImageError}
                                className="w-10 h-14 object-cover rounded-lg border border-line dark:border-line-dark shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-ink dark:text-[#F4EFE8] truncate">
                                  {book.name}
                                </p>
                                <p className="text-xs text-stone-500 dark:text-stone-400 truncate max-w-xs">
                                  {book.author ? `${book.author}` : book.title}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-stone-600 dark:text-stone-300">
                            {book.category}
                          </td>
                          <td className="px-5 py-3 font-semibold text-ink dark:text-[#F4EFE8] tabular-nums">
                            ${Number(book.price).toFixed(2)}
                          </td>
                          <td className="px-5 py-3 tabular-nums">
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                stockCount <= 0
                                  ? "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400"
                                  : stockCount <= 5
                                  ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                                  : "bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400"
                              }`}
                            >
                              {stockCount}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-stone-500 dark:text-stone-400 tabular-nums">
                            {Array.isArray(book.reviews) ? book.reviews.length : 0}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditModal(book)}
                              aria-label={`Edit ${book.name}`}
                              className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-parchment dark:hover:bg-umber-soft mr-1"
                            >
                              <FaEdit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBook(book)}
                              aria-label={`Delete ${book.name}`}
                              className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
                            >
                              <FaTrash className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === "orders" && (
              <div className="surface-card overflow-hidden">
                <div className="p-4 border-b border-line dark:border-line-dark flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {["all", ...ORDER_STATUSES].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderFilter(status)}
                        className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors border ${
                          orderFilter === status
                            ? "bg-ink text-paper border-ink dark:bg-[#F4EFE8] dark:text-espresso dark:border-[#F4EFE8]"
                            : "border-line dark:border-[#38322C] text-stone-600 dark:text-stone-300 hover:border-ink"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-sage-600 dark:text-sage-400 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage-500 dark:bg-sage-400" />
                    Live updates active
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-parchment/60 dark:bg-umber-soft text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      <tr>
                        <th className="px-5 py-3">Order</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Items</th>
                        <th className="px-5 py-3">Total</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line dark:divide-line-dark">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-stone-500 dark:text-stone-400">
                            No orders match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <tr key={order._id} className="hover:bg-parchment/35 dark:hover:bg-umber-soft/50 transition-colors">
                            <td className="px-5 py-3 font-mono text-xs text-ink dark:text-[#F4EFE8]">
                              #{String(order._id).slice(-6)}
                              <div className="text-[11px] font-sans text-stone-400">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <p className="font-medium text-ink dark:text-[#F4EFE8]">
                                {order.user?.fullname || "Unknown"}
                              </p>
                              <p className="text-xs text-stone-500 dark:text-stone-400">
                                {order.user?.email || ""}
                              </p>
                            </td>
                            <td className="px-5 py-3 text-stone-600 dark:text-stone-300 tabular-nums">
                              {(order.books || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0)}
                            </td>
                            <td className="px-5 py-3 font-semibold text-ink dark:text-[#F4EFE8] tabular-nums">
                              ${Number(order.totalAmount || 0).toFixed(2)}
                            </td>
                            <td className="px-5 py-3">
                              <select
                                value={order.status}
                                disabled={updatingOrderId === order._id}
                                onChange={(e) => handleStatusChange(order._id, e.target.value)}
                                aria-label={`Status for order ${order._id}`}
                                className="input-editorial !w-auto !py-1.5 !px-3 !text-xs font-medium capitalize"
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <Link
                                to={`/orders/${order._id}`}
                                className="text-xs font-semibold text-clay-600 dark:text-clay-400 hover:underline"
                              >
                                View →
                              </Link>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === "users" && (
              <div className="surface-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-parchment/60 dark:bg-umber-soft text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      <tr>
                        <th className="px-5 py-3">Name</th>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line dark:divide-line-dark">
                      {recentUsers.map((u) => (
                        <tr key={u._id} className="hover:bg-parchment/35 dark:hover:bg-umber-soft/50 transition-colors">
                          <td className="px-5 py-3 font-medium text-ink dark:text-[#F4EFE8]">
                            {u.fullname}
                          </td>
                          <td className="px-5 py-3 text-stone-600 dark:text-stone-300">
                            {u.email}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                u.role === "admin"
                                  ? "bg-clay-50 text-clay-600 dark:bg-clay-500/20 dark:text-clay-400"
                                  : "bg-parchment text-stone-700 dark:bg-umber-soft dark:text-stone-300"
                              }`}
                            >
                              {u.role || "user"}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-stone-500 dark:text-stone-400">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingBook ? "Edit Book" : "Add Book"}
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/60 backdrop-blur-sm p-4"
        >
          <div className="surface-card shadow-lift dark:shadow-dark-lift w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8]">
              {editingBook ? "Edit Book" : "Add New Book"}
            </h2>
            <form onSubmit={handleSaveBook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Title / Name
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.name}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Author
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.author}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, author: e.target.value }))}
                    placeholder="e.g., Harper Lee"
                    className="input-editorial"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.category}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="Fiction, Classics, Sci-Fi..."
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={bookForm.price}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="input-editorial tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={bookForm.stock}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, stock: e.target.value }))}
                    className="input-editorial tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    ISBN
                  </label>
                  <input
                    type="text"
                    value={bookForm.isbn}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, isbn: e.target.value }))}
                    placeholder="978-0-..."
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Publisher
                  </label>
                  <input
                    type="text"
                    value={bookForm.publisher}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, publisher: e.target.value }))}
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                    Pages
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={bookForm.pages}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, pages: e.target.value }))}
                    className="input-editorial tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                  Short Summary
                </label>
                <input
                  type="text"
                  required
                  value={bookForm.title}
                  onChange={(e) => setBookForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="input-editorial"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                  Full Description (Optional)
                </label>
                <textarea
                  rows="3"
                  value={bookForm.description}
                  onChange={(e) => setBookForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="input-editorial resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                  Cover Image URL (http/https)
                </label>
                <input
                  type="url"
                  required
                  value={bookForm.image}
                  onChange={(e) => setBookForm((prev) => ({ ...prev, image: e.target.value }))}
                  placeholder="https://example.com/cover.jpg"
                  className="input-editorial"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary !py-2.5 !px-5">
                  Cancel
                </button>
                <button type="submit" disabled={savingBook} className="btn-accent !py-2.5 !px-6">
                  {savingBook ? "Saving..." : editingBook ? "Save Changes" : "Create Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
