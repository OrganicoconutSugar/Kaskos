export const defaultCategories = [
  ['Makan', '🍜', '#F4512C'],
  ['Kos & Listrik', '🏠', '#6DB6D3'],
  ['Laundry', '🧺', '#D9EC5B'],
  ['Transport', '🛵', '#F8C531'],
  ['Kuliah', '📚', '#B9D12E'],
  ['Pulsa & Data', '📱', '#F8CDF8'],
  ['Nongkrong', '☕', '#E8A87C'],
  ['Lainnya', '🎲', '#8A8A8A'],
]
  .map(([name, icon, color], sortOrder) => ({ name, icon, color, sortOrder, type: 'EXPENSE' }))
  .concat(
    [
      ['Kiriman Ortu', '💌'],
      ['Gaji/Freelance', '💼'],
      ['Lainnya', '🎁'],
    ].map(([name, icon], i) => ({ name, icon, color: '#D9EC5B', sortOrder: i, type: 'INCOME' })),
  );
export const safeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  avatarColor: u.avatarColor,
  monthlyAllowance: u.monthlyAllowance,
  payday: u.payday,
});
