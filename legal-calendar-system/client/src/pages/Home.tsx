import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, differenceInDays, addWeeks, addDays, isPast, isToday } from "date-fns";
import { AlertCircle, AlertTriangle, Calendar, FileText, Briefcase, FolderOpen, CalendarDays, Scale, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from 'react-i18next';
import { formatLocalizedDate, formatRelativeDate, translateEventType, getLocalizedDayName } from "@/lib/dateUtils";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
export default function Home() {
  const { t } = useTranslation();
  const { data: firm } = trpc.firm.get.useQuery();
  const { data: cases } = trpc.cases.list.useQuery({ limit: 100 });
  const { data: clientStats } = trpc.clients.statistics.useQuery();
  const { data: allEvents } = trpc.events.list.useQuery({
    limit: 100,
  });
  const { data: reminders, refetch: refetchReminders } = trpc.reminders.list.useQuery({});
  const { data: expiringDocs } = trpc.documents.getExpiring.useQuery({ daysAhead: 30 }); const { data: noteReminders } = trpc.notes.getUpcomingReminders.useQuery();
  const updateReminderStatus = trpc.reminders.updateStatus.useMutation({
    onSuccess: () => {
      refetchReminders();
    },
  });
  
  const [snoozeDialogOpen, setSnoozeDialogOpen] = useState(false);
  const [selectedReminderId, setSelectedReminderId] = useState<string | null>(null);
  const [showCustomDateTime, setShowCustomDateTime] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [customTime, setCustomTime] = useState("08:00");

  // Filter upcoming events for the next 10 days only
  const tenDaysFromNow = addDays(new Date(), 10);
  const upcomingEvents = allEvents?.filter(
    (e) => {
      const eventDate = new Date(e.startTime);
      const now = new Date();
      return eventDate >= now && eventDate <= tenDaysFromNow && e.status === "scheduled";
    }
  ).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  // Filter deadline events within one week
  const oneWeekFromNow = addWeeks(new Date(), 1);
  const deadlineEvents = allEvents?.filter(
    (e) => {
      const eventDate = new Date(e.startTime);
      const now = new Date();
      return e.eventType === "deadline" && 
             e.status === "scheduled" &&
             eventDate >= now && 
             eventDate <= oneWeekFromNow;
    }
  ) || [];
  
  // Include active reminders as deadlines
  const activeReminders = reminders?.filter(
    (r) => r.status !== 'completed' && r.status !== 'dismissed' && r.dueDate
  ).filter((r) => {
    const dueDate = new Date(r.dueDate!);
    const now = new Date();
    return dueDate >= now && dueDate <= oneWeekFromNow;
  }).map((r) => ({
    id: r.id,
    title: r.title,
    startTime: r.dueDate!,
    eventType: 'reminder' as const,
    status: 'scheduled' as const,
    caseId: r.caseId,
    case: r.case,
  })) || [];
  
  // Process expiring documents to deadline format
  const expiringDocItems = [];
  if (expiringDocs) {
    // Add client documents
    expiringDocs.clientDocuments?.forEach((doc) => {
      if (doc.expiryDate) {
        expiringDocItems.push({
          id: `client-doc-${doc.id}`,
          title: `${doc.documentType?.replace('_', ' ').toUpperCase()} Expiring`,
          startTime: doc.expiryDate,
          eventType: 'document_expiry' as const,
          status: 'scheduled' as const,
          clientId: doc.clientId,
          clientName: doc.clientName,
          clientNumber: doc.clientNumber,
          fileName: doc.fileName,
          source: 'client' as const,
        });
      }
    });
    // Add case documents
    expiringDocs.caseDocuments?.forEach((doc) => {
      if (doc.expiryDate) {
        expiringDocItems.push({
          id: `case-doc-${doc.id}`,
          title: `${doc.documentType?.replace('_', ' ').toUpperCase()} Expiring`,
          startTime: doc.expiryDate,
          eventType: 'document_expiry' as const,
          status: 'scheduled' as const,
          caseId: doc.caseId,
          caseNumber: doc.caseNumber,
          caseTitle: doc.caseTitle,
          fileName: doc.fileName,
          source: 'case' as const,
        });
      }
    });
  }
  
  // Combine and sort deadlines, reminders, and expiring documents
  const upcomingDeadlines = [...deadlineEvents, ...activeReminders, ...expiringDocItems]
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const activeCases = cases?.filter((c) => c.status === "active").length || 0;
  const totalCases = cases?.length || 0;
  const upcomingEventsCount = upcomingEvents?.length || 0;

  // Calculate case statistics by Case Stage for donut chart
  // Count related cases as one unit by grouping by relatedCaseGroupId
  const getUniqueCasesByStage = (stage: string) => {
    if (!cases) return 0;
    const casesInStage = cases.filter(c => (c as any).caseStage === stage);
    const groupedCases = new Map<string, boolean>();
    
    casesInStage.forEach(c => {
      const groupId = (c as any).relatedCaseGroupId;
      if (groupId) {
        // If case has a group ID, only count the group once
        groupedCases.set(groupId, true);
      } else {
        // If no group ID, count as individual case
        groupedCases.set(c.id, true);
      }
    });
    
    return groupedCases.size;
  };
  
  const caseStats = {
    underPreparation: getUniqueCasesByStage('under_preparation'),
    firstInstance: getUniqueCasesByStage('first_instance'),
    appeal: getUniqueCasesByStage('appeal'),
    execution: getUniqueCasesByStage('execution'),
    cassation: getUniqueCasesByStage('cassation'),
    other: getUniqueCasesByStage('other'),
  };
  
  const totalForChart = caseStats.underPreparation + caseStats.firstInstance + caseStats.appeal + caseStats.execution + caseStats.cassation + caseStats.other;
  const underPreparationPercentage = totalForChart > 0 ? Math.round((caseStats.underPreparation / totalForChart) * 100) : 0;
  const firstInstancePercentage = totalForChart > 0 ? Math.round((caseStats.firstInstance / totalForChart) * 100) : 0;

  // Handle reminder actions
  const handleReminderAction = async (reminderId: string, action: 'completed' | 'snoozed' | 'dismissed') => {
    if (action === 'snoozed') {
      // Open snooze dialog instead of directly snoozing
      setSelectedReminderId(reminderId);
      setSnoozeDialogOpen(true);
      return;
    }
    
    await updateReminderStatus.mutateAsync({
      id: reminderId,
      status: action,
      snoozedUntil: undefined,
    });
  };
  
  // Handle snooze with custom duration
  const handleSnooze = async (hours: number) => {
    if (!selectedReminderId) return;
    
    const snoozedUntil = new Date();
    snoozedUntil.setHours(snoozedUntil.getHours() + hours);
    
    await updateReminderStatus.mutateAsync({
      id: selectedReminderId,
      status: 'snoozed',
      snoozedUntil,
    });
    
    setSnoozeDialogOpen(false);
    setSelectedReminderId(null);
    setShowCustomDateTime(false);
  };
  
  // Handle custom date/time snooze
  const handleCustomSnooze = async () => {
    if (!selectedReminderId || !customDate) return;
    
    const [hours, minutes] = customTime.split(':').map(Number);
    const snoozedUntil = new Date(customDate);
    snoozedUntil.setHours(hours, minutes, 0, 0);
    
    await updateReminderStatus.mutateAsync({
      id: selectedReminderId,
      status: 'snoozed',
      snoozedUntil,
    });
    
    setSnoozeDialogOpen(false);
    setSelectedReminderId(null);
    setShowCustomDateTime(false);
    setCustomDate("");
    setCustomTime("08:00");
  };
  
  // Calculate preset snooze times
  const getNextWeekday = (dayOffset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    return date;
  };
  
  const getTomorrow = () => getNextWeekday(1);
  const getWeekend = () => {
    const today = new Date().getDay();
    const daysUntilSaturday = (6 - today + 7) % 7 || 7;
    return getNextWeekday(daysUntilSaturday);
  };
  const getNextWeek = () => {
    const today = new Date().getDay();
    const daysUntilMonday = today === 0 ? 1 : (8 - today);
    return getNextWeekday(daysUntilMonday);
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {t('dashboard')}
          </h1>
          <p className="text-gray-600 text-lg">
            {t('manageCases')}
          </p>
        </div>
        <Link href="/app/clients/new">
          <button className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg">
            <UserPlus className="h-5 w-5" />
            {t('addClient')}
          </button>
        </Link>
      </div>

      {/* Stats Cards with Dark Banner */}
      <div className="bg-[#64748b] p-6 rounded-3xl">
        <div className="grid gap-6 md:grid-cols-3">
          {/* Total Cases - Dark Black */}
          <div className="rounded-3xl bg-[#1e293b] p-6 shadow-md hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <Briefcase className="h-8 w-8 text-white" />
              </div>
              <p className="text-white text-5xl font-bold">{totalCases}</p>
            </div>
            <p className="text-white text-lg font-medium">{t('totalCases')}</p>
          </div>

          {/* Active Cases - Bright Green */}
          <div className="rounded-3xl bg-[#10b981] p-6 shadow-md hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <FolderOpen className="h-8 w-8 text-white" />
              </div>
              <p className="text-white text-5xl font-bold">{activeCases}</p>
            </div>
            <p className="text-white text-lg font-medium">{t('activeCases')}</p>
          </div>

          {/* Upcoming Events - Dark Blue */}
          <div className="rounded-3xl bg-[#2c4875] p-6 shadow-md hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <CalendarDays className="h-8 w-8 text-white" />
              </div>
              <p className="text-white text-5xl font-bold">{upcomingEventsCount}</p>
            </div>
            <p className="text-white text-lg font-medium">{t('upcomingEvents')}</p>
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines, Events, and Reminders - Side by Side */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upcoming Deadlines Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('upcomingDeadlines')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
              {upcomingDeadlines.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  {t('noUpcomingDeadlines')}
                </p>
              ) : (
                upcomingDeadlines.slice(0, 5).map((event: any) => {
                  const daysUntil = differenceInDays(new Date(event.startTime), new Date());
                  const isToday = daysUntil === 0;
                  const isDocumentExpiry = event.eventType === 'document_expiry';
                  
                  // Special styling for document expiry items
                  if (isDocumentExpiry) {
                    const urgencyColor = daysUntil <= 7 ? 'bg-red-50 border-red-200' : daysUntil <= 14 ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200';
                    const iconColor = daysUntil <= 7 ? 'bg-red-100 text-red-600' : daysUntil <= 14 ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600';
                    
                    return (
                      <div key={event.id} className={`p-3 rounded-lg border ${urgencyColor} hover:shadow-sm transition-shadow`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full ${iconColor} flex items-center justify-center flex-shrink-0`}>
                            <AlertCircle className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {event.title}
                            </p>
                            <p className="text-xs text-gray-600 truncate">
                              {event.fileName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {event.source === 'client' 
                                ? `Client: ${event.clientName} (${event.clientNumber})`
                                : `Case: ${event.caseNumber}`
                              }
                            </p>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className="text-sm font-medium text-gray-900">
                              {formatLocalizedDate(new Date(event.startTime), 'short')}
                            </p>
                            <Badge variant={daysUntil <= 7 ? "destructive" : "outline"} className="text-xs mt-1">
                              {daysUntil === 0 ? t('today') : `${daysUntil}d`}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  
                  // Regular deadline/reminder items
                  return (
                    <div key={event.id}>
                      <div className={`flex items-center gap-4 p-3 rounded-lg transition-colors ${event.caseId && event.case ? 'hover:bg-gray-50 cursor-pointer' : ''}`}>
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                            <Calendar className="h-5 w-5 text-purple-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {event.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {event.case?.caseNumber ? `${t('case')} #${event.case.caseNumber}` : ''}
                          </p>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          <p className="text-sm font-medium text-gray-900">
                            {formatLocalizedDate(new Date(event.startTime), 'short')}
                          </p>
                          {isToday && (
                            <Badge variant="destructive" className="text-xs mt-1">
                              {t('today')}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              
              {/* Note Reminders */}
              {noteReminders && noteReminders.length > 0 && noteReminders.slice(0, 5).map((noteReminder) => {
                const daysUntil = differenceInDays(new Date(noteReminder.reminderDate!), new Date());
                const reminderDueDate = new Date(noteReminder.reminderDate!);
                
                const priorityBorderColors = {
                  urgent: 'border-red-500',
                  high: 'border-orange-500',
                  medium: 'border-blue-500',
                  low: 'border-gray-400',
                };
                
                const borderColor = priorityBorderColors[noteReminder.priority as keyof typeof priorityBorderColors] || 'border-blue-500';
                
                const priorityColors = {
                  low: { bg: 'bg-gray-100', text: 'text-gray-700' },
                  medium: { bg: 'bg-blue-100', text: 'text-blue-700' },
                  high: { bg: 'bg-orange-100', text: 'text-orange-700' },
                  urgent: { bg: 'bg-red-100', text: 'text-red-700' },
                };
                
                const colors = priorityColors[noteReminder.priority as keyof typeof priorityColors] || priorityColors.medium;
                
                return (
                  <Link key={`note-${noteReminder.id}`} href={`/app/cases/${noteReminder.caseId}`}>
                    <div className={`p-4 rounded-xl border ${borderColor} bg-gradient-to-br from-blue-50 to-white hover:shadow-sm transition-shadow cursor-pointer`}>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">
                              📝 {t('note')}
                            </span>
                            <p className="text-sm font-semibold text-gray-900 truncate">
                              {noteReminder.title || t('untitledNote')}
                            </p>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${colors.bg} ${colors.text}`}>
                              {t(noteReminder.priority)}
                            </span>
                            {noteReminder.caseNumber && noteReminder.caseYear && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-gray-300 bg-white text-gray-700">
                                {noteReminder.caseNumber}/{noteReminder.caseYear}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {noteReminder.content}
                          </p>
                        </div>
                      </div>
                      <div className="border-t border-gray-200 pt-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <span className="font-medium">{formatLocalizedDate(reminderDueDate, 'short')}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="font-medium">{format(reminderDueDate, 'h:mm a')}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Events Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('upcomingEvents')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
              {!upcomingEvents || upcomingEvents.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  {t('noUpcomingEvents')}
                </p>
              ) : (
                upcomingEvents.slice(0, 5).map((event) => {
                  const daysUntil = differenceInDays(new Date(event.startTime), new Date());
                  const isToday = daysUntil === 0;
                  
                  const eventColors = {
                    deadline: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700' },
                    hearing: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700' },
                    meeting: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700' },
                  };
                  
                  const colors = eventColors[event.eventType as keyof typeof eventColors] || eventColors.meeting;
                  
                  return (
                    <div key={event.id}>
                      {event.caseId && event.case ? (
                        <Link href={`/app/cases/${event.caseId}`}>
                          <div className={`p-3 rounded-lg border-l-4 ${colors.border} ${colors.bg} hover:shadow-sm transition-shadow cursor-pointer`}>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                  {event.title}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {translateEventType(event.eventType)}
                                  </Badge>
                                  <span className="text-xs text-gray-500">
                                    {event.case?.caseNumber ? `${t('case')} #${event.case.caseNumber}` : ''}
                                  </span>
                                </div>
                              </div>
                              <div className="flex-shrink-0 text-right">
                                <p className="text-xs font-medium text-gray-900">
                                  {formatLocalizedDate(new Date(event.startTime), 'short')}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {format(new Date(event.startTime), 'h:mm a')}
                                </p>
                                {isToday && (
                                  <Badge variant="destructive" className="text-xs mt-1">
                                    {t('today')}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </Link>
                      ) : (
                        <div className={`p-3 rounded-lg border-l-4 ${colors.border} ${colors.bg}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {event.title}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {translateEventType(event.eventType)}
                                </Badge>
                                <span className="text-xs text-gray-500">
                                  {event.case?.caseNumber ? `${t('case')} #${event.case.caseNumber}` : ''}
                                </span>
                              </div>
                            </div>
                            <div className="flex-shrink-0 text-right">
                              <p className="text-xs font-medium text-gray-900">
                                {formatLocalizedDate(new Date(event.startTime), 'short')}
                              </p>
                              <p className="text-xs text-gray-500">
                                {format(new Date(event.startTime), 'h:mm a')}
                              </p>
                              {isToday && (
                                <Badge variant="destructive" className="text-xs mt-1">
                                  {t('today')}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Reminders Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('reminders')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
              {!reminders || reminders.filter(r => r.status !== 'completed' && r.status !== 'dismissed').length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  {t('noActiveReminders')}
                </p>
              ) : (
                reminders.filter(r => r.status !== 'completed' && r.status !== 'dismissed').slice(0, 5).map((reminder) => {
                  const daysUntil = differenceInDays(new Date(reminder.dueDate), new Date());
                  const reminderDueDate = new Date(reminder.dueDate);
                  
                  // Extract actual deadline from metadata if available
                  const actualDeadline = reminder.metadata && typeof reminder.metadata === 'object' && 'actualDeadline' in reminder.metadata
                    ? new Date(reminder.metadata.actualDeadline as string)
                    : null;
                  
                  // Determine border color based on priority
                  const priorityBorderColors = {
                    urgent: 'border-red-500',
                    high: 'border-orange-500',
                    medium: 'border-blue-500',
                    low: 'border-gray-400',
                  };
                  
                  let borderColor = priorityBorderColors[reminder.priority as keyof typeof priorityBorderColors] || 'border-blue-500';
                  
                  // Override for completed/dismissed status
                  if (reminder.status === 'completed') {
                    borderColor = 'border-green-500';
                  } else if (reminder.status === 'dismissed') {
                    borderColor = 'border-gray-300';
                  }
                  
                  const statusStyle = { border: borderColor, bg: 'bg-white' };
                  
                  const priorityColors = {
                    low: { bg: 'bg-gray-100', text: 'text-gray-700' },
                    medium: { bg: 'bg-blue-100', text: 'text-blue-700' },
                    high: { bg: 'bg-orange-100', text: 'text-orange-700' },
                    urgent: { bg: 'bg-red-100', text: 'text-red-700' },
                  };
                  
                  const colors = priorityColors[reminder.priority as keyof typeof priorityColors] || priorityColors.medium;
                  
                  const reminderContent = (
                    <div className={`p-4 rounded-xl border ${statusStyle.border} bg-gradient-to-br from-slate-50 to-white hover:shadow-sm transition-shadow ${reminder.caseId ? 'cursor-pointer' : ''}`}>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <p className="text-sm font-semibold text-gray-900 truncate">
                              {reminder.title}
                            </p>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${colors.bg} ${colors.text}`}>
                              {t(reminder.priority)}
                            </span>
                            {reminder.caseNumber && reminder.caseYear && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-gray-300 bg-white text-gray-700">
                                {reminder.caseNumber}/{reminder.caseYear}
                              </span>
                            )}
                            {reminder.caseType && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-700">
                                {reminder.caseType === "other" && (reminder as any).customCaseType 
                                  ? (reminder as any).customCaseType 
                                  : t(reminder.caseType)}
                              </span>
                            )}
                          </div>
                          {reminder.message && (
                            <p className="text-xs text-gray-600 line-clamp-2">
                              {reminder.message}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="border-t border-gray-200 pt-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <span className="font-medium">{formatLocalizedDate(reminderDueDate, 'short')}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="font-medium">{format(reminderDueDate, 'h:mm a')}</span>
                            </div>
                          </div>
                          {actualDeadline && (
                            <div className="text-right">
                              <p className="text-[10px] text-gray-500 uppercase">{t('actualDeadline')}</p>
                              <p className="text-xs font-semibold text-red-600">
                                {formatLocalizedDate(actualDeadline, 'short')}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleReminderAction(reminder.id, 'completed');
                          }}
                          className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                        >
                          {t('complete')}
                        </button>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleReminderAction(reminder.id, 'snoozed');
                          }}
                          className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                        >
                          {t('snooze')}
                        </button>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleReminderAction(reminder.id, 'dismissed');
                          }}
                          className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                        >
                          {t('dismiss')}
                        </button>
                        </div>
                      </div>
                    </div>
                  );
                  
                  return reminder.caseId ? (
                    <Link key={reminder.id} href={`/app/cases/${reminder.caseId}`}>
                      {reminderContent}
                    </Link>
                  ) : (
                    <div key={reminder.id}>
                      {reminderContent}
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Statistics Charts - Side by Side */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Case Statistics */}
        <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">{t('caseStatistics')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-6 px-4">
            {/* Horizontal Bar Chart */}
            <div className="space-y-4 max-w-2xl mx-auto">
              {/* Under Preparation Bar */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32 text-right">{t('underPreparation')}</span>
                <div className="flex-1 h-10 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-yellow-400 rounded-lg transition-all duration-700 ease-out"
                    style={{ width: `${totalForChart > 0 ? (caseStats.underPreparation / totalForChart) * 100 : 0}%`, minWidth: caseStats.underPreparation > 0 ? '40px' : '0' }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-900 w-12">{caseStats.underPreparation}</span>
              </div>

              {/* First Instance Bar */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32 text-right">{t('firstInstance')}</span>
                <div className="flex-1 h-10 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-cyan-400 rounded-lg transition-all duration-700 ease-out delay-100"
                    style={{ width: `${totalForChart > 0 ? (caseStats.firstInstance / totalForChart) * 100 : 0}%`, minWidth: caseStats.firstInstance > 0 ? '40px' : '0' }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-900 w-12">{caseStats.firstInstance}</span>
              </div>

              {/* Appeal Bar */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32 text-right">{t('appeal')}</span>
                <div className="flex-1 h-10 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-purple-400 rounded-lg transition-all duration-700 ease-out delay-200"
                    style={{ width: `${totalForChart > 0 ? (caseStats.appeal / totalForChart) * 100 : 0}%`, minWidth: caseStats.appeal > 0 ? '40px' : '0' }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-900 w-12">{caseStats.appeal}</span>
              </div>

              {/* Execution Bar */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32 text-right">{t('execution')}</span>
                <div className="flex-1 h-10 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-blue-400 rounded-lg transition-all duration-700 ease-out delay-300"
                    style={{ width: `${totalForChart > 0 ? (caseStats.execution / totalForChart) * 100 : 0}%`, minWidth: caseStats.execution > 0 ? '40px' : '0' }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-900 w-12">{caseStats.execution}</span>
              </div>

              {/* Cassation Bar */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32 text-right">{t('cassation')}</span>
                <div className="flex-1 h-10 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-green-400 rounded-lg transition-all duration-700 ease-out delay-400"
                    style={{ width: `${totalForChart > 0 ? (caseStats.cassation / totalForChart) * 100 : 0}%`, minWidth: caseStats.cassation > 0 ? '40px' : '0' }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-900 w-12">{caseStats.cassation}</span>
              </div>

              {/* Other Bar */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 w-32 text-right">{t('other')}</span>
                <div className="flex-1 h-10 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full bg-orange-400 rounded-lg transition-all duration-700 ease-out delay-500"
                    style={{ width: `${totalForChart > 0 ? (caseStats.other / totalForChart) * 100 : 0}%`, minWidth: caseStats.other > 0 ? '40px' : '0' }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-gray-900 w-12">{caseStats.other}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

        {/* Client Statistics */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('clientStatistics')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-8">
              {/* Donut Chart */}
              <div className="relative w-48 h-48">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="96"
                    cy="96"
                    r="80"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="24"
                  />
                  {clientStats && clientStats.total > 0 && (
                    <>
                      <circle
                        cx="96"
                        cy="96"
                        r="80"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="24"
                        strokeDasharray={`${(clientStats.byType.individual / clientStats.total) * 502} 502`}
                        strokeLinecap="round"
                      />
                      {clientStats.byType.company > 0 && (
                        <circle
                          cx="96"
                          cy="96"
                          r="80"
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="24"
                          strokeDasharray={`${(clientStats.byType.company / clientStats.total) * 502} 502`}
                          strokeDashoffset={`-${(clientStats.byType.individual / clientStats.total) * 502}`}
                          strokeLinecap="round"
                        />
                      )}
                      {clientStats.byType.government > 0 && (
                        <circle
                          cx="96"
                          cy="96"
                          r="80"
                          fill="none"
                          stroke="#6366f1"
                          strokeWidth="24"
                          strokeDasharray={`${(clientStats.byType.government / clientStats.total) * 502} 502`}
                          strokeDashoffset={`-${((clientStats.byType.individual + clientStats.byType.company) / clientStats.total) * 502}`}
                          strokeLinecap="round"
                        />
                      )}
                      {clientStats.byType.organization > 0 && (
                        <circle
                          cx="96"
                          cy="96"
                          r="80"
                          fill="none"
                          stroke="#ec4899"
                          strokeWidth="24"
                          strokeDasharray={`${(clientStats.byType.organization / clientStats.total) * 502} 502`}
                          strokeDashoffset={`-${((clientStats.byType.individual + clientStats.byType.company + clientStats.byType.government) / clientStats.total) * 502}`}
                          strokeLinecap="round"
                        />
                      )}
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900">{clientStats?.total || 0}</div>
                    <div className="text-xs text-gray-500">{t('totalClients')}</div>
                  </div>
                </div>
              </div>
              
              {/* Legend */}
              <div className="mt-8 space-y-3 w-full max-w-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span className="text-sm text-gray-600">{t('individual')}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{clientStats?.byType.individual || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-sm text-gray-600">{t('company')}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{clientStats?.byType.company || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                    <span className="text-sm text-gray-600">{t('government')}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{clientStats?.byType.government || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-pink-500"></div>
                    <span className="text-sm text-gray-600">{t('organization')}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{clientStats?.byType.organization || 0}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Statistics Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Active vs Inactive Clients - Creative Comparison */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('clientActivity')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center">
              <div className="w-full max-w-sm space-y-6">
                {/* Active Clients Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 animate-pulse"></div>
                      <span className="text-sm font-semibold text-gray-700">{t('activeClients')}</span>
                    </div>
                    <span className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                      {clientStats?.active || 0}
                    </span>
                  </div>
                  <div className="relative h-8 bg-gray-100 rounded-full overflow-hidden shadow-inner">
                    <div 
                      className="absolute h-full bg-gradient-to-r from-green-400 via-emerald-500 to-green-600 rounded-full transition-all duration-1000 ease-out shadow-lg"
                      style={{ 
                        width: `${clientStats?.total ? (clientStats.active / clientStats.total * 100) : 0}%`,
                        animation: 'slideIn 1.5s ease-out'
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent"></div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-end pr-3">
                      <span className="text-xs font-bold text-white drop-shadow-lg">
                        {clientStats?.total ? Math.round((clientStats.active / clientStats.total * 100)) : 0}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Inactive Clients Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-r from-gray-400 to-gray-500"></div>
                      <span className="text-sm font-semibold text-gray-700">{t('inactiveClients')}</span>
                    </div>
                    <span className="text-2xl font-bold bg-gradient-to-r from-gray-600 to-gray-700 bg-clip-text text-transparent">
                      {clientStats?.inactive || 0}
                    </span>
                  </div>
                  <div className="relative h-8 bg-gray-100 rounded-full overflow-hidden shadow-inner">
                    <div 
                      className="absolute h-full bg-gradient-to-r from-gray-400 via-gray-500 to-gray-600 rounded-full transition-all duration-1000 ease-out delay-300 shadow-lg"
                      style={{ 
                        width: `${clientStats?.total ? (clientStats.inactive / clientStats.total * 100) : 0}%`,
                        animation: 'slideIn 1.5s ease-out 0.3s backwards'
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent"></div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-end pr-3">
                      <span className="text-xs font-bold text-white drop-shadow-lg">
                        {clientStats?.total ? Math.round((clientStats.inactive / clientStats.total * 100)) : 0}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Blocked Clients Bar */}
                {clientStats && clientStats.blocked > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-red-400 to-red-500"></div>
                        <span className="text-sm font-semibold text-gray-700">{t('blockedClients')}</span>
                      </div>
                      <span className="text-2xl font-bold bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent">
                        {clientStats.blocked}
                      </span>
                    </div>
                    <div className="relative h-8 bg-gray-100 rounded-full overflow-hidden shadow-inner">
                      <div 
                        className="absolute h-full bg-gradient-to-r from-red-400 via-red-500 to-red-600 rounded-full transition-all duration-1000 ease-out delay-500 shadow-lg"
                        style={{ 
                          width: `${clientStats.total ? (clientStats.blocked / clientStats.total * 100) : 0}%`,
                          animation: 'slideIn 1.5s ease-out 0.5s backwards'
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent"></div>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-end pr-3">
                        <span className="text-xs font-bold text-white drop-shadow-lg">
                          {clientStats.total ? Math.round((clientStats.blocked / clientStats.total * 100)) : 0}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Total Summary */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-600">{t('totalClients')}</span>
                    <span className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      {clientStats?.total || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Cases by Year Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('casesByYear')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {(() => {
                const yearStats: Record<number, number> = {};
                cases?.forEach(c => {
                  if (c.caseYear) {
                    yearStats[c.caseYear] = (yearStats[c.caseYear] || 0) + 1;
                  }
                });
                
                const years = Object.keys(yearStats).map(Number).sort();
                const maxCount = Math.max(...Object.values(yearStats));
                
                const colors = ['bg-gradient-to-t from-teal-400 to-teal-500', 'bg-gradient-to-t from-purple-400 to-purple-500', 'bg-gradient-to-t from-orange-400 to-orange-500'];
                
                return (
                  <div className="h-full flex items-end justify-around gap-4 px-4">
                    {years.map((year, index) => {
                      const count = yearStats[year];
                      const heightPercent = (count / maxCount) * 100;
                      
                      return (
                        <div key={year} className="flex-1 flex flex-col items-center gap-2">
                          <div className="text-xl font-bold text-gray-900">{count}</div>
                          <div 
                            className={`w-full rounded-t-lg ${colors[index % colors.length]} hover:opacity-80 transition-opacity`}
                            style={{ height: `${heightPercent}%`, minHeight: '40px' }}
                          ></div>
                          <div className="text-sm font-medium text-gray-600">{year}</div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </CardContent>
        </Card>

        {/* Running vs Closed Cases Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('runningVsClosed')}</CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              const runningCases = cases?.filter(c => c.status === 'active' || c.status === 'pending').length || 0;
              const closedCases = cases?.filter(c => c.status === 'closed').length || 0;
              const total = runningCases + closedCases;
              
              const runningPercent = total > 0 ? Math.round((runningCases / total) * 100) : 0;
              const closedPercent = total > 0 ? Math.round((closedCases / total) * 100) : 0;
              
              return (
                <div className="space-y-6 py-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span className="text-sm font-medium text-gray-700">{t('runningCases')}</span>
                      </div>
                      <span className="text-2xl font-bold text-gray-900">{runningCases}</span>
                    </div>
                    <div className="relative h-8 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-green-400 to-green-600 flex items-center justify-center text-white text-sm font-medium"
                        style={{ width: `${runningPercent}%` }}
                      >
                        {runningPercent > 15 && `${runningPercent}%`}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                        <span className="text-sm font-medium text-gray-700">{t('closedCases')}</span>
                      </div>
                      <span className="text-2xl font-bold text-gray-900">{closedCases}</span>
                    </div>
                    <div className="relative h-8 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-gray-400 to-gray-600 flex items-center justify-center text-white text-sm font-medium"
                        style={{ width: `${closedPercent}%` }}
                      >
                        {closedPercent > 15 && `${closedPercent}%`}
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">{t('totalCases')}</span>
                      <span className="text-2xl font-bold text-gray-900">{total}</span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      </div>

      {/* Snooze Duration Dialog */}
      <Dialog open={snoozeDialogOpen} onOpenChange={(open) => {
        setSnoozeDialogOpen(open);
        if (!open) {
          setShowCustomDateTime(false);
          setCustomDate("");
          setCustomTime("08:00");
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('snoozeUntil')}</DialogTitle>
          </DialogHeader>
          
          {!showCustomDateTime ? (
            <div className="space-y-2 py-4">
              <Button
                variant="ghost"
                className="w-full justify-between h-auto py-3 px-4 hover:bg-gray-100"
                onClick={() => handleSnooze(24)}
              >
                <span className="text-base">{t('tomorrow')}</span>
                <span className="text-sm text-muted-foreground">
                  {format(getTomorrow(), 'EEE, h:mm a')}
                </span>
              </Button>
              
              <Button
                variant="ghost"
                className="w-full justify-between h-auto py-3 px-4 hover:bg-gray-100"
                onClick={() => {
                  const weekend = getWeekend();
                  const hoursUntil = Math.ceil((weekend.getTime() - new Date().getTime()) / (1000 * 60 * 60));
                  handleSnooze(hoursUntil);
                }}
              >
                <span className="text-base">{t('thisWeekend')}</span>
                <span className="text-sm text-muted-foreground">
                  {format(getWeekend(), 'EEE, h:mm a')}
                </span>
              </Button>
              
              <Button
                variant="ghost"
                className="w-full justify-between h-auto py-3 px-4 hover:bg-gray-100"
                onClick={() => {
                  const nextWeek = getNextWeek();
                  const hoursUntil = Math.ceil((nextWeek.getTime() - new Date().getTime()) / (1000 * 60 * 60));
                  handleSnooze(hoursUntil);
                }}
              >
                <span className="text-base">{t('nextWeek')}</span>
                <span className="text-sm text-muted-foreground">
                  {format(getNextWeek(), 'EEE, h:mm a')}
                </span>
              </Button>
              
              <div className="pt-2 border-t">
                <Button
                  variant="ghost"
                  className="w-full justify-start h-auto py-3 px-4 hover:bg-gray-100"
                  onClick={() => setShowCustomDateTime(true)}
                >
                  <Calendar className="mr-3 h-5 w-5" />
                  <span className="text-base">{t('pickDateTime')}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="snooze-date">{t('date')}</Label>
                <Input
                  id="snooze-date"
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="snooze-time">{t('time')}</Label>
                <Input
                  id="snooze-time"
                  type="time"
                  value={customTime}
                  onChange={(e) => setCustomTime(e.target.value)}
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowCustomDateTime(false);
                    setCustomDate("");
                    setCustomTime("08:00");
                  }}
                >
                  {t('cancel')}
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleCustomSnooze}
                  disabled={!customDate}
                >
                  {t('save')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

