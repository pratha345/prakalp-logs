export const istConvertor = (date) => {
  if (!date) return null;

  // Parse the date string and return ISO string
  const parsedDate = new Date(date);

  // Check if valid date
  if (isNaN(parsedDate.getTime())) {
    console.error('Invalid date:', date);
    return null;
  }

  return parsedDate.toISOString();
};