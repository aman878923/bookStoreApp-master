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
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300",
  delivered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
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
  title: "",
  category: "",
  price: "0",
  image: "",
};

const StatCard = ({ icon: Icon, label, value, accent }) => (
  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm flex items-center gap-4">
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${accent}`}>
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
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
      title: book.title || "",
      category: book.category || "",
      price: String(book.price ?? 0),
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
        title: bookForm.title.trim(),
        category: bookForm.category.trim(),
        price: Number(bookForm.price),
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Admin Dashboard
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Manage your catalog, fulfill orders in real time, and track store performance.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAdminData}
              className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-semibold shadow hover:opacity-95"
            >
              <FaPlus className="w-3.5 h-3.5" />
              <span>Add Book</span>
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-800 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse"
              />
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
                    accent="bg-gradient-to-br from-emerald-500 to-teal-600"
                  />
                  <StatCard
                    icon={FaShoppingBag}
                    label="Total Orders"
                    value={stats.orders}
                    accent="bg-gradient-to-br from-pink-500 to-rose-600"
                  />
                  <StatCard
                    icon={FaBook}
                    label="Books in Catalog"
                    value={stats.books}
                    accent="bg-gradient-to-br from-purple-500 to-indigo-600"
                  />
                  <StatCard
                    icon={FaUsers}
                    label="Registered Users"
                    value={stats.users}
                    accent="bg-gradient-to-br from-sky-500 to-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Monthly Revenue */}
                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                      Monthly Revenue
                    </h2>
                    {stats.revenue.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No revenue data yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {stats.revenue.map((entry, idx) => {
                          const monthIdx = entry._id?.month || 0;
                          const amt = Number(entry.amount || 0);
                          const pct = Math.max(4, Math.round((amt / maxMonthlyRevenue) * 100));
                          return (
                            <div key={`${monthIdx}-${idx}`} className="space-y-1">
                              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                                <span>{MONTH_NAMES[monthIdx] || `Month ${monthIdx}`}</span>
                                <span>${amt.toFixed(2)}</span>
                              </div>
                              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-pink-500 to-purple-600"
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
                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Recent Orders
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("orders")}
                        className="text-xs font-semibold text-pink-600 dark:text-pink-400 hover:underline"
                      >
                        Manage all →
                      </button>
                    </div>
                    {orders.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No orders yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-700">
                        {orders.slice(0, 5).map((order) => (
                          <div
                            key={order._id}
                            className="py-3 flex items-center justify-between gap-3 text-sm"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/orders/${order._id}`}
                                className="font-semibold text-slate-900 dark:text-white hover:text-pink-600 truncate block"
                              >
                                #{String(order._id).slice(-6)} · {order.user?.fullname || "Customer"}
                              </Link>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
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
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="search"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="Search catalog..."
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white w-full sm:w-72"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {filteredBooks.length} {filteredBooks.length === 1 ? "book" : "books"}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-700/60 text-xs uppercase text-slate-500 dark:text-slate-300">
                      <tr>
                        <th className="px-5 py-3">Book</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Price</th>
                        <th className="px-5 py-3">Reviews</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {filteredBooks.map((book) => (
                        <tr key={book._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3 min-w-[220px]">
                              <img
                                src={book.image}
                                alt={book.name}
                                onError={handleBookImageError}
                                className="w-10 h-14 object-cover rounded-lg shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white truncate">
                                  {book.name}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                                  {book.title}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                            {book.category}
                          </td>
                          <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                            {Number(book.price) === 0 ? "Free" : `$${Number(book.price).toFixed(2)}`}
                          </td>
                          <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                            {Array.isArray(book.reviews) ? book.reviews.length : 0}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditModal(book)}
                              aria-label={`Edit ${book.name}`}
                              className="p-2 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 mr-1"
                            >
                              <FaEdit />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBook(book)}
                              aria-label={`Delete ${book.name}`}
                              className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
                            >
                              <FaTrash />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === "orders" && (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {["all", ...ORDER_STATUSES].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderFilter(status)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                          orderFilter === status
                            ? "bg-pink-500 text-white"
                            : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Live updates enabled
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-700/60 text-xs uppercase text-slate-500 dark:text-slate-300">
                      <tr>
                        <th className="px-5 py-3">Order</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Items</th>
                        <th className="px-5 py-3">Total</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-slate-500 dark:text-slate-400">
                            No orders match this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => (
                          <tr key={order._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                            <td className="px-5 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                              #{String(order._id).slice(-6)}
                              <div className="text-[11px] font-sans text-slate-400">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <p className="font-medium text-slate-900 dark:text-white">
                                {order.user?.fullname || "Unknown"}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {order.user?.email || ""}
                              </p>
                            </td>
                            <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                              {(order.books || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0)}
                            </td>
                            <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                              ${Number(order.totalAmount || 0).toFixed(2)}
                            </td>
                            <td className="px-5 py-3">
                              <select
                                value={order.status}
                                disabled={updatingOrderId === order._id}
                                onChange={(e) => handleStatusChange(order._id, e.target.value)}
                                aria-label={`Status for order ${order._id}`}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-semibold capitalize disabled:opacity-50"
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
                                className="text-xs font-semibold text-pink-600 dark:text-pink-400 hover:underline"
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
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-700/60 text-xs uppercase text-slate-500 dark:text-slate-300">
                      <tr>
                        <th className="px-5 py-3">Name</th>
                        <th className="px-5 py-3">Email</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {recentUsers.map((u) => (
                        <tr key={u._id}>
                          <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                            {u.fullname}
                          </td>
                          <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                            {u.email}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                u.role === "admin"
                                  ? "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300"
                                  : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {u.role || "user"}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg p-6 space-y-5">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {editingBook ? "Edit Book" : "Add New Book"}
            </h2>
            <form onSubmit={handleSaveBook} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Title / Name
                </label>
                <input
                  type="text"
                  required
                  value={bookForm.name}
                  onChange={(e) => setBookForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.category}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="Fiction, Free, Sci-Fi..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={bookForm.price}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, price: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows="3"
                  required
                  value={bookForm.title}
                  onChange={(e) => setBookForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Cover Image URL (http/https)
                </label>
                <input
                  type="url"
                  required
                  value={bookForm.image}
                  onChange={(e) => setBookForm((prev) => ({ ...prev, image: e.target.value }))}
                  placeholder="https://example.com/cover.jpg"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBook}
                  className="px-6 py-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-semibold disabled:opacity-50"
                >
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
