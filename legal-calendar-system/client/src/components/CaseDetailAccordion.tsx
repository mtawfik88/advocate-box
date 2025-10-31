import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, FileText, History, MessageSquare, Bell, ChevronDown, Plus, Edit, Trash2, Upload, Link2, DollarSign, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { formatLocalizedDate, translateEventType } from "@/lib/dateUtils";
import { NotesSection } from "./NotesSection";

interface CaseDetailAccordionProps {
  openAccordions: string[];
  toggleAccordion: (section: string) => void;
  events: any[];
  documents: any[];
  notes: any[];
  history: any[];
  caseUpdates: any[];
  relatedCases: any[];
  expenses: any[];
  totalExpenses?: number;
  relatedCasesTotalExpenses?: number;
  caseData: any;
  onScheduleEvent: () => void;
  onAddExpense: () => void;
  onEditExpense: (expense: any) => void;
  onDeleteExpense: (id: string) => void;
  onViewDocument: (url: string) => void;
  onCreateLinkedCase: () => void;
  onLinkCase: () => void;
  onEditEvent: (event: any) => void;
  onDeleteEvent: (id: string) => void;
  onAddUpdate: () => void;
  onEditUpdate: (update: any) => void;
  onDeleteUpdate: (id: string) => void;
  isEventDialogOpen: boolean;
  setIsEventDialogOpen: (open: boolean) => void;
  onAddDocument: () => void;
  onEditDocument: (doc: any) => void;
  onDeleteDocument: (id: string) => void;
  // Add more props as needed
}

