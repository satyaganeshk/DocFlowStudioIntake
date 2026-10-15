export const capitalizeFirstLetter = (string: string): string => {
  return string
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const formatDateTimeToLocale = (createdOn: string) => {
  // Ensure the input is a valid date string
  if (!createdOn) return '';

  try {
    // Parse the date with UTC parsing to avoid timezone conflicts
    const date = new Date(Date.parse(createdOn));

    // Check if the date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid date:', createdOn);
      return '';
    }

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC', // Specify UTC to avoid local timezone issues
    };

    return date.toLocaleString([], options);
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
};

export const formatDateForApi = (date: Date | string | null, startDate: boolean = false, endDate: boolean = false): string | undefined => {
  if (!date) return undefined;
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const utcDate = new Date(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()));
  const isoString = utcDate.toISOString().split('Z')[0];
  if (startDate) {
    return `${isoString.split('T')[0]}T00:00:00.000Z`;
  }
  if (endDate) {
    return `${isoString.split('T')[0]}T23:59:59.999Z`;
  }
  return isoString;
};
