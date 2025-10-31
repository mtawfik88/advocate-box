import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { trpc } from "../lib/trpc";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { 
  Plus, 
  Pin, 
  Edit, 
  Trash2, 
  Search, 
  Filter, 
  Tag, 
  Paperclip, 
  CheckSquare,
  Calendar,
  AlertCircle,
  FileText,
  Users,
  Scale,
  BookOpen,
  MessageSquare,
  ClipboardList,
  X,
  Bell
} from "lucide-react";
import { toast } from "sonner";

interface NotesSectionProps {
  caseId: string;
}

const NOTE_CATEGORIES = [
  { value: "general", label: "General", icon: FileText, color: "#64748b" },
  { value: "strategy", label: "Strategy", icon: Scale, color: "#8b5cf6" },
  { value: "research", label: "Research", icon: BookOpen, color: "#3b82f6" },
  { value: "client_communication", label: "Client Communication", icon: Users, color: "#10b981" },
  { value: "court_notes", label: "Court Notes", icon: Scale, color: "#ef4444" },
  { value: "evidence", label: "Evidence", icon: Paperclip, color: "#f59e0b" },
  { value: "witness_interview", label: "Witness Interview", icon: MessageSquare, color: "#06b6d4" },
  { value: "legal_analysis", label: "Legal Analysis", icon: BookOpen, color: "#6366f1" },
  { value: "meeting_notes", label: "Meeting Notes", icon: Users, color: "#14b8a6" },
  { value: "todo", label: "To-Do", icon: ClipboardList, color: "#f97316" },
];

const PRIORITY_LEVELS = [
  { value: "low", label: "Low", color: "#64748b" },
  { value: "medium", label: "Medium", color: "#3b82f6" },
  { value: "high", label: "High", color: "#f59e0b" },
  { value: "urgent", label: "Urgent", color: "#ef4444" },
];

