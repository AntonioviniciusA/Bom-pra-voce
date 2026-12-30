function dayAndMonth(date) {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
}

export function formatCampaignPeriod(start, end, fallback = 'Período a definir') {
  return start && end ? `De ${dayAndMonth(start)} a ${dayAndMonth(end)}` : fallback;
}
