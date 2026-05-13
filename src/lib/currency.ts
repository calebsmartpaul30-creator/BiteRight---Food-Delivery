export const formatPrice = (amount: number | null | undefined): string => {
  const val = amount || 0;
  return `₦${val.toLocaleString()}`;
};