export function NotesSection({ caseId }: NotesSectionProps) {
  const { t } = useTranslation();
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [isEditNoteOpen, setIsEditNoteOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("");
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  
  // Form states
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteCategory, setNoteCategory] = useState("general");
  const [notePriority, setNotePriority] = useState("medium");
  const [noteTags, setNoteTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [noteColor, setNoteColor] = useState("#64748b");
  const [checklistItems, setChecklistItems] = useState<Array<{ text: string; checked: boolean }>>([]);
  const [checklistInput, setChecklistInput] = useState("");
  const [attachments, setAttachments] = useState<Array<{name: string, url: string}>>([]);
  const [reminderDate, setReminderDate] = useState("");

  // Queries
  const { data: notes = [], refetch: refetchNotes } = trpc.notes.list.useQuery({
    caseId,
    category: filterCategory || undefined,
    priority: filterPriority || undefined,
    isPinned: showPinnedOnly || undefined,
    search: searchQuery || undefined,
  });

  // Mutations
  const createNote = trpc.notes.create.useMutation({
    onSuccess: () => {
      toast.success(t("noteCreatedSuccessfully"));
      refetchNotes();
      resetForm();
      setIsAddNoteOpen(false);
    },
    onError: (error) => {
      toast.error(t("failedToCreateNote") + ": " + error.message);
    },
  });

  const updateNote = trpc.notes.update.useMutation({
    onSuccess: () => {
      toast.success(t("noteUpdatedSuccessfully"));
      refetchNotes();
      setIsEditNoteOpen(false);
      setEditingNote(null);
    },
    onError: (error) => {
      toast.error(t("failedToUpdateNote") + ": " + error.message);
    },
  });

  const togglePin = trpc.notes.togglePin.useMutation({
    onSuccess: () => {
      refetchNotes();
    },
  });

  const deleteNote = trpc.notes.delete.useMutation({
    onSuccess: () => {
      toast.success(t("noteDeletedSuccessfully"));
      refetchNotes();
    },
    onError: (error) => {
      toast.error(t("failedToDeleteNote") + ": " + error.message);
    },
  });

  const resetForm = () => {
    setNoteTitle("");
    setNoteContent("");
    setNoteCategory("general");
    setNotePriority("medium");
    setNoteTags([]);
    setTagInput("");
    setNoteColor("#64748b");
    setChecklistItems([]);
    setChecklistInput("");
    setAttachments([]);
    setReminderDate("");
  };

  const handleAddTag = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (tagInput.trim() && !noteTags.includes(tagInput.trim())) {
      setNoteTags([...noteTags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setNoteTags(noteTags.filter(t => t !== tag));
  };

  const handleAddChecklistItem = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (checklistInput.trim()) {
      setChecklistItems([...checklistItems, { text: checklistInput.trim(), checked: false }]);
      setChecklistInput("");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      setAttachments([...attachments, { name: file.name, url: data.url }]);
      toast.success(t("fileUploadedSuccessfully"));
    } catch (error) {
      toast.error(t("failedToUploadFile"));
    }
  };

  const handleRemoveAttachment = (attachmentUrl: string) => {
    setAttachments(attachments.filter(a => a.url !== attachmentUrl));
  };

  const handleToggleChecklistItem = (index: number) => {
    const newItems = [...checklistItems];
    newItems[index].checked = !newItems[index].checked;
    setChecklistItems(newItems);
  };

  const handleRemoveChecklistItem = (index: number) => {
    setChecklistItems(checklistItems.filter((_, i) => i !== index));
  };

  const handleCreateNote = () => {
    if (!noteContent.trim()) {
      toast.error(t("pleaseEnterNoteContent"));
      return;
    }

    createNote.mutate({
      caseId,
      title: noteTitle || undefined,
      content: noteContent,
      category: noteCategory as any,
      priority: notePriority as any,
      tags: noteTags.length > 0 ? noteTags : undefined,
      color: noteColor,
      checklist: checklistItems.length > 0 ? checklistItems : undefined,
      attachments: attachments.length > 0 ? JSON.stringify(attachments) : undefined,
      reminderDate: reminderDate ? new Date(reminderDate) : undefined,
    });
  };

  const handleEditNote = (note: any) => {
    setEditingNote(note);
    setNoteTitle(note.title || "");
    setNoteContent(note.content);
    setNoteCategory(note.category);
    setNotePriority(note.priority);
    setNoteTags(note.tags ? JSON.parse(note.tags) : []);
    setNoteColor(note.color || "#64748b");
    setChecklistItems(note.checklist ? JSON.parse(note.checklist) : []);
    setAttachments(note.attachments ? (typeof note.attachments === 'string' ? JSON.parse(note.attachments) : note.attachments) : []);
    setReminderDate(note.reminderDate ? new Date(note.reminderDate).toISOString().slice(0, 16) : "");
    setIsEditNoteOpen(true);
  };

  const handleUpdateNote = () => {
    if (!editingNote) return;

    updateNote.mutate({
      id: editingNote.id,
      title: noteTitle || undefined,
      content: noteContent,
      category: noteCategory as any,
      priority: notePriority as any,
      tags: noteTags.length > 0 ? noteTags : undefined,
      color: noteColor,
      checklist: checklistItems.length > 0 ? checklistItems : undefined,
      attachments: attachments.length > 0 ? JSON.stringify(attachments) : undefined,
      reminderDate: reminderDate ? new Date(reminderDate) : undefined,
    });
  };

  const getCategoryInfo = (category: string) => {
    return NOTE_CATEGORIES.find(c => c.value === category) || NOTE_CATEGORIES[0];
  };

  const getPriorityInfo = (priority: string) => {
    return PRIORITY_LEVELS.find(p => p.value === priority) || PRIORITY_LEVELS[1];
  };

  return (
    <div className="space-y-4">
      {/* Header with Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex-1 flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("searchNotes")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Button onClick={() => setIsAddNoteOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t("addNote")}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t("allCategories")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value=" ">{t("allCategories")}</SelectItem>
            {NOTE_CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t("allPriorities")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value=" ">{t("allPriorities")}</SelectItem>
            {PRIORITY_LEVELS.map((pri) => (
              <SelectItem key={pri.value} value={pri.value}>
                {pri.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant={showPinnedOnly ? "default" : "outline"}
          size="sm"
          onClick={() => setShowPinnedOnly(!showPinnedOnly)}
        >
          <Pin className="h-4 w-4 mr-2" />
          {t("pinnedOnly")}
        </Button>
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {notes.map((note: any) => {
          const category = getCategoryInfo(note.category);
          const priority = getPriorityInfo(note.priority);
          const CategoryIcon = category.icon;
          
          // Safe parsing with validation
          let tags = [];
          let checklist = [];
          let attachments = [];
          
          try {
            tags = note.tags ? JSON.parse(note.tags) : [];
            if (!Array.isArray(tags)) tags = [];
          } catch (e) {
            tags = [];
          }
          
          try {
            checklist = note.checklist ? JSON.parse(note.checklist) : [];
            if (!Array.isArray(checklist)) checklist = [];
          } catch (e) {
            checklist = [];
          }
          
          try {
            attachments = note.attachments ? JSON.parse(note.attachments) : [];
            if (!Array.isArray(attachments)) attachments = [];
          } catch (e) {
            attachments = [];
          }

          return (
            <Card 
              key={note.id} 
              className="relative hover:shadow-lg transition-shadow"
              style={{ borderLeftColor: note.color || category.color, borderLeftWidth: '4px' }}
            >
              <CardContent className="p-3">
                {/* Header */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-1.5 flex-1">
                    <CategoryIcon className="h-3.5 w-3.5" style={{ color: category.color }} />
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{ borderColor: category.color, color: category.color }}>
                      {category.label}
                    </Badge>
                    {note.isPinned && (
                      <Pin className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />
                    )}
                    {note.reminderDate && (
                      <Bell className="h-3.5 w-3.5 text-blue-500" />
                    )}
                  </div>
                  <div className="flex gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => togglePin.mutate({ id: note.id })}
                    >
                      <Pin className={`h-3 w-3 ${note.isPinned ? 'fill-current' : ''}`} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => handleEditNote(note)}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-destructive"
                      onClick={() => {
                        if (confirm(t("confirmDeleteNote"))) {
                          deleteNote.mutate({ id: note.id });
                        }
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                {/* Title */}
                {note.title && (
                  <h4 className="font-semibold text-sm mb-1.5">{note.title}</h4>
                )}

                {/* Content */}
                <p className="text-xs text-muted-foreground mb-2 line-clamp-3 whitespace-pre-wrap">
                  {note.content}
                </p>

                {/* Checklist - Interactive */}
                {checklist.length > 0 && (
                  <div className="mb-2 space-y-0.5">
                    {checklist.map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-1.5 text-xs group">
                        <button
                          onClick={() => {
                            const updatedChecklist = [...checklist];
                            updatedChecklist[idx] = { ...item, checked: !item.checked };
                            updateNote.mutate({
                              id: note.id,
                              checklist: updatedChecklist
                            });
                          }}
                          className="flex-shrink-0 hover:scale-110 transition-transform"
                        >
                          {item.checked ? (
                            <CheckSquare className="h-3.5 w-3.5 text-green-600" />
                          ) : (
                            <div className="h-3.5 w-3.5 border-2 border-gray-400 rounded" />
                          )}
                        </button>
                        <span className={item.checked ? 'line-through text-muted-foreground' : ''}>
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Attachments */}
                {attachments.length > 0 && (
                  <div className="mb-2">
                    <div className="flex flex-wrap gap-2">
                      {attachments.map((attachment: any, idx: number) => (
                        <a
                          key={idx}
                          href={attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-[10px] transition-colors"
                        >
                          <Paperclip className="h-2.5 w-2.5" />
                          <span className="max-w-[100px] truncate">{attachment.name}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags */}
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {tags.map((tag: string) => (
                      <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">
                        <Tag className="h-2.5 w-2.5 mr-0.5" />
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-2 border-t">
                  <Badge 
                    variant="outline" 
                    style={{ borderColor: priority.color, color: priority.color }}
                    className="text-[10px] px-1.5 py-0"
                  >
                    <AlertCircle className="h-2.5 w-2.5 mr-0.5" />
                    {priority.label}
                  </Badge>
                  <span>{new Date(note.createdAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {notes.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>{t("noNotesFound")}</p>
          <Button variant="outline" className="mt-4" onClick={() => setIsAddNoteOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t("createFirstNote")}
          </Button>
        </div>
      )}

      {/* Add Note Dialog */}
      <Dialog open={isAddNoteOpen} onOpenChange={setIsAddNoteOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("addNote")}</DialogTitle>
            <DialogDescription>{t("createNewNoteForCase")}</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Category and Priority */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("category")}</Label>
                <Select value={noteCategory} onValueChange={(val) => {
                  setNoteCategory(val);
                  const cat = getCategoryInfo(val);
                  setNoteColor(cat.color);
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NOTE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        <div className="flex items-center gap-2">
                          <cat.icon className="h-4 w-4" style={{ color: cat.color }} />
                          {cat.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("priority")}</Label>
                <Select value={notePriority} onValueChange={setNotePriority}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_LEVELS.map((pri) => (
                      <SelectItem key={pri.value} value={pri.value}>
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: pri.color }} />
                          {pri.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label>{t("title")} ({t("optional")})</Label>
              <Input
                placeholder={t("enterNoteTitle")}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <Label>{t("content")}</Label>
              <Textarea
                placeholder={t("enterNoteContent")}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={8}
                required
              />
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label>{t("tags")} ({t("optional")})</Label>
              <div className="flex gap-2">
                <Input
                  placeholder={t("addTag")}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <Button type="button" onClick={handleAddTag} variant="outline">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {noteTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {noteTags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                      <X
                        className="h-3 w-3 ml-1 cursor-pointer"
                        onClick={() => handleRemoveTag(tag)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Checklist */}
            <div className="space-y-2">
              <Label>{t("checklist")} ({t("optional")})</Label>
              <div className="flex gap-2">
                <Input
                  placeholder={t("addChecklistItem")}
                  value={checklistInput}
                  onChange={(e) => setChecklistInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                />
                <Button type="button" onClick={handleAddChecklistItem} variant="outline">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {checklistItems.length > 0 && (
                <div className="space-y-2 mt-2">
                  {checklistItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleChecklistItem(idx)}
                        className="h-4 w-4"
                      />
                      <span className={item.checked ? 'line-through text-muted-foreground' : ''}>
                        {item.text}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 ml-auto"
                        onClick={() => handleRemoveChecklistItem(idx)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reminder */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {t("reminder")} ({t("optional")})
              </Label>
              <Input
                type="datetime-local"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <Label>{t("attachments")} ({t("optional")})</Label>
              <div className="flex gap-2">
                <Input
                  type="file"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
              </div>
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {attachments.map((attachment, idx) => (
                    <Badge key={idx} variant="secondary" className="flex items-center gap-1">
                      <Paperclip className="h-3 w-3" />
                      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {attachment.name}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(attachment.url)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddNoteOpen(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleCreateNote} disabled={createNote.isPending}>
              {createNote.isPending ? t("creating") : t("createNote")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Note Dialog */}
      <Dialog open={isEditNoteOpen} onOpenChange={setIsEditNoteOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("editNote")}</DialogTitle>
            <DialogDescription>{t("updateNoteDetails")}</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Same form fields as Add Note */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("category")}</Label>
                <Select value={noteCategory} onValueChange={(val) => {
                  setNoteCategory(val);
                  const cat = getCategoryInfo(val);
                  setNoteColor(cat.color);
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NOTE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        <div className="flex items-center gap-2">
                          <cat.icon className="h-4 w-4" style={{ color: cat.color }} />
                          {cat.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("priority")}</Label>
                <Select value={notePriority} onValueChange={setNotePriority}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_LEVELS.map((pri) => (
                      <SelectItem key={pri.value} value={pri.value}>
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: pri.color }} />
                          {pri.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("title")} ({t("optional")})</Label>
              <Input
                placeholder={t("enterNoteTitle")}
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>{t("content")}</Label>
              <Textarea
                placeholder={t("enterNoteContent")}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={8}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>{t("tags")} ({t("optional")})</Label>
              <div className="flex gap-2">
                <Input
                  placeholder={t("addTag")}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <Button type="button" onClick={handleAddTag} variant="outline">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {noteTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {noteTags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                      <X
                        className="h-3 w-3 ml-1 cursor-pointer"
                        onClick={() => handleRemoveTag(tag)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>{t("checklist")} ({t("optional")})</Label>
              <div className="flex gap-2">
                <Input
                  placeholder={t("addChecklistItem")}
                  value={checklistInput}
                  onChange={(e) => setChecklistInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                />
                <Button type="button" onClick={handleAddChecklistItem} variant="outline">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {checklistItems.length > 0 && (
                <div className="space-y-2 mt-2">
                  {checklistItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleChecklistItem(idx)}
                        className="h-4 w-4"
                      />
                      <span className={item.checked ? 'line-through text-muted-foreground' : ''}>
                        {item.text}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 ml-auto"
                        onClick={() => handleRemoveChecklistItem(idx)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reminder */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {t("reminder")} ({t("optional")})
              </Label>
              <Input
                type="datetime-local"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <Label>{t("attachments")} ({t("optional")})</Label>
              <div className="flex gap-2">
                <Input
                  type="file"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
              </div>
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {attachments.map((attachment, idx) => (
                    <Badge key={idx} variant="secondary" className="flex items-center gap-1">
                      <Paperclip className="h-3 w-3" />
                      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {attachment.name}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(attachment.url)}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditNoteOpen(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleUpdateNote} disabled={updateNote.isPending}>
              {updateNote.isPending ? t("updating") : t("updateNote")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

