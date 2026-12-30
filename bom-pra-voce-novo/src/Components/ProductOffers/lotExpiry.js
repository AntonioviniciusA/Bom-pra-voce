export function lotExpiry(item) {
  if (item.noExpiry) return '';
  if (!item.expiresOn) return 'Validade a confirmar';
  const dates = [item.expiresOn, ...(item.otherExpiries || [])].filter(Boolean).sort();
  const label = dates.length > 1 ? 'Validades' : 'Validade';
  return label + ': ' + dates.map(date => date.split('-').reverse().join('/')).join(' · ');
}
