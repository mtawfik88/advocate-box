import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, Clock, MapPin, FileText, Edit, Trash2 } from "lucide-react";
import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  addDays, 
  addWeeks, 
  addMonths, 
  subDays,
  subWeeks, 
  subMonths, 
  isSameDay, 
  isSameMonth, 
  isToday 
} from "date-fns";
import { useState } from "react";
import { Link } from "wouter";
import { useTranslation } from 'react-i18next';
import { formatLocalizedDate } from "@/lib/dateUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export default function Calendar() {
  const { t } = useTranslation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [caseSearch, setCaseSearch] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');
  const [activeEventTypes, setActiveEventTypes] = useState<string[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [eventDetailsOpen, setEventDetailsOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Fetch all events
  const { data: allEvents, isLoading, refetch } = trpc.events.list.useQuery({
    limit: 1000,
  });

  // Fetch cases for event creation
  const { data: cases } = trpc.cases.list.useQuery({ limit: 100 });

  // Create event mutation
  const createEvent = trpc.events.create.useMutation({
    onSuccess: () => {
      toast.success(t('eventCreated') || 'Event created successfully');
      setCreateDialogOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create event');
    },
  });

  // Delete event mutation
  const deleteEvent = trpc.events.delete.useMutation({
    onSuccess: () => {
      toast.success('Event deleted successfully');
      setEventDetailsOpen(false);
      setSelectedEvent(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete event');
    },
  });

  // Update event mutation
  const updateEvent = trpc.events.update.useMutation({
    onSuccess: () => {
      toast.success('Event updated successfully');
      setEditDialogOpen(false);
      setEventDetailsOpen(false);
      setSelectedEvent(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update event');
    },
  });

  // Generate week view dates
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 0 });
  const weekDays = [];
  let day = weekStart;
  while (day <= weekEnd) {
    weekDays.push(day);
    day = addDays(day, 1);
  }

  // Generate month view dates
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthStartWeek = startOfWeek(monthStart, { weekStartsOn: 0 });
  const monthEndWeek = endOfWeek(monthEnd, { weekStartsOn: 0 });
  
  const monthRows = [];
  let monthDays = [];
  let monthDay = monthStartWeek;
  while (monthDay <= monthEndWeek) {
    for (let i = 0; i < 7; i++) {
      monthDays.push(monthDay);
      monthDay = addDays(monthDay, 1);
    }
    monthRows.push(monthDays);
    monthDays = [];
  }

  // Filter events for the current view
  const viewStart = view === 'week' ? weekStart : monthStartWeek;
  const viewEnd = view === 'week' ? weekEnd : monthEndWeek;
  let viewEvents = allEvents?.filter((e) => {
    const eventStart = new Date(e.startTime);
    return eventStart >= viewStart && eventStart <= viewEnd;
  });
  
  // Apply event type filter if any are active
  if (activeEventTypes.length > 0 && viewEvents) {
    viewEvents = viewEvents.filter(e => activeEventTypes.includes(e.eventType));
  }

  // Get events for a specific day
  const getEventsForDay = (date: Date) => {
    return viewEvents?.filter((event) => {
      const eventStart = new Date(event.startTime);
      return isSameDay(eventStart, date);
    }) || [];
  };

  // Event type colors with dots
  const getEventDotColor = (eventType: string) => {
    switch (eventType.toLowerCase()) {
      case 'hearing':
        return 'bg-blue-500';
      case 'meeting':
        return 'bg-green-500';
      case 'deadline':
        return 'bg-red-500';
      case 'other':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  // Weekday names
  const weekdayNames = [t('Sun').toUpperCase(), t('Mon').toUpperCase(), t('Tue').toUpperCase(), t('Wed').toUpperCase(), t('Thu').toUpperCase(), t('Fri').toUpperCase(), t('Sat').toUpperCase()];

  // Event type legend colors
  const legendColors = {
    hearing: 'bg-[#4285F4]',
    meeting: 'bg-[#34A853]',
    deadline: 'bg-[#FBBC04]',
    urgent: 'bg-[#EA4335]',
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const previousPeriod = () => {
    if (view === 'day') {
      setCurrentDate(subDays(currentDate, 1));
    } else if (view === 'week') {
      setCurrentDate(subWeeks(currentDate, 1));
    } else {
      setCurrentDate(subMonths(currentDate, 1));
    }
  };

  const nextPeriod = () => {
    if (view === 'day') {
      setCurrentDate(addDays(currentDate, 1));
    } else if (view === 'week') {
      setCurrentDate(addWeeks(currentDate, 1));
    } else {
      setCurrentDate(addMonths(currentDate, 1));
    }
  };

  const toggleEventTypeFilter = (eventType: string) => {
    setActiveEventTypes(prev => 
      prev.includes(eventType) 
        ? prev.filter(t => t !== eventType)
        : [...prev, eventType]
    );
  };

  const clearAllFilters = () => {
    setActiveEventTypes([]);
  };

  const openEventDetails = (event: any) => {
    setSelectedEvent(event);
    setEventDetailsOpen(true);
  };

  const handleDeleteEvent = () => {
    if (selectedEvent && confirm('Are you sure you want to delete this event?')) {
      deleteEvent.mutate({ id: selectedEvent.id });
    }
  };

  const handleEditEvent = () => {
    setEventDetailsOpen(false);
    setEditDialogOpen(true);
  };

  const handleUpdateEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEvent) return;

    const formData = new FormData(e.currentTarget);
    const startDate = formData.get('startDate') as string;
    const startTime = formData.get('startTime') as string;
    const endTime = formData.get('endTime') as string;

    updateEvent.mutate({
      id: selectedEvent.id,
      title: formData.get('title') as string,
      description: formData.get('description') as string || undefined,
      eventType: formData.get('eventType') as any,
      location: formData.get('location') as string || undefined,
      meetingLink: formData.get('meetingLink') as string || undefined,
      startTime: new Date(`${startDate}T${startTime}`),
      endTime: new Date(`${startDate}T${endTime}`),
      reminderMinutes: parseInt(formData.get('reminderMinutes') as string) || undefined,
    });
  };

  const handleDialogChange = (open: boolean) => {
    setCreateDialogOpen(open);
    if (!open) {
      setCaseSearch('');
      setSelectedCaseId('');
    }
  };

  const handleCreateEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const startDate = formData.get("startDate") as string;
    const startTime = formData.get("startTime") as string;
    const endDate = formData.get("endDate") as string;
    const endTime = formData.get("endTime") as string;
    
    createEvent.mutate({
      caseId: formData.get("caseId") as string || undefined,
      title: formData.get("title") as string,
      description: formData.get("description") as string || undefined,
      eventType: formData.get("eventType") as any,
      startTime: new Date(`${startDate}T${startTime}`),
      endTime: endDate && endTime ? new Date(`${endDate}T${endTime}`) : undefined,
      location: formData.get("location") as string || undefined,
      meetingLink: formData.get("meetingLink") as string || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#2D2D2D]">
      {/* Header */}
      <div className="border-b border-gray-700 bg-[#3A3A3A] shadow-lg">
        <div className="flex items-center justify-between px-8 py-4">
          <div className="flex items-center gap-6">
            {/* Logo/Title */}
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-xl shadow-lg">
                <CalendarIcon className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-semibold text-white">
                {t('calendar')}
              </h1>
            </div>

            {/* Navigation Arrows */}
            <div className="flex items-center gap-2">
              <Button
                onClick={previousPeriod}
                variant="outline"
                size="icon"
                className="rounded-full border-gray-600 bg-[#3A3A3A] hover:bg-gray-700 text-white transition-all"
              >
                <ChevronLeft className="h-5 w-5 text-white" />
              </Button>
              <Button
                onClick={nextPeriod}
                variant="outline"
                size="icon"
                className="rounded-full border-gray-600 bg-[#3A3A3A] hover:bg-gray-700 text-white transition-all"
              >
                <ChevronRight className="h-5 w-5 text-white" />
              </Button>
            </div>

            {/* Current Month/Year */}
            <h2 className="text-xl font-medium text-white">
              {formatLocalizedDate(currentDate, 'monthYear')}
            </h2>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-4">
            {/* View Buttons Group */}
            <div className="flex items-center gap-1 bg-[#2D2D2D] rounded-full p-1 border border-gray-700">
              <Button
                onClick={() => {
                  setCurrentDate(new Date());
                  setView('day');
                }}
                className={view === 'day' && isToday(currentDate)
                  ? 'bg-blue-600 text-white shadow-sm rounded-full px-5 h-9 text-sm font-medium' 
                  : 'text-gray-300 hover:bg-gray-700 rounded-full px-5 h-9 text-sm font-medium bg-transparent'}
              >
                {t('today')}
              </Button>
              <Button
                onClick={() => setView('week')}
                className={view === 'week' 
                  ? 'bg-blue-600 text-white shadow-sm rounded-full px-5 h-9 text-sm font-medium' 
                  : 'text-gray-300 hover:bg-gray-700 rounded-full px-5 h-9 text-sm font-medium bg-transparent'}
              >
                {t('week')}
              </Button>
              <Button
                onClick={() => setView('month')}
                className={view === 'month' 
                  ? 'bg-blue-600 text-white shadow-sm rounded-full px-5 h-9 text-sm font-medium' 
                  : 'text-gray-300 hover:bg-gray-700 rounded-full px-5 h-9 text-sm font-medium bg-transparent'}
              >
                {t('month')}
              </Button>
            </div>

            {/* Create Button */}
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6 gap-2 shadow-lg hover:shadow-xl transition-all"
            >
              <Plus className="h-5 w-5" />
              {t('create')}
            </Button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-0">
        {view === 'day' ? (
          /* Day View */
          <div className="bg-[#3A3A3A] rounded-none overflow-hidden border-0 shadow-xl">
            <div className="p-6">
              <h3 className="text-2xl font-semibold text-white mb-6">
                {format(currentDate, 'EEEE, MMMM d, yyyy')}
              </h3>
              <div className="space-y-3">
                {getEventsForDay(currentDate).map((event) => {
                  const eventTime = format(new Date(event.startTime), 'h:mma');
                  const dotColor = getEventDotColor(event.eventType);
                  
                  return (
                    <button
                      key={event.id}
                      onClick={() => openEventDetails(event)}
                      className="block w-full text-left"
                    >
                      <div className="bg-[#353535] hover:bg-gray-700 p-4 rounded-lg cursor-pointer transition-all border-0">
                        <div className="flex items-start gap-3">
                          <div className={`w-3 h-3 rounded-full ${dotColor} mt-1.5 flex-shrink-0 shadow-sm`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="text-lg font-semibold text-white">
                                {eventTime}
                              </div>
                              <div className="text-sm px-2 py-0.5 rounded-full bg-gray-700 text-gray-300">
                                {t(event.eventType)}
                              </div>
                            </div>
                            <div className="text-base text-gray-200 font-medium mb-1">
                              {event.title}
                            </div>
                            {event.case && (
                              <div className="text-sm text-gray-400">
                                {event.case.caseNumber}/{event.case.caseYear} - {event.case.caseType === "other" && (event.case as any).customCaseType ? (event.case as any).customCaseType : event.case.caseType}
                              </div>
                            )}
                            {event.location && (
                              <div className="text-sm text-gray-500 mt-1">
                                📍 {event.location}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
                {getEventsForDay(currentDate).length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    No events scheduled for this day
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : view === 'week' ? (
          /* Week View */
          <div className="bg-[#3A3A3A] rounded-none overflow-hidden border-0 shadow-xl">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-gray-700 bg-[#404040]">
              {weekDays.map((day, index) => {
                const isCurrentDay = isToday(day);
                return (
                  <div
                    key={index}
                    className="p-5 text-center border-r border-gray-700 last:border-r-0"
                  >
                    <div className="text-xs text-gray-400 font-semibold mb-2 tracking-wide">
                      {weekdayNames[index]}
                    </div>
                    <div
                      className={`text-2xl font-semibold ${
                        isCurrentDay
                          ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full w-14 h-14 flex items-center justify-center mx-auto shadow-lg'
                          : 'text-white'
                      }`}
                    >
                      {format(day, 'd')}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Events Grid */}
            <div className="grid grid-cols-7 min-h-[600px]">
              {weekDays.map((day, index) => {
                const dayEvents = getEventsForDay(day);
                return (
                  <div
                    key={index}
                    className="border-r border-gray-700 last:border-r-0 p-3 bg-[#353535]"
                  >
                    <div className="space-y-2">
                      {dayEvents.map((event) => {
                        const eventTime = format(new Date(event.startTime), 'h:mma');
                        const dotColor = getEventDotColor(event.eventType);
                        
                         return (
                    <button
                      key={event.id}
                      onClick={() => openEventDetails(event)}
                      className="block w-full text-left"
                    >              <div className="text-xs text-white hover:bg-gray-700 p-2 rounded-lg cursor-pointer transition-all border border-transparent hover:border-gray-600 hover:shadow-sm">
                              <div className="flex items-start gap-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${dotColor} mt-1 flex-shrink-0 shadow-sm`} />
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold truncate text-gray-200">
                                    {eventTime}
                                  </div>
                                  <div className="text-gray-300 truncate font-medium">
                                    {event.title}
                                  </div>
                                  {event.case && (
                                    <div className="text-[10px] text-gray-500 truncate mt-0.5">
                                      {event.case.caseNumber}/{event.case.caseYear} - {event.case.caseType === "other" && (event.case as any).customCaseType ? (event.case as any).customCaseType : event.case.caseType}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Month View */
          <div className="bg-[#3A3A3A] rounded-none overflow-hidden border-0 shadow-xl">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-gray-700 bg-[#404040]">
              {weekdayNames.map((name, index) => (
                <div
                  key={index}
                  className="p-4 text-center border-r border-gray-700 last:border-r-0"
                >
                  <div className="text-xs text-gray-400 font-semibold tracking-wide">
                    {name}
                  </div>
                </div>
              ))}
            </div>

            {/* Month Grid */}
            {monthRows.map((week, weekIndex) => (
              <div key={weekIndex} className="grid grid-cols-7 border-b border-gray-700 last:border-b-0">
                {week.map((day, dayIndex) => {
                  const isCurrentDay = isToday(day);
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const dayEvents = getEventsForDay(day);
                  
                  return (
                    <div
                      key={dayIndex}
                      className={`min-h-[120px] p-2 border-r border-gray-700 last:border-r-0 ${
                        isCurrentMonth ? 'bg-[#353535]' : 'bg-[#2D2D2D]'
                      }`}
                    >
                      <div
                        className={`text-sm font-semibold mb-2 ${
                          isCurrentDay
                            ? 'bg-blue-600 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-md'
                            : isCurrentMonth
                            ? 'text-white'
                            : 'text-gray-600'
                        }`}
                      >
                        {format(day, 'd')}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((event) => {
                          const dotColor = getEventDotColor(event.eventType);
                          return (
                            <button 
                              key={event.id} 
                              onClick={() => openEventDetails(event)}
                              className="block w-full text-left"
                            >
                              <div className="text-[10px] px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 border border-gray-600 cursor-pointer transition-all">
                                <div className="flex items-center gap-1 mb-0.5">
                                  <div className={`w-1.5 h-1.5 rounded-full ${dotColor} flex-shrink-0`} />
                                  <span className="truncate font-medium text-gray-200">
                                    {format(new Date(event.startTime), 'h:mma')} {event.title}
                                  </span>
                                </div>
                                {event.case && (
                                  <div className="text-[9px] text-gray-400 truncate pl-3">
                                    {event.case.caseNumber}/{event.case.caseYear} - {event.case.caseType === "other" && (event.case as any).customCaseType ? (event.case as any).customCaseType : event.case.caseType}
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <div className="text-[10px] text-gray-400 font-medium px-2">
                            +{dayEvents.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Legend - Sticky & Interactive */}
        <div className="sticky bottom-4 mt-4 bg-[#3A3A3A] rounded-none p-4 border-0 shadow-2xl z-10">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">{t('eventTypes')}</h3>
            <Button
              onClick={clearAllFilters}
              variant="ghost"
              size="sm"
              className={`text-xs px-3 py-1 h-7 rounded-full transition-all ${
                activeEventTypes.length === 0
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              All
            </Button>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => toggleEventTypeFilter('hearing')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all cursor-pointer ${
                activeEventTypes.includes('hearing')
                  ? 'bg-blue-600 text-white shadow-lg scale-105'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${legendColors.hearing} shadow-sm`} />
              <span className="text-sm font-medium">{t('hearing')}</span>
            </button>
            <button
              onClick={() => toggleEventTypeFilter('meeting')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all cursor-pointer ${
                activeEventTypes.includes('meeting')
                  ? 'bg-green-600 text-white shadow-lg scale-105'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${legendColors.meeting} shadow-sm`} />
              <span className="text-sm font-medium">{t('meeting')}</span>
            </button>
            <button
              onClick={() => toggleEventTypeFilter('deadline')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all cursor-pointer ${
                activeEventTypes.includes('deadline')
                  ? 'bg-yellow-600 text-white shadow-lg scale-105'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${legendColors.deadline} shadow-sm`} />
              <span className="text-sm font-medium">{t('deadline')}</span>
            </button>
            <button
              onClick={() => toggleEventTypeFilter('urgent')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all cursor-pointer ${
                activeEventTypes.includes('urgent')
                  ? 'bg-red-600 text-white shadow-lg scale-105'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${legendColors.urgent} shadow-sm`} />
              <span className="text-sm font-medium">{t('urgent')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Create Event Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent className="sm:max-w-[600px] bg-[#3A3A3A] border-gray-700 text-white max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b border-gray-700 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <Plus className="h-5 w-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl text-white">{t('addEvent')}</DialogTitle>
                <DialogDescription className="text-gray-400 text-sm">
                  {t('createNewEvent')}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleCreateEvent} className="space-y-6 pt-4">
            {/* Event Details Section */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                {t('eventDetails').toUpperCase()}
              </h3>
              
              <div>
                <Label htmlFor="title" className="text-gray-300 font-medium">{t('title')} *</Label>
                <Input 
                  id="title" 
                  name="title" 
                  required 
                  placeholder={t('enterEventTitle')}
                  className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="eventType" className="text-gray-300 font-medium">{t('eventType')} *</Label>
                  <Select name="eventType" required>
                    <SelectTrigger className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white focus:border-blue-500">
                      <SelectValue placeholder={t('selectEventType')} />
                    </SelectTrigger>
                    <SelectContent className="bg-[#3A3A3A] border-gray-700">
                      <SelectItem value="hearing" className="text-white hover:bg-gray-700">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          {t('hearing')}
                        </div>
                      </SelectItem>
                      <SelectItem value="meeting" className="text-white hover:bg-gray-700">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500"></div>
                          {t('meeting')}
                        </div>
                      </SelectItem>
                      <SelectItem value="deadline" className="text-white hover:bg-gray-700">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-red-500"></div>
                          {t('deadline')}
                        </div>
                      </SelectItem>
                      <SelectItem value="other" className="text-white hover:bg-gray-700">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                          {t('other')}
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="caseId" className="text-gray-300 font-medium">{t('case')} <span className="text-gray-500 text-xs">(optional)</span></Label>
                  <div className="relative mt-1.5">
                    <Input
                      type="text"
                      placeholder={t('searchOrTypeCaseNumber')}
                      value={caseSearch}
                      onChange={(e) => setCaseSearch(e.target.value)}
                      className="bg-[#2D2D2D] border-gray-600 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500"
                    />
                    <input type="hidden" name="caseId" value={selectedCaseId} />
                    {caseSearch && (
                      <div className="absolute z-50 w-full mt-1 max-h-[200px] overflow-y-auto bg-[#3A3A3A] border border-gray-700 rounded-md shadow-lg">
                        {cases
                          ?.filter((c) => {
                            const searchLower = caseSearch.toLowerCase();
                            return (
                              (c.caseNumber?.toLowerCase().includes(searchLower) ?? false) ||
                              c.caseYear.toString().includes(searchLower) ||
                              c.caseType.toLowerCase().includes(searchLower) ||
                              (c.title && c.title.toLowerCase().includes(searchLower))
                            );
                          })
                          .map((c) => (
                            <div
                              key={c.id}
                              onClick={() => {
                                setSelectedCaseId(c.id);
                                setCaseSearch(`${c.caseNumber || 'N/A'}/${c.caseYear} - ${c.caseType === "other" && (c as any).customCaseType ? (c as any).customCaseType : c.caseType}`);
                              }}
                              className="px-3 py-2 cursor-pointer hover:bg-gray-700 border-b border-gray-700 last:border-b-0"
                            >
                              <div className="flex flex-col gap-1">
                                <div className="font-semibold text-sm text-white">
                                  {c.caseNumber || 'N/A'}/{c.caseYear}
                                </div>
                                <div className="text-xs text-gray-400">
                                  {c.caseType === "other" && (c as any).customCaseType ? (c as any).customCaseType : c.caseType} {c.title ? `- ${c.title}` : ''}
                                </div>
                              </div>
                            </div>
                          ))}
                        {cases?.filter((c) => {
                          const searchLower = caseSearch.toLowerCase();
                          return (
                            (c.caseNumber?.toLowerCase().includes(searchLower) ?? false) ||
                            c.caseYear.toString().includes(searchLower) ||
                            c.caseType.toLowerCase().includes(searchLower) ||
                            (c.title && c.title.toLowerCase().includes(searchLower))
                          );
                        }).length === 0 && (
                          <div className="px-3 py-2 text-sm text-gray-500">
                            No cases found
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Date & Time Section */}
            <div className="space-y-4 pt-2 border-t border-gray-700">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide flex items-center gap-2">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t('dateTime').toUpperCase()}
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate" className="text-gray-300 font-medium">{t('startDate')} *</Label>
                  <Input 
                    id="startDate" 
                    name="startDate" 
                    type="date" 
                    required 
                    className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <Label htmlFor="startTime" className="text-gray-300 font-medium">{t('startTime')} *</Label>
                  <Input 
                    id="startTime" 
                    name="startTime" 
                    type="time" 
                    required 
                    className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="endDate" className="text-gray-300 font-medium">{t('endDate')} <span className="text-gray-500 text-xs">(optional)</span></Label>
                  <Input 
                    id="endDate" 
                    name="endDate" 
                    type="date" 
                    className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <Label htmlFor="endTime" className="text-gray-300 font-medium">{t('endTime')} <span className="text-gray-500 text-xs">(optional)</span></Label>
                  <Input 
                    id="endTime" 
                    name="endTime" 
                    type="time" 
                    className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Additional Details Section */}
            <div className="space-y-4 pt-2 border-t border-gray-700">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide flex items-center gap-2">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t('additionalDetails').toUpperCase()}
              </h3>
              
              <div>
                <Label htmlFor="location" className="text-gray-300 font-medium">{t('location')}</Label>
                <Input 
                  id="location" 
                  name="location" 
                  placeholder={t('enterEventLocation')}
                  className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div>
                <Label htmlFor="meetingLink" className="text-gray-300 font-medium">{t('onlineMeetingLink')}</Label>
                <Input 
                  id="meetingLink" 
                  name="meetingLink" 
                  type="url"
                  placeholder={t('addOnlineMeetingLink')}
                  className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-gray-300 font-medium">{t('description')}</Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  rows={3} 
                  placeholder={t('addEventDescription')}
                  className="mt-1.5 bg-[#2D2D2D] border-gray-600 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t border-gray-700">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
                className="bg-transparent border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
              >
                {t('cancel')}
              </Button>
              <Button 
                type="submit" 
                disabled={createEvent.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
              >
                {createEvent.isPending ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('creating')}
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('create')}
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Event Details Dialog */}
      <Dialog open={eventDetailsOpen} onOpenChange={setEventDetailsOpen}>
        <DialogContent className="sm:max-w-[500px] bg-[#5f6368] border-0 text-white p-0">
          {selectedEvent && (
            <>
              <DialogTitle className="sr-only">{selectedEvent.title}</DialogTitle>
              {/* Header with colored indicator */}
              <div className="flex items-start gap-4 p-6 pb-4">
                <div className={`w-2 h-2 rounded-full ${getEventDotColor(selectedEvent.eventType)} mt-2`} />
                <div className="flex-1">
                  <h2 className="text-2xl font-normal text-white mb-1">{selectedEvent.title}</h2>
                  <div className="text-sm text-gray-300">
                    {format(new Date(selectedEvent.startTime), 'EEEE, MMMM d')} · {format(new Date(selectedEvent.startTime), 'h:mm a')} – {format(new Date(selectedEvent.endTime), 'h:mm a')}
                  </div>
                  {selectedEvent.eventType !== 'other' && (
                    <div className="text-sm text-gray-300 mt-1 capitalize">{selectedEvent.eventType}</div>
                  )}
                  {/* Linked Case in Header */}
                  {selectedEvent.case && (
                    <Link href={`/cases?id=${selectedEvent.case.id}`}>
                      <div className="mt-2 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 cursor-pointer">
                        <FileText className="h-4 w-4" />
                        <span>Case {selectedEvent.case.caseNumber}/{selectedEvent.case.caseYear}</span>
                      </div>
                    </Link>
                  )}
                </div>
              </div>

              <div className="px-6 pb-4 space-y-3">
                {/* Description */}
                {selectedEvent.description && (
                  <div className="flex items-start gap-4">
                    <FileText className="h-5 w-5 text-gray-300 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-gray-200 whitespace-pre-wrap">{selectedEvent.description}</div>
                    </div>
                  </div>
                )}

                {/* Location */}
                {selectedEvent.location && (
                  <div className="flex items-start gap-4">
                    <MapPin className="h-5 w-5 text-gray-300 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-gray-200">{selectedEvent.location}</div>
                    </div>
                  </div>
                )}

                {/* Reminder notification */}
                {selectedEvent.reminderMinutes && (
                  <div className="flex items-start gap-4">
                    <Clock className="h-5 w-5 text-gray-300 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-sm text-gray-200">
                        {selectedEvent.reminderMinutes} minutes before
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between items-center px-6 py-4 border-t border-gray-600">
                <Button
                  onClick={handleDeleteEvent}
                  variant="ghost"
                  className="text-gray-200 hover:bg-gray-600 hover:text-white"
                  disabled={deleteEvent.isPending}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {deleteEvent.isPending ? 'Deleting...' : 'Delete'}
                </Button>
                <div className="flex gap-2">
                  <Button
                    onClick={handleEditEvent}
                    variant="ghost"
                    className="text-gray-200 hover:bg-gray-600 hover:text-white"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    onClick={() => setEventDetailsOpen(false)}
                    variant="ghost"
                    className="text-gray-200 hover:bg-gray-600 hover:text-white"
                  >
                    Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Event Dialog - Google Calendar Style */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[700px] bg-[#303134] border-0 text-white p-0 max-h-[90vh] overflow-y-auto">
          {selectedEvent && (
            <>
              <DialogTitle className="sr-only">Edit {selectedEvent.title}</DialogTitle>
              <form onSubmit={handleUpdateEvent}>
                {/* Header */}
                <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-700">
                  <input
                    type="text"
                    name="title"
                    defaultValue={selectedEvent.title}
                    className="text-2xl font-normal bg-transparent border-none outline-none text-white w-full"
                    placeholder="Add title"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={updateEvent.isPending}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6"
                  >
                    {updateEvent.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>

                <div className="p-6 space-y-4">
                  {/* Date and Time */}
                  <div className="flex items-start gap-4">
                    <Clock className="h-5 w-5 text-gray-400 mt-3" />
                    <div className="flex-1 space-y-3">
                      <div className="flex gap-3 items-center">
                        <input
                          type="date"
                          name="startDate"
                          defaultValue={format(new Date(selectedEvent.startTime), 'yyyy-MM-dd')}
                          className="bg-[#3c4043] border border-gray-600 rounded px-3 py-2 text-white"
                          required
                        />
                        <input
                          type="time"
                          name="startTime"
                          defaultValue={format(new Date(selectedEvent.startTime), 'HH:mm')}
                          className="bg-[#3c4043] border border-gray-600 rounded px-3 py-2 text-white"
                          required
                        />
                        <span className="text-gray-400">to</span>
                        <input
                          type="time"
                          name="endTime"
                          defaultValue={format(new Date(selectedEvent.endTime), 'HH:mm')}
                          className="bg-[#3c4043] border border-gray-600 rounded px-3 py-2 text-white"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Event Type */}
                  <div className="flex items-start gap-4">
                    <CalendarIcon className="h-5 w-5 text-gray-400 mt-3" />
                    <div className="flex-1">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center gap-2 p-3 bg-[#3c4043] border border-gray-600 rounded cursor-pointer hover:bg-[#484a4d] transition-colors">
                          <input type="radio" name="eventType" value="hearing" defaultChecked={selectedEvent.eventType === 'hearing'} className="sr-only peer" />
                          <div className="w-3 h-3 rounded-full bg-blue-500 peer-checked:ring-2 peer-checked:ring-blue-400 peer-checked:ring-offset-2 peer-checked:ring-offset-[#3c4043]"></div>
                          <span className="text-white">{t('hearing')}</span>
                        </label>
                        <label className="flex items-center gap-2 p-3 bg-[#3c4043] border border-gray-600 rounded cursor-pointer hover:bg-[#484a4d] transition-colors">
                          <input type="radio" name="eventType" value="meeting" defaultChecked={selectedEvent.eventType === 'meeting'} className="sr-only peer" />
                          <div className="w-3 h-3 rounded-full bg-green-500 peer-checked:ring-2 peer-checked:ring-green-400 peer-checked:ring-offset-2 peer-checked:ring-offset-[#3c4043]"></div>
                          <span className="text-white">{t('meeting')}</span>
                        </label>
                        <label className="flex items-center gap-2 p-3 bg-[#3c4043] border border-gray-600 rounded cursor-pointer hover:bg-[#484a4d] transition-colors">
                          <input type="radio" name="eventType" value="deadline" defaultChecked={selectedEvent.eventType === 'deadline'} className="sr-only peer" />
                          <div className="w-3 h-3 rounded-full bg-red-500 peer-checked:ring-2 peer-checked:ring-red-400 peer-checked:ring-offset-2 peer-checked:ring-offset-[#3c4043]"></div>
                          <span className="text-white">{t('deadline')}</span>
                        </label>
                        <label className="flex items-center gap-2 p-3 bg-[#3c4043] border border-gray-600 rounded cursor-pointer hover:bg-[#484a4d] transition-colors">
                          <input type="radio" name="eventType" value="other" defaultChecked={selectedEvent.eventType === 'other'} className="sr-only peer" />
                          <div className="w-3 h-3 rounded-full bg-purple-500 peer-checked:ring-2 peer-checked:ring-purple-400 peer-checked:ring-offset-2 peer-checked:ring-offset-[#3c4043]"></div>
                          <span className="text-white">Other</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="flex items-start gap-4">
                    <FileText className="h-5 w-5 text-gray-400 mt-3" />
                    <div className="flex-1">
                      <Textarea
                        name="description"
                        defaultValue={selectedEvent.description || ''}
                        placeholder="Add description"
                        className="bg-[#3c4043] border-gray-600 text-white min-h-[100px]"
                      />
                    </div>
                  </div>

                  {/* Meeting Link */}
                  <div className="flex items-start gap-4">
                    <svg className="h-5 w-5 text-gray-400 mt-3" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
                    </svg>
                    <div className="flex-1">
                      <input
                        type="url"
                        name="meetingLink"
                        defaultValue={selectedEvent.meetingLink || ''}
                        placeholder={t('addOnlineMeetingLink')}
                        className="w-full bg-[#3c4043] border border-gray-600 rounded px-3 py-2 text-white"
                      />
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-4">
                    <MapPin className="h-5 w-5 text-gray-400 mt-3" />
                    <div className="flex-1">
                      <input
                        type="text"
                        name="location"
                        defaultValue={selectedEvent.location || ''}
                        placeholder="Add location"
                        className="w-full bg-[#3c4043] border border-gray-600 rounded px-3 py-2 text-white"
                      />
                    </div>
                  </div>

                  {/* Reminder */}
                  <div className="flex items-start gap-4">
                    <svg className="h-5 w-5 text-gray-400 mt-3" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/>
                    </svg>
                    <div className="flex-1">
                      <div className="flex gap-2 items-center">
                        <span className="text-gray-300">Notification</span>
                        <input
                          type="number"
                          name="reminderMinutes"
                          defaultValue={selectedEvent.reminderMinutes || 60}
                          min="0"
                          className="bg-[#3c4043] border border-gray-600 rounded px-3 py-2 text-white w-20"
                        />
                        <span className="text-gray-300">minutes before</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 p-6 border-t border-gray-700">
                  <Button
                    type="button"
                    onClick={() => setEditDialogOpen(false)}
                    variant="ghost"
                    className="text-gray-300 hover:bg-gray-700"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

