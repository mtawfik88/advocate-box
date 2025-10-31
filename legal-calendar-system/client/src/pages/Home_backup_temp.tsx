import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, differenceInDays, addWeeks } from "date-fns";
import { AlertTriangle, Calendar, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from 'react-i18next';
import { formatLocalizedDate, formatRelativeDate, translateEventType, getLocalizedDayName } from "@/lib/dateUtils";

export default function Home() {
  const { t } = useTranslation();
  const { data: firm } = trpc.firm.get.useQuery();
  const { data: cases } = trpc.cases.list.useQuery({ limit: 100 });
  const { data: allEvents } = trpc.events.list.useQuery({
    limit: 100,
  });

  // Filter upcoming events on the client side
  const upcomingEvents = allEvents?.filter(
    (e) => new Date(e.startTime) >= new Date() && e.status === "scheduled"
  ).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()).slice(0, 10);

  // Filter deadline events within one week
  const oneWeekFromNow = addWeeks(new Date(), 1);
  const upcomingDeadlines = allEvents?.filter(
    (e) => {
      const eventDate = new Date(e.startTime);
      const now = new Date();
      return e.eventType === "deadline" && 
             e.status === "scheduled" &&
             eventDate >= now && 
             eventDate <= oneWeekFromNow;
    }
  ).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()) || [];

  const activeCases = cases?.filter((c) => c.status === "active").length || 0;
  const totalCases = cases?.length || 0;
  const upcomingEventsCount = upcomingEvents?.length || 0;
  const overdueTasks = 0; // Placeholder for future implementation

  return (
    <div className="space-y-8 p-8">
      {/* Page Title */}
      <div>
        <h1 className="text-5xl font-bold tracking-tight text-gray-900">
          {t('dashboard')}
        </h1>
      </div>

      {/* Stats Cards - Google Colors */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Cases - Blue */}
        <Card className="bg-[#4285F4] border-0 shadow-lg">
          <CardContent className="p-8">
            <div className="text-6xl font-bold text-white mb-2">{totalCases}</div>
            <p className="text-white text-lg font-medium">
              {t('totalCases')}
            </p>
          </CardContent>
        </Card>

        {/* Active Cases - Teal */}
        <Card className="bg-teal-500 border-0 shadow-lg">
          <CardContent className="p-8">
            <div className="text-6xl font-bold text-white mb-2">{activeCases}</div>
            <p className="text-white text-lg font-medium">
              {t('activeCases')}
            </p>
          </CardContent>
        </Card>

        {/* Upcoming Events - Red */}
        <Card className="bg-[#EA4335] border-0 shadow-lg">
          <CardContent className="p-8">
            <div className="text-6xl font-bold text-white mb-2">{upcomingEventsCount}</div>
            <p className="text-white text-lg font-medium">
              {t('upcomingEvents')}
            </p>
          </CardContent>
        </Card>

        {/* Overdue Tasks - Purple */}
        <Card className="bg-[#9333EA] border-0 shadow-lg">
          <CardContent className="p-8">
            <div className="text-6xl font-bold text-white mb-2">{overdueTasks}</div>
            <p className="text-white text-lg font-medium">
              {t('overdueTasks')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Deadlines Card - Calm Design */}
      {
        <Card className="border border-blue-200 shadow-sm bg-white">
          <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-500 rounded-lg">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl font-semibold text-gray-800">
                  {t('upcomingDeadlines')}
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  {upcomingDeadlines.length > 0 ? t('deadlineCount', { count: upcomingDeadlines.length }) : t('next7Days')}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingDeadlines.map((deadline) => {
                const daysUntil = differenceInDays(new Date(deadline.startTime), new Date());
                const isUrgent = daysUntil <= 2;
                
                return (
                  <div 
                    key={deadline.id}
                    className={`p-4 rounded-lg border ${
                      isUrgent 
                        ? 'bg-amber-50 border-amber-300' 
                        : 'bg-gray-50 border-gray-200'
                    } hover:shadow-sm transition-shadow`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="h-5 w-5 text-blue-600" />
                          <h3 className="font-semibold text-base text-gray-900">
                            {deadline.title}
                          </h3>
                          {isUrgent && (
                            <Badge className="ml-2 bg-amber-500 text-white hover:bg-amber-600">
                              {t('soon')}
                            </Badge>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mt-3">
                          <div>
                            <p className="text-sm text-gray-600 font-medium">{t('dueDate')}</p>
                            <p className="text-base font-semibold text-gray-900">
                              {getLocalizedDayName(deadline.startTime)}, {formatLocalizedDate(deadline.startTime, 'full')}
                            </p>
                            <p className={`text-sm font-medium ${
                              isUrgent ? 'text-amber-700' : 'text-blue-600'
                            }`}>
                              {formatRelativeDate(deadline.startTime)}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-600 font-medium">{t('caseDetails')}</p>
                            <p className="text-base font-semibold text-gray-900">
                              Case #{deadline.case?.caseNumber || '—'}
                            </p>
                            <p className="text-sm text-gray-700">
                              {deadline.case?.clientName || '—'}
                            </p>
                          </div>
                        </div>
                        
                        {deadline.description && (
                          <div className="mt-3 p-3 bg-white/50 rounded border border-gray-200">
                            <div className="flex items-start gap-2">
                              <FileText className="h-4 w-4 text-gray-500 mt-0.5" />
                              <p className="text-sm text-gray-700">{deadline.description}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {upcomingDeadlines.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="h-12 w-12 text-blue-200 mx-auto mb-3" />
                <p className="text-base font-medium text-gray-600">{t('noDeadlines')}</p>
                <p className="text-sm text-gray-400 mt-1">{t('allClear')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      }

      {/* Upcoming Events Table */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-6">{t('upcomingEvents')}</h2>
        
        <Card className="shadow-sm border">
          <CardContent className="p-0">
            {upcomingEvents && upcomingEvents.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-6 font-semibold text-gray-900 text-lg">{t('date')}</th>
                      <th className="text-left p-6 font-semibold text-gray-900 text-lg">{t('caseNumber')}</th>
                      <th className="text-left p-6 font-semibold text-gray-900 text-lg">{t('eventType')}</th>
                      <th className="text-left p-6 font-semibold text-gray-900 text-lg">{t('clientName')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingEvents.map((event, index) => (
                      <tr
                        key={event.id}
                        className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-blue-50/30 transition-colors`}
                      >
                        <td className="p-6 text-gray-900 text-base">
                          {formatLocalizedDate(event.startTime, 'full')}
                        </td>
                        <td className="p-6 text-gray-900 text-base">
                          {event.case?.caseNumber || "—"}
                        </td>
                        <td className="p-6 text-gray-900 text-base">
                          {translateEventType(event.eventType)}
                        </td>
                        <td className="p-6 text-gray-900 text-base">
                          {event.case?.clientName || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-16 text-gray-400">
                <p className="text-lg font-medium text-gray-500">{t('noUpcomingEvents')}</p>
                <p className="text-sm text-gray-400 mt-2">{t('noEventsMessage')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

