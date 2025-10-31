import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';

interface NewReminderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewReminderModal({ open, onOpenChange }: NewReminderModalProps) {
  const { t } = useTranslation();
  const [selectedCaseId, setSelectedCaseId] = useState<string>("");

  const { data: cases } = trpc.cases.list.useQuery({
    limit: 1000,
  });

  const utils = trpc.useUtils();

  const createReminder = trpc.reminders.create.useMutation({
    onSuccess: () => {
      toast.success(t('reminderCreated'));
      onOpenChange(false);
      utils.reminders.list.invalidate();
      // Reset form
      setSelectedCaseId("");
    },
    onError: (error) => {
      toast.error(`${t('error')}: ${error.message}`);
    },
  });

  const handleCreateReminder = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const date = formData.get("date") as string;
    const time = formData.get("time") as string;
    const priority = formData.get("priority") as any;

    if (!title || !date || !time) {
      toast.error(t('pleaseFillRequiredFields'));
      return;
    }

    // Combine date and time into a single datetime
    const datetime = new Date(`${date}T${time}`);

    createReminder.mutate({
      title,
      description: description || undefined,
      dueDate: datetime,
      priority,
      caseId: selectedCaseId || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleCreateReminder}>
          <DialogHeader>
            <DialogTitle>{t('createNewReminder')}</DialogTitle>
            <DialogDescription>
              {t('setNewReminder')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t('reminderTitle')} *</Label>
              <Input
                id="title"
                name="title"
                placeholder={t('enterReminderTitle')}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">{t('priority')} *</Label>
              <Select name="priority" defaultValue="medium" required>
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">{t('date')} *</Label>
                <Input
                  id="date"
                  name="date"
                  type="date"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">{t('time')} *</Label>
                <Input
                  id="time"
                  name="time"
                  type="time"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="case">{t('relatedCase')}</Label>
              <Select value={selectedCaseId} onValueChange={setSelectedCaseId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('selectCase')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('none')}</SelectItem>
                  {cases?.map((caseItem: any) => (
                    <SelectItem key={caseItem.id} value={caseItem.id}>
                      {caseItem.caseNumber} - {caseItem.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t('description')}</Label>
              <Textarea
                id="description"
                name="description"
                placeholder={t('enterReminderDescription')}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={createReminder.isPending}>
              {createReminder.isPending ? t('creating') : t('createReminder')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

