const invalid = (code) => {
  const e = new Error(code);
  e.status = 422;
  e.code = code;
  throw e;
};
export function allocateByWeights(total, weights) {
  if (!Number.isSafeInteger(total) || total < 0) invalid('INVALID_TOTAL');
  if (!weights.length || weights.some((w) => !Number.isSafeInteger(w) || w < 0))
    invalid('INVALID_WEIGHTS');
  const sum = weights.reduce((a, b) => a + BigInt(b), 0n);
  if (sum <= 0n) invalid('INVALID_WEIGHTS');
  const products = weights.map((w) => BigInt(total) * BigInt(w));
  const base = products.map((p) => Number(p / sum));
  const order = products
    .map((p, i) => ({ i, rem: p % sum }))
    .sort((a, b) => (a.rem === b.rem ? a.i - b.i : a.rem > b.rem ? -1 : 1));
  const remainder = total - base.reduce((a, b) => a + b, 0);
  for (let k = 0; k < remainder; k++) base[order[k].i]++;
  return base;
}
export function calculateShares(input) {
  let ids = [...input.participantIds];
  if (!ids.length || new Set(ids).size !== ids.length) invalid('INVALID_PARTICIPANTS');
  if (ids.includes(input.paidByMemberId))
    ids = [input.paidByMemberId, ...ids.filter((id) => id !== input.paidByMemberId)];
  let total = input.total,
    amounts;
  if (input.splitMode === 'ITEMIZED') {
    if (!input.items?.length) invalid('EMPTY_ITEMS');
    const subtotals = Object.fromEntries(ids.map((id) => [id, 0]));
    for (const item of input.items) {
      if (
        !Number.isInteger(item.price) ||
        item.price < 1 ||
        !Number.isInteger(item.qty) ||
        item.qty < 1 ||
        !item.assigneeIds?.length ||
        new Set(item.assigneeIds).size !== item.assigneeIds.length ||
        item.assigneeIds.some((id) => !ids.includes(id))
      )
        invalid('INVALID_ITEM');
      const itemIds = ids.filter((id) => item.assigneeIds.includes(id));
      const shares = allocateByWeights(
        item.price * item.qty,
        itemIds.map(() => 1),
      );
      itemIds.forEach((id, i) => (subtotals[id] += shares[i]));
    }
    const extra = input.extraAmount || 0;
    if (!Number.isSafeInteger(extra)) invalid('INVALID_TOTAL');
    const subtotal = Object.values(subtotals).reduce((a, b) => a + b, 0);
    total = subtotal + extra;
    if (total <= 0) invalid('INVALID_TOTAL');
    const extras = allocateByWeights(
      Math.abs(extra),
      ids.map((id) => subtotals[id]),
    );
    amounts = ids.map((id, i) => subtotals[id] + extras[i] * Math.sign(extra));
  } else {
    if (!Number.isInteger(total) || total < 1) invalid('INVALID_TOTAL');
    if (input.splitMode === 'EQUAL')
      amounts = allocateByWeights(
        total,
        ids.map(() => 1),
      );
    else if (input.splitMode === 'PERCENT') {
      const bps = ids.map((id) => input.percents?.[id]);
      if (
        bps.some((n) => !Number.isInteger(n) || n < 0) ||
        bps.reduce((a, b) => a + b, 0) !== 10000
      )
        invalid('PERCENT_MISMATCH');
      amounts = allocateByWeights(total, bps);
    } else if (input.splitMode === 'EXACT') {
      amounts = ids.map((id) => input.amounts?.[id]);
      if (
        amounts.some((n) => !Number.isInteger(n) || n < 0) ||
        amounts.reduce((a, b) => a + b, 0) !== total
      )
        invalid('SHARES_MISMATCH');
    } else invalid('INVALID_SPLIT_MODE');
  }
  if (total > 999999999 || amounts.some((n) => n < 0)) invalid('INVALID_TOTAL');
  return {
    total,
    shares: ids.map((memberId, i) => ({
      memberId,
      amount: amounts[i],
      ...(input.splitMode === 'PERCENT' ? { bps: input.percents[memberId] } : {}),
    })),
  };
}