export function CaseDetailAccordion({
  openAccordions,
  toggleAccordion,
  events,
  documents,
  notes,
  history,
  caseUpdates,
  relatedCases,
  expenses,
  totalExpenses,
  relatedCasesTotalExpenses,
  caseData,
  onScheduleEvent,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onViewDocument,
  onCreateLinkedCase,
  onLinkCase,
  onEditEvent,
  onDeleteEvent,
  onAddUpdate,
  onEditUpdate,
  onDeleteUpdate,
  isEventDialogOpen,
  setIsEventDialogOpen,
  onAddDocument,
  onEditDocument,
  onDeleteDocument,
}: CaseDetailAccordionProps) {
  const { t, i18n } = useTranslation();
  
  const accordionButtonClass = (section: string) => `
    inline-flex h-14 w-full flex-row items-center justify-between gap-3 rounded-lg border-2 border-transparent px-4 py-2 text-sm font-medium transition-all shadow-md
    bg-[#3a3d52] text-white/80 hover:text-white hover:border-orange-500 hover:shadow-lg
    active:scale-[0.98] active:shadow-sm cursor-pointer
    ${openAccordions.includes(section) ? 'bg-gradient-to-br from-red-500 to-pink-600 text-white border-red-400 shadow-xl scale-[1.02]' : ''}
  `;

  return (
    <div className="space-y-2">
      {/* Events Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('events')}
          className={accordionButtonClass('events')}
        >
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5" />
            <span>{t("events")} ({events?.length || 0})</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('events') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('events') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>{t("events")}</CardTitle>
                  <CardDescription>{t("caseEventsDescription")}</CardDescription>
                </div>
                <Button onClick={onScheduleEvent}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("scheduleEvent")}
                </Button>
              </CardHeader>
              <CardContent>
                {events && events.length > 0 ? (
                  <div className="space-y-3">
                    {events.map((event) => (
                      <div key={event.id} className="flex items-start gap-3 p-3 border rounded-lg">
                        <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium">{event.title}</p>
                            <Badge variant="outline" className="text-xs capitalize">
                              {translateEventType(event.eventType)}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatLocalizedDate(new Date(event.startTime), 'full')}
                            {event.endTime && (
                              <> - {format(new Date(event.endTime), "p")}</>
                            )}
                          </p>
                          {event.location && (
                            <p className="text-sm text-muted-foreground">📍 {event.location}</p>
                          )}
                          {event.description && (
                            <p className="text-sm text-muted-foreground mt-1">{event.description}</p>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEditEvent(event)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this event?")) {
                                onDeleteEvent(event.id);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground mb-4">No events scheduled</p>
                    <Button onClick={onScheduleEvent}>
                      <Plus className="mr-2 h-4 w-4" />
                      Schedule First Event
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Documents Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('documents')}
          className={accordionButtonClass('documents')}
        >
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5" />
            <span>{t("documents")} ({documents?.length || 0})</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('documents') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('documents') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Case Documents</CardTitle>
                    <CardDescription>All files and documents related to this case</CardDescription>
                  </div>
                  <Button onClick={onAddDocument} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    {t('addDocument')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {documents && documents.length > 0 ? (
                  <div className="space-y-3">
                    {/* Group documents by category */}
                    {[
                      { key: 'memorandum', label: t('memorandum') },
                      { key: 'document', label: t('document') },
                      { key: 'notification', label: t('notification') },
                      { key: 'expert_report', label: t('expertReport') },
                      { key: 'other', label: t('other') }
                    ].map(category => {
                      const categoryDocs = documents.filter(doc => doc.documentType === category.key);
                      if (categoryDocs.length === 0) return null;
                      
                      const isCategoryOpen = openAccordions.includes(`doc-${category.key}`);
                      
                      // Color scheme: Option 5 - Warm & Inviting
                      const categoryColors: Record<string, { bg: string; hover: string; text: string }> = {
                        memorandum: { bg: 'bg-[#1e3a8a]', hover: 'hover:bg-[#1e40af]', text: 'text-white' },
                        document: { bg: 'bg-[#65a30d]', hover: 'hover:bg-[#84cc16]', text: 'text-white' },
                        notification: { bg: 'bg-[#ea580c]', hover: 'hover:bg-[#f97316]', text: 'text-white' },
                        expert_report: { bg: 'bg-[#0f766e]', hover: 'hover:bg-[#14b8a6]', text: 'text-white' },
                        other: { bg: 'bg-[#78716c]', hover: 'hover:bg-[#a8a29e]', text: 'text-white' },
                      };
                      
                      const colors = categoryColors[category.key] || categoryColors.other;
                      
                      return (
                        <div key={category.key} className="border rounded-lg overflow-hidden shadow-sm">
                          <button
                            onClick={() => toggleAccordion(`doc-${category.key}`)}
                            className={`w-full flex items-center justify-between p-3 ${colors.bg} ${colors.hover} ${colors.text} transition-colors`}
                          >
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4" />
                              <h4 className="font-semibold text-sm uppercase tracking-wide">
                                {category.label}
                              </h4>
                              <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs font-medium">
                                {categoryDocs.length}
                              </span>
                            </div>
                            <ChevronDown className={`h-4 w-4 transition-transform ${isCategoryOpen ? 'rotate-180' : ''}`} />
                          </button>
                          
                          {isCategoryOpen && (
                            <div className="p-2 space-y-2 bg-background">
                              {categoryDocs.map((doc) => (
                                <div
                                  key={doc.id}
                                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition-colors group"
                                >
                                  <a
                                    href={doc.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-3 flex-1 min-w-0"
                                  >
                                    <FileText className="h-5 w-5 text-muted-foreground group-hover:text-primary flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium truncate group-hover:text-primary">{doc.title}</p>
                                      {doc.description && (
                                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                          {doc.description}
                                        </p>
                                      )}
                                      <p className="text-xs text-muted-foreground mt-1">
                                        {doc.documentDate && (
                                          <span className="font-medium">{t("docDate")}: {format(new Date(doc.documentDate), "PP")} • </span>
                                        )}
                                        {doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB • ` : ''}
                                        {t("uploaded")}: {format(new Date(doc.createdAt!), "PP")}
                                      </p>
                                    </div>
                                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary flex-shrink-0" />
                                  </a>
                                  <div className="flex items-center gap-1 ml-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onEditDocument(doc);
                                      }}
                                      className="h-8 w-8 p-0"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteDocument(doc.id);
                                      }}
                                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Upload className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground mb-4">No documents uploaded</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Notes Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('notes')}
          className={accordionButtonClass('notes')}
        >
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5" />
            <span>{t("notes")} ({notes?.length || 0})</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('notes') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('notes') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("caseNotes")}</CardTitle>
                <CardDescription>{t("organizeThoughtsAndIdeas")}</CardDescription>
              </CardHeader>
              <CardContent>
                <NotesSection caseId={caseData.id} />
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Updates Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('updates')}
          className={accordionButtonClass('updates')}
        >
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5" />
            <span>{t("updates")}</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('updates') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('updates') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Case Updates</CardTitle>
                    <CardDescription>Track important developments and milestones</CardDescription>
                  </div>
                  <Button onClick={onAddUpdate} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    {t("addUpdate")}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {caseUpdates && caseUpdates.length > 0 ? (
                  <div className="space-y-3">
                    {caseUpdates.map((update) => (
                      <div key={update.id} className="p-3 border rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs capitalize">
                            {update.updateType.replace(/_/g, " ")}
                          </Badge>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(update.createdAt!), "PPP")}
                          </p>
                        </div>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium mb-1">{update.title}</p>
                            {update.description && (
                              <p className="text-sm text-muted-foreground">{update.description}</p>
                            )}
                            {update.outcome && (
                              <p className="text-sm mt-2"><strong>Outcome:</strong> {update.outcome}</p>
                            )}
                            {update.nextSteps && (
                              <p className="text-sm mt-1"><strong>Next Steps:</strong> {update.nextSteps}</p>
                            )}
                            {update.hearingDate && (
                              <p className="text-sm mt-2 text-green-600">
                                <strong>Hearing Date:</strong> {format(new Date(update.hearingDate), "PPP 'at' p")}
                              </p>
                            )}
                            {update.judgmentDate && (
                              <p className="text-sm mt-2 text-red-800">
                                <strong>Judgment Date:</strong> {format(new Date(update.judgmentDate), "PPP")}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEditUpdate(update)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDeleteUpdate(update.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No updates recorded</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Expenses Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('expenses')}
          className={accordionButtonClass('expenses')}
        >
          <div className="flex items-center gap-3">
            <DollarSign className="h-5 w-5" />
            <span>{t("expenses")} ({expenses?.length || 0})</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('expenses') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('expenses') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>{t("expenses")}</CardTitle>
                  <CardDescription>{t("expensesDescription")}</CardDescription>
                </div>
                <Button onClick={onAddExpense}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t("addExpense")}
                </Button>
              </CardHeader>
              <CardContent>
                {/* Total Expenses Display */}
                {totalExpenses !== undefined && Number(totalExpenses) > 0 && (
                  <div className="mb-4 p-4 bg-gradient-to-r from-blue-100 to-purple-100 border-2 border-blue-300 rounded-lg shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-purple-900">{t('totalExpensesPaidInThisCase')}</p>
                      </div>
                      <p className="text-2xl font-bold text-purple-900">
                        {caseData.currency || 'AED'} {(Number(totalExpenses) + Number(relatedCasesTotalExpenses || 0)).toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}

                {expenses && expenses.length > 0 ? (
                  <div className="space-y-3">
                    {expenses.map((expense) => (
                      <div key={expense.id} className="p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="capitalize">
                                {expense.expenseType.replace(/_/g, " ")}
                              </Badge>
                              <h4 className="font-medium">
                                {expense.currency} {Number(expense.amount).toFixed(2)}
                              </h4>
                            </div>
                            {expense.description && (
                              <p className="text-sm text-muted-foreground mb-2">{expense.description}</p>
                            )}
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-muted-foreground">
                                {formatLocalizedDate(new Date(expense.expenseDate))}
                              </span>
                              {expense.attachmentUrl && (
                                <button
                                  onClick={() => onViewDocument(expense.attachmentUrl)}
                                  className="text-blue-600 hover:underline font-medium"
                                >
                                  View Receipt
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => onEditExpense(expense)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => onDeleteExpense(expense.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">{t("noExpenses")}</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Related Cases Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('related')}
          className={accordionButtonClass('related')}
        >
          <div className="flex items-center gap-3">
            <Link2 className="h-5 w-5" />
            <span>{t("relatedCases")} ({relatedCases?.length || 0})</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('related') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('related') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Related Cases</CardTitle>
                  <CardDescription>Appeals, executions, and other linked cases</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={onLinkCase}>
                    <Link2 className="h-4 w-4 mr-2" />
                    Link Case
                  </Button>
                  <Button onClick={onCreateLinkedCase}>
                    <Link2 className="h-4 w-4 mr-2" />
                    Create Linked Case
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {relatedCases && relatedCases.length > 0 ? (
                  <div className="space-y-3">
                    {relatedCases.map((relatedCase) => (
                      <div key={relatedCase.id} className="p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="capitalize">
                                {relatedCase.relationshipType}
                              </Badge>
                              <h4 className="font-medium">{relatedCase.title}</h4>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">
                              Case #{relatedCase.caseNumber} • {relatedCase.clientName || 'N/A'} vs {relatedCase.opposingParty || 'N/A'}
                            </p>
                            <div className="flex items-center gap-3 text-xs">
                              <Badge variant="secondary" className="capitalize">
                                Status: {relatedCase.status}
                              </Badge>
                              <Badge variant="secondary" className="capitalize">
                                Priority: {relatedCase.priority}
                              </Badge>
                            </div>
                          </div>
                          <Button variant="outline" size="sm" asChild>
                            <a href={`/app/cases/${relatedCase.id}`}>View Case</a>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No related cases</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* History Accordion */}
      <div>
        <button
          onClick={() => toggleAccordion('history')}
          className={accordionButtonClass('history')}
        >
          <div className="flex items-center gap-3">
            <History className="h-5 w-5" />
            <span>{t("history")} ({history?.length || 0})</span>
          </div>
          <ChevronDown 
            className={`h-5 w-5 transition-transform ${openAccordions.includes('history') ? 'rotate-180' : ''}`}
          />
        </button>
        
        {openAccordions.includes('history') && (
          <div className="mt-2 animate-in slide-in-from-top-2">
            <Card>
              <CardHeader>
                <CardTitle>Case History</CardTitle>
                <CardDescription>Complete audit trail of all case changes</CardDescription>
              </CardHeader>
              <CardContent>
                {history && history.length > 0 ? (
                  <div className="space-y-3">
                    {history.map((item) => (
                      <div key={item.id} className="flex gap-3 p-3 border rounded-lg">
                        <History className="h-5 w-5 text-muted-foreground mt-0.5" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs capitalize">
                              {item.action.replace(/_/g, " ")}
                            </Badge>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(item.createdAt!), "PPP 'at' p")}
                            </p>
                          </div>
                          {item.notes && <p className="text-sm">{item.notes}</p>}
                          {item.fieldChanged && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {item.fieldChanged}: {item.oldValue || "(empty)"} → {item.newValue || "(empty)"}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No history available</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

