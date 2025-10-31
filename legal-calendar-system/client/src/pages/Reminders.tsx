import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from 'react-i18next';
import { formatLocalizedDate } from "@/lib/dateUtils";
import { Link } from "wouter";
import { 
  Bell, 
  Plus, 
  Search, 
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  MoreVertical,
  Edit,
  Trash2
} from "lucide-react";
import { format, differenceInDays, isPast, isToday } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Reminders() {
  const { t } = useTranslation();
  const { data: reminders, refetch: refetchReminders } = trpc.reminders.list.useQuery();
  const { data: cases } = trpc.cases.list.useQuery({ limit: 1000 });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<any>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    dueDate: "",
    dueTime: "09:00",
    priority: "medium",
    caseId: "none",
  });

  const createReminder = trpc.reminders.create.useMutation({
    onSuccess: () => {
      refetchReminders();
      setCreateDialogOpen(false);
      resetForm();
    },
  });

  const updateReminderStatus = trpc.reminders.updateStatus.useMutation({
    onSuccess: () => {
      refetchReminders();
    },
  });

  const deleteReminder = trpc.reminders.delete.useMutation({
    onSuccess: () => {
      refetchReminders();
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      message: "",
      dueDate: "",
      dueTime: "09:00",
      priority: "medium",
      caseId: "none",
    });
    setEditingReminder(null);
  };

  const handleEditReminder = (reminder: any) => {
    const dueDate = new Date(reminder.dueDate);
    setFormData({
      title: reminder.title,
      message: reminder.message || "",
      dueDate: format(dueDate, 'yyyy-MM-dd'),
      dueTime: format(dueDate, 'HH:mm'),
      priority: reminder.priority,
      caseId: reminder.caseId || "none",
    });
    setEditingReminder(reminder);
    setCreateDialogOpen(true);
  };

  const handleCreateReminder = async () => {
    if (!formData.title || !formData.dueDate) return;

    const [hours, minutes] = formData.dueTime.split(':').map(Number);
    const dueDate = new Date(formData.dueDate);
    dueDate.setHours(hours, minutes, 0, 0);

    const selectedCase = cases?.find(c => c.id === formData.caseId);

    const hasCase = formData.caseId && formData.caseId !== "none";
    
    const reminderData: any = {
      reminderType: "custom" as const,
      title: formData.title,
      message: formData.message,
      dueDate: dueDate,
      priority: formData.priority as "low" | "medium" | "high" | "urgent",
    };
    
    // Only include optional fields if they have values
    if (hasCase) {
      reminderData.relatedEntityType = "case";
      reminderData.relatedEntityId = formData.caseId;
      if (selectedCase) {
        reminderData.metadata = {
          caseNumber: selectedCase.caseNumber,
          caseYear: selectedCase.caseYear,
          caseType: selectedCase.caseType,
        };
      }
    }
    
    if (editingReminder) {
      // TODO: Implement update functionality
      // For now, just close the dialog
      setCreateDialogOpen(false);
      resetForm();
    } else {
      await createReminder.mutateAsync(reminderData);
    }
  };

  const handleReminderAction = async (reminderId: string, action: 'completed' | 'dismissed') => {
    await updateReminderStatus.mutateAsync({
      id: reminderId,
      status: action,
    });
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (confirm(t('confirmDeleteReminder'))) {
      await deleteReminder.mutateAsync({ id: reminderId });
    }
  };

  // Filter reminders
  const filteredReminders = reminders?.filter(reminder => {
    const matchesSearch = !searchQuery || 
      reminder.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reminder.message?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || reminder.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || reminder.priority === priorityFilter;
    
    // Quick filter from statistics cards
    let matchesQuickFilter = true;
    if (quickFilter) {
      const dueDate = new Date(reminder.dueDate);
      switch (quickFilter) {
        case "active":
          matchesQuickFilter = reminder.status === "active";
          break;
        case "completed":
          matchesQuickFilter = reminder.status === "completed";
          break;
        case "dueToday":
          matchesQuickFilter = reminder.status === "active" && isToday(dueDate);
          break;
        case "overdue":
          matchesQuickFilter = reminder.status === "active" && isPast(dueDate) && !isToday(dueDate);
          break;
        case "all":
          matchesQuickFilter = true;
          break;
      }
    } else {
      // By default, hide completed and dismissed reminders unless explicitly filtered
      matchesQuickFilter = reminder.status !== "completed" && reminder.status !== "dismissed";
    }
    
    return matchesSearch && matchesStatus && matchesPriority && matchesQuickFilter;
  }) || [];

  // Calculate statistics
  const stats = {
    total: reminders?.filter(r => r.status !== "completed" && r.status !== "dismissed").length || 0,
    active: reminders?.filter(r => r.status === "active").length || 0,
    completed: reminders?.filter(r => r.status === "completed").length || 0,
    overdue: reminders?.filter(r => 
      r.status === "active" && isPast(new Date(r.dueDate)) && !isToday(new Date(r.dueDate))
    ).length || 0,
    dueToday: reminders?.filter(r => 
      r.status === "active" && isToday(new Date(r.dueDate))
    ).length || 0,
  };

  const getReminderStatusColor = (reminder: any) => {
    if (reminder.status === "completed") return "border-green-500";
    if (reminder.status === "dismissed") return "border-gray-300";
    
    // Color based on priority
    switch (reminder.priority) {
      case "urgent": return "border-red-500";
      case "high": return "border-orange-500";
      case "medium": return "border-blue-500";
      case "low": return "border-gray-400";
      default: return "border-blue-500";
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case "urgent": return "bg-red-100 text-red-700";
      case "high": return "bg-orange-100 text-orange-700";
      case "medium": return "bg-blue-100 text-blue-700";
      case "low": return "bg-gray-100 text-gray-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                {t('reminders')}
              </h1>
              <p className="text-gray-600 mt-2 flex items-center gap-2">
                <Bell className="h-4 w-4" />
                {t('manageReminders')}
              </p>
            </div>
            <Button 
              onClick={() => {
                resetForm();
                setCreateDialogOpen(true);
              }} 
              className="gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all"
              size="lg"
            >
              <Plus className="h-5 w-5" />
              {t('createReminder')}
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid gap-4 md:grid-cols-5">
          <Card 
            className="border-2 border-gray-300 rounded-3xl shadow-sm hover:shadow-md transition-all bg-gray-100/60 backdrop-blur-md cursor-pointer"
            onClick={() => setQuickFilter(quickFilter === "all" ? null : "all")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{t('totalReminders')}</p>
                  <p className="text-3xl font-bold text-black mt-1">{stats.total}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl">
                  <Bell className="h-8 w-8 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="border-2 border-gray-300 rounded-3xl shadow-sm hover:shadow-md transition-all bg-gray-100/60 backdrop-blur-md cursor-pointer"
            onClick={() => setQuickFilter(quickFilter === "active" ? null : "active")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{t('activeReminders')}</p>
                  <p className="text-3xl font-bold text-black mt-1">{stats.active}</p>
                </div>
                <div className="p-3 bg-indigo-50 rounded-xl">
                  <Clock className="h-8 w-8 text-indigo-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="border-2 border-gray-300 rounded-3xl shadow-sm hover:shadow-md transition-all bg-gray-100/60 backdrop-blur-md cursor-pointer"
            onClick={() => setQuickFilter(quickFilter === "dueToday" ? null : "dueToday")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{t('dueToday')}</p>
                  <p className="text-3xl font-bold text-black mt-1">{stats.dueToday}</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-xl">
                  <AlertCircle className="h-8 w-8 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="border-2 border-gray-300 rounded-3xl shadow-sm hover:shadow-md transition-all bg-gray-100/60 backdrop-blur-md cursor-pointer"
            onClick={() => setQuickFilter(quickFilter === "overdue" ? null : "overdue")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{t('overdue')}</p>
                  <p className="text-3xl font-bold text-black mt-1">{stats.overdue}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-xl">
                  <XCircle className="h-8 w-8 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="border-2 border-gray-300 rounded-3xl shadow-sm hover:shadow-md transition-all bg-gray-100/60 backdrop-blur-md cursor-pointer"
            onClick={() => setQuickFilter(quickFilter === "completed" ? null : "completed")}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{t('completed')}</p>
                  <p className="text-3xl font-bold text-black mt-1">{stats.completed}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-xl">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="shadow-lg border-gray-100">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder={t('searchReminders')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder={t('filterByStatus')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('allStatuses')}</SelectItem>
                  <SelectItem value="active">{t('active')}</SelectItem>
                  <SelectItem value="snoozed">{t('snoozed')}</SelectItem>
                  <SelectItem value="completed">{t('completed')}</SelectItem>
                  <SelectItem value="dismissed">{t('dismissed')}</SelectItem>
                </SelectContent>
              </Select>

              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder={t('filterByPriority')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('allPriorities')}</SelectItem>
                  <SelectItem value="urgent">{t('urgent')}</SelectItem>
                  <SelectItem value="high">{t('high')}</SelectItem>
                  <SelectItem value="medium">{t('medium')}</SelectItem>
                  <SelectItem value="low">{t('low')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Reminders List */}
        <div className="space-y-4">
          {filteredReminders.length === 0 ? (
            <Card className="shadow-lg">
              <CardContent className="py-16">
                <div className="text-center">
                  <div className="p-4 bg-gray-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                    <Bell className="h-10 w-10 text-gray-400" />
                  </div>
                  <p className="text-gray-600 text-lg mb-4">{t('noRemindersFound')}</p>
                  <Button 
                    variant="outline" 
                    size="lg"
                    onClick={() => {
                      resetForm();
                      setCreateDialogOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('createFirstReminder')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            filteredReminders.map((reminder) => {
              const dueDate = new Date(reminder.dueDate);
              const daysUntil = differenceInDays(dueDate, new Date());
              const statusColor = getReminderStatusColor(reminder);

              return (
                <Card key={reminder.id} className={`border ${statusColor} rounded-xl shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-slate-50 to-white`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-3 flex-wrap">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {reminder.title}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityBadgeColor(reminder.priority)}`}>
                            {t(reminder.priority)}
                          </span>
                          {reminder.caseNumber && reminder.caseYear && (
                            <span className="px-3 py-1 rounded-full text-xs font-medium border border-gray-300 bg-white text-gray-700">
                              {reminder.caseNumber}/{reminder.caseYear}
                            </span>
                          )}
                          {reminder.caseType && (
                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                              {reminder.caseType === "other" && (reminder as any).customCaseType 
                                ? (reminder as any).customCaseType 
                                : t(reminder.caseType)}
                            </span>
                          )}
                        </div>
                        
                        {reminder.message && (
                          <>
                            <div className="border-t border-gray-200 my-3"></div>
                            <p className="text-gray-600 mb-3 text-sm">{reminder.message}</p>
                          </>
                        )}
                        
                        <div className="border-t border-gray-200 pt-3 mt-3">
                          <div className="flex items-center gap-6 text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                              <CalendarIcon className="h-4 w-4" />
                              <span className="font-medium">{formatLocalizedDate(dueDate, 'full')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              <span className="font-medium">{format(dueDate, 'h:mm a')}</span>
                            </div>
                            {reminder.status === "active" && (
                              <span className="px-2 py-1 rounded-full text-xs font-medium border border-gray-300 bg-white text-gray-600">
                                {isPast(dueDate) && !isToday(dueDate) 
                                  ? t('overdue')
                                  : isToday(dueDate)
                                  ? t('dueToday')
                                  : daysUntil === 1
                                  ? t('dueTomorrow')
                                  : t('inDays', { count: daysUntil })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {reminder.status === "active" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => handleReminderAction(reminder.id, 'completed')}
                            >
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              {t('complete')}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                              onClick={() => handleReminderAction(reminder.id, 'dismissed')}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              {t('dismiss')}
                            </Button>
                          </>
                        )}
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditReminder(reminder)}>
                              <Edit className="h-4 w-4 mr-2" />
                              {t('edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeleteReminder(reminder.id)} className="text-red-600">
                              <Trash2 className="h-4 w-4 mr-2" />
                              {t('delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        
                        {reminder.caseId && (
                          <Link href={`/app/cases/${reminder.caseId}`}>
                            <Button size="sm" variant="outline" className="hover:bg-blue-50">
                              {t('viewCase')}
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Create/Edit Reminder Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>{editingReminder ? t('editReminder') : t('createReminder')}</DialogTitle>
              <DialogDescription>
                {t('createReminderDescription')}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">{t('title')} *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder={t('reminderTitlePlaceholder')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">{t('message')}</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder={t('reminderMessagePlaceholder')}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dueDate">{t('dueDate')} *</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dueTime">{t('dueTime')}</Label>
                  <Input
                    id="dueTime"
                    type="time"
                    value={formData.dueTime}
                    onChange={(e) => setFormData({ ...formData, dueTime: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">{t('priority')}</Label>
                <Select 
                  value={formData.priority} 
                  onValueChange={(value) => setFormData({ ...formData, priority: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">{t('low')}</SelectItem>
                    <SelectItem value="medium">{t('medium')}</SelectItem>
                    <SelectItem value="high">{t('high')}</SelectItem>
                    <SelectItem value="urgent">{t('urgent')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="case">{t('linkedCase')} ({t('optional')})</Label>
                <Select 
                  value={formData.caseId} 
                  onValueChange={(value) => setFormData({ ...formData, caseId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('selectCase')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t('noCase')}</SelectItem>
                    {cases?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.caseNumber}/{c.caseYear} - {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setCreateDialogOpen(false);
                resetForm();
              }}>
                {t('cancel')}
              </Button>
              <Button 
                onClick={handleCreateReminder}
                disabled={!formData.title || !formData.dueDate || createReminder.isPending}
              >
                {createReminder.isPending ? t('creating') : editingReminder ? t('save') : t('createReminder')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

