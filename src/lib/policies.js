// Cedar's decision rule: any matching forbid wins, otherwise any permit allows,
// otherwise the request is denied. `mask` says which policies are switched on.
export const allows = (mask, kinds) => {
  let permit = false;
  for (let i = 0; i < kinds.length; i++) {
    if (!(mask & (1 << i))) continue;
    if (kinds[i] === 'forbid') return false;
    permit = true;
  }
  return permit;
};

export function analyse(kinds) {
  const total = 2 ** kinds.length;
  const decisions = Array.from({ length: total }, (_, mask) => allows(mask, kinds));
  // Banzhaf power: how often adding this one policy flips the decision.
  const power = kinds.map((_, i) => {
    let swings = 0;
    for (let mask = 0; mask < total; mask++) {
      if (!(mask & (1 << i)) && decisions[mask] !== decisions[mask | (1 << i)]) swings++;
    }
    return swings / (total / 2);
  });
  return { decisions, power, allowed: decisions.filter(Boolean).length, total };
}
