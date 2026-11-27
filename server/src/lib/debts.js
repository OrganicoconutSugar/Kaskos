export function groupNets(members, bills, settlements) {
  const nets = Object.fromEntries(members.map((m) => [m.id, 0]));
  for (const b of bills.filter((b) => !b.deletedAt)) {
    nets[b.paidById] += b.total;
    for (const s of b.shares) nets[s.memberId] -= s.amount;
  }
  for (const s of settlements) {
    nets[s.fromMemberId] += s.amount;
    nets[s.toMemberId] -= s.amount;
  }
  return nets;
}
export function simplifyDebts(nets) {
  const creditors = [],
    debtors = [];
  for (const [id, n] of Object.entries(nets)) {
    if (n > 0) creditors.push({ id, amt: n });
    else if (n < 0) debtors.push({ id, amt: -n });
  }
  const cmp = (a, b) => b.amt - a.amt || a.id.localeCompare(b.id);
  creditors.sort(cmp);
  debtors.sort(cmp);
  const out = [];
  let i = 0,
    j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amt, creditors[j].amt);
    out.push({ from: debtors[i].id, to: creditors[j].id, amount });
    debtors[i].amt -= amount;
    creditors[j].amt -= amount;
    if (!debtors[i].amt) i++;
    if (!creditors[j].amt) j++;
  }
  return out;
}
