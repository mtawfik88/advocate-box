import i18n from '../i18n';

/**
 * Formats a date with localized month names while keeping day numbers and years in English numerals
 * @param date - Date object or ISO string
 * @param format - Format type: 'full' (e.g., "15 January 2025"), 'short' (e.g., "Jan 15"), 'monthYear' (e.g., "January 2025")
 * @returns Formatted date string with localized month name
 */
export function formatLocalizedDate(date: Date | string, format: 'full' | 'short' | 'monthYear' = 'full'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date';
  }
  
  const day = dateObj.getDate();
  const month = dateObj.toLocaleString('en-US', { month: 'long' });
  const year = dateObj.getFullYear();
  const shortMonth = dateObj.toLocaleString('en-US', { month: 'short' });
  
  // Get translated month name
  const translatedMonth = i18n.t(month);
  
  switch (format) {
    case 'full':
      // English: "15 January 2025" | Arabic: "15 يناير 2025"
      return `${day} ${translatedMonth} ${year}`;
    
    case 'short':
      // English: "Jan 15" | Arabic: "15 يناير"
      return i18n.language === 'ar' ? `${day} ${translatedMonth}` : `${shortMonth} ${day}`;
    
    case 'monthYear':
      // English: "January 2025" | Arabic: "يناير 2025"
      return `${translatedMonth} ${year}`;
    
    default:
      return `${day} ${translatedMonth} ${year}`;
  }
}

/**
 * Formats a date for display in tables and lists
 * @param date - Date object or ISO string
 * @returns Formatted date string (e.g., "15 Jan 2025" or "15 يناير 2025")
 */
export function formatTableDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return '-';
  }
  
  const day = dateObj.getDate();
  const month = dateObj.toLocaleString('en-US', { month: 'long' });
  const year = dateObj.getFullYear();
  
  const translatedMonth = i18n.t(month);
  
  // Use abbreviated format for tables
  const shortMonth = i18n.language === 'ar' ? translatedMonth : dateObj.toLocaleString('en-US', { month: 'short' });
  
  return `${day} ${shortMonth} ${year}`;
}

/**
 * Gets the localized day name for a given date
 * @param date - Date object or ISO string
 * @returns Localized day name (e.g., "Monday" or "الاثنين")
 */
export function getLocalizedDayName(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return '';
  }
  
  const dayName = dateObj.toLocaleString('en-US', { weekday: 'long' });
  return i18n.t(dayName);
}

/**
 * Formats relative time (e.g., "Today", "Tomorrow", "In 3 days")
 * @param date - Date object or ISO string
 * @returns Localized relative time string
 */
export function formatRelativeDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const targetDate = new Date(dateObj);
  targetDate.setHours(0, 0, 0, 0);
  
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    return i18n.t('today');
  } else if (diffDays === 1) {
    return i18n.t('tomorrow');
  } else if (diffDays > 1 && diffDays <= 7) {
    return i18n.t('inDays', { count: diffDays });
  } else {
    return formatTableDate(dateObj);
  }
}

/**
 * Translates event type to localized string
 * @param eventType - Event type string (hearing, meeting, deadline, other)
 * @returns Localized event type
 */
export function translateEventType(eventType: string): string {
  const normalizedType = eventType.toLowerCase();
  return i18n.t(normalizedType);
}


/**
 * Translates case type to localized string
 * @param caseType - Case type string (civil, criminal, commercial, etc.)
 * @returns Localized case type
 */
export function translateCaseType(caseType: string): string {
  const normalizedType = caseType.toLowerCase();
  return i18n.t(normalizedType);
}

/**
 * Translates status to localized string
 * @param status - Status string (active, pending, closed, etc.)
 * @returns Localized status
 */
export function translateStatus(status: string): string {
  const normalizedStatus = status.toLowerCase();
  return i18n.t(normalizedStatus);
}

/**
 * Translates priority to localized string
 * @param priority - Priority string (urgent, high, medium, low)
 * @returns Localized priority
 */
export function translatePriority(priority: string): string {
  const normalizedPriority = priority.toLowerCase();
  return i18n.t(normalizedPriority);
}

/**
 * Translates client type to localized string
 * @param clientType - Client type string (individual, company, organization)
 * @returns Localized client type
 */
export function translateClientType(clientType: string): string {
  const normalizedType = clientType.toLowerCase();
  return i18n.t(normalizedType);
}

