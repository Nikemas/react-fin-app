import React, { useState, useEffect, useMemo } from "react";
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#4F46E5", "#06B6D4", "#F97316", "#EF4444", "#10B981", "#8B5CF6"];

export default function FinSightApp({ language = 'ru' }) {
  const t = (ru, en) => (language === 'ru' ? ru : en);
  const currency = new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : 'en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

  const [transactions, setTransactions] = useState(() => {
    try {
      const raw = localStorage.getItem("finsight:transactions");
      return raw ? JSON.parse(raw) : sampleTransactions();
    } catch (e) {
      return sampleTransactions();
    }
  });

  const [form, setForm] = useState({ date: todayISO(), type: "expense", category: "Food", amount: "", note: "" });
  const [query, setQuery] = useState("");
  const [activeRange, setActiveRange] = useState("30");
  const [showOnly, setShowOnly] = useState("all");

  useEffect(() => {
    localStorage.setItem("finsight:transactions", JSON.stringify(transactions));
  }, [transactions]);

  const addTransaction = (e) => {
    e?.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.date || !form.category || !amount || !form.type) return alert(t("Заполни дату, категорию и сумму", "Fill date, category and amount"));
    const newTx = { id: Date.now().toString(), date: form.date, type: form.type, category: form.category, amount: Math.round(amount * 100) / 100, note: form.note };
    setTransactions((s) => [newTx, ...s]);
    setForm({ ...form, amount: "", note: "" });
  };

  const removeTx = (id) => {
    if (!confirm(t("Удалить эту транзакцию?", "Delete this transaction?"))) return;
    setTransactions((s) => s.filter((t) => t.id !== id));
  };

  const filtered = useMemo(() => {
    const since = rangeToDate(activeRange);
    return transactions.filter((t) => {
      if (showOnly !== "all" && t.type !== showOnly) return false;
      if (query && !(`${t.category} ${t.note} ${t.amount}`).toLowerCase().includes(query.toLowerCase())) return false;
      if (since && new Date(t.date) < since) return false;
      return true;
    });
  }, [transactions, activeRange, showOnly, query]);

  const summary = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of filtered) {
      if (t.type === "income") income += t.amount;
      else expense += t.amount;
    }
    return { income: round2(income), expense: round2(expense), balance: round2(income - expense) };
  }, [filtered]);

  const byCategory = useMemo(() => {
    const map = new Map();
    for (const t of filtered) {
      const key = `${t.type}:${t.category}`;
      map.set(key, (map.get(key) || 0) + t.amount);
    }
    return Array.from(map.entries()).map(([k, v]) => {
      const [type, category] = k.split(":");
      return { type, category, amount: round2(v) };
    });
  }, [filtered]);

  const timeseries = useMemo(() => {
    const map = {};
    for (const t of filtered) {
      const d = t.date;
      if (!map[d]) map[d] = 0;
      map[d] += (t.type === "income" ? t.amount : -t.amount);
    }
    const arr = Object.keys(map).sort().map((d) => ({ date: d, value: round2(map[d]) }));
    return arr;
  }, [filtered]);

  const exportCSV = () => {
    const header = ["id", "date", "type", "category", "amount", "note"];
    const rows = transactions.map((t) => header.map((h) => escapeCSV(String(t[h] ?? ""))).join(","));
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finsight_export_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 md:p-12 transition-colors duration-300">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-gray-50 transition-colors duration-300">FinSight</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 transition-colors duration-300">{t("Анализируй расходы и доходы быстро — стильный дашборд, фильтры и экспорт.", "Analyze expenses and income fast — stylish dashboard, filters and export.")}</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={exportCSV} className="px-4 py-2 bg-indigo-600 text-white rounded-lg shadow-sm hover:bg-indigo-700">{t("Экспорт CSV", "Export CSV")}</button>
            <button onClick={() => { setTransactions(sampleTransactions()); }} className="px-3 py-2 border rounded-lg">{t("Сброс тестовых данных", "Reset sample data")}</button>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="bg-white dark:bg-gray-800 dark:text-gray-50 p-4 rounded-2xl shadow-sm transition-colors duration-300">
            <form onSubmit={addTransaction} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="p-2 border rounded bg-white dark:bg-gray-900 transition-colors duration-300" />
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="p-2 border rounded bg-white dark:bg-gray-900 transition-colors duration-300">
                  <option value="expense">{t("Расход", "Expense")}</option>
                  <option value="income">{t("Доход", "Income")}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input placeholder={t("Категория (например Food)", "Category (e.g. Food)")} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="p-2 border rounded bg-white dark:bg-gray-900 transition-colors duration-300" />
                <input placeholder={t("Сумма", "Amount")} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="p-2 border rounded bg-white dark:bg-gray-900 transition-colors duration-300" />
              </div>

              <input placeholder={t("Заметка", "Note")} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="p-2 border rounded w-full bg-white dark:bg-gray-900 transition-colors duration-300" />

              <div className="flex gap-2">
                <button className="px-4 py-2 bg-emerald-500 text-white rounded shadow-sm">{t("Добавить", "Add")}</button>
                <button type="button" onClick={() => { setForm({ date: todayISO(), type: "expense", category: "Food", amount: "", note: "" }); }} className="px-3 py-2 border rounded">{t("Очистить", "Clear")}</button>
              </div>

              <div className="mt-4">
                <label className="text-sm text-gray-600 dark:text-gray-400 transition-colors duration-300">{t("Поиск / фильтр", "Search / filter")}</label>
                <input placeholder={t("По категории, заметке или сумме", "By category, note or amount")} value={query} onChange={(e) => setQuery(e.target.value)} className="w-full mt-1 p-2 border rounded bg-white dark:bg-gray-900 transition-colors duration-300" />
              </div>

              <div className="flex gap-2 mt-3">
                <div className="flex gap-1 items-center">
                  <label className="text-sm dark:text-gray-400 transition-colors duration-300">{t("Период:", "Range:")}</label>
                  <select value={activeRange} onChange={(e) => setActiveRange(e.target.value)} className="p-1 border rounded ml-2 bg-white dark:bg-gray-900 transition-colors duration-300">
                    <option value="7">{t("7 дней", "7 days")}</option>
                    <option value="30">{t("30 дней", "30 days")}</option>
                    <option value="90">{t("90 дней", "90 days")}</option>
                    <option value="365">{t("1 год", "1 year")}</option>
                    <option value="all">{t("Все", "All")}</option>
                  </select>
                </div>
                <div className="flex gap-1 items-center ml-auto">
                  <select value={showOnly} onChange={(e) => setShowOnly(e.target.value)} className="p-1 border rounded bg-white dark:bg-gray-900 transition-colors duration-300">
                    <option value="all">{t("Все", "All")}</option>
                    <option value="income">{t("Только доход", "Income only")}</option>
                    <option value="expense">{t("Только расход", "Expense only")}</option>
                  </select>
                </div>
              </div>
            </form>

            <div className="mt-6 text-sm text-gray-600 dark:text-gray-300 transition-colors duration-300">
              <div>{t("Доход:", "Income:")} <span className="font-medium">{currency.format(summary.income)}</span></div>
              <div>{t("Расход:", "Expense:")} <span className="font-medium">{currency.format(summary.expense)}</span></div>
              <div>{t("Баланс:", "Balance:")} <span className={`font-semibold ${summary.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>{currency.format(summary.balance)}</span></div>
            </div>
          </section>

          <section className="lg:col-span-2 bg-white dark:bg-gray-800 dark:text-gray-50 p-4 rounded-2xl shadow-sm transition-colors duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="h-56">
                <h3 className="text-sm font-medium mb-2">{t("Распределение по категориям", "By category")}</h3>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byCategory} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={80} label>
                      {byCategory.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => currency.format(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="h-56">
                <h3 className="text-sm font-medium mb-2">{t("Динамика баланса", "Balance dynamics")}</h3>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeseries}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip formatter={(v) => currency.format(v)} />
                    <Line type="monotone" dataKey="value" stroke="#4F46E5" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-medium mb-2">{t("Транзакции", "Transactions")} ({filtered.length})</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm transition-colors duration-300">
                  <thead className="text-left text-gray-500 dark:text-gray-400 transition-colors duration-300">
                    <tr>
                      <th className="py-2">{t("Дата", "Date")}</th>
                      <th>{t("Тип", "Type")}</th>
                      <th>{t("Категория", "Category")}</th>
                      <th>{t("Заметка", "Note")}</th>
                      <th className="text-right">{t("Сумма", "Amount")}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((tx) => (
                      <tr key={tx.id} className="border-t">
                        <td className="py-2">{tx.date}</td>
                        <td className="capitalize">{tx.type}</td>
                        <td>{tx.category}</td>
                        <td>{tx.note}</td>
                        <td className={`text-right font-medium ${tx.type === 'expense' ? 'text-red-600' : 'text-green-600'}`}>{currency.format(tx.amount)}</td>
                        <td className="text-right"><button onClick={() => removeTx(tx.id)} className="text-xs text-red-500">{t("Удалить", "Delete")}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </section>
        </main>

        <footer className="mt-8 text-center text-xs text-gray-400 dark:text-gray-500 transition-colors duration-300">FinSight • {t("Быстро, красиво, честно — улучшай финансы шаг за шагом.", "Fast, beautiful, honest — improve your finances step by step.")}</footer>
      </div>
    </div>
  );
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function round2(n) { return Math.round(n * 100) / 100; }
function escapeCSV(s) { return `"${s.replace(/"/g, '""')}"`; }

function rangeToDate(range) {
  if (!range || range === 'all') return null;
  const days = parseInt(range, 10);
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function sampleTransactions() {
  const today = new Date();
  const dd = (n) => new Date(today.getTime() - n * 24 * 60 * 60 * 1000).toISOString().slice(0,10);
  return [
    { id: '1', date: dd(1), type: 'expense', category: 'Food', amount: 12, note: 'Lunch' },
    { id: '2', date: dd(2), type: 'income', category: 'Salary', amount: 1200, note: 'Salary' },
    { id: '3', date: dd(3), type: 'expense', category: 'Transport', amount: 3, note: 'Bus' },
    { id: '4', date: dd(4), type: 'expense', category: 'Subscriptions', amount: 8, note: 'Subscription' },
    { id: '5', date: dd(10), type: 'expense', category: 'Groceries', amount: 45, note: 'Groceries' },
    { id: '6', date: dd(15), type: 'income', category: 'Freelance', amount: 240, note: 'Project' },
  ];
} 