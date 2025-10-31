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

interface NewEventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewEventModal({ open, onOpenChange }: NewEventModalProps) {
  const { t } = useTranslation();
  const [selectedCaseId, setSelectedCaseId] = useState<string>("");

  const { data: cases } = trpc.cases.list.useQuery({
    limit: 1000,
  });

  const utils = trpc.useUtils();

  const createEvent = trpc.events.create.useMutation({
    onSuccess: () => {
      toast.success(t('eventCreated'));
      onOpenChange(false);
      utils.events.list.invalidate();
      // Reset form
      setSelectedCaseId("");
    },
    onError: (error) => {
      toast.error(`${t('error')}: ${error.message}`);
    },
  });

  const handleCreateEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const date = formData.get("date") as string;
    const time = formData.get("time") as string;
    const location = formData.get("location") as string;
    const eventType = formData.get("eventType") as any;

    if (!title || !date || !time) {
      toast.error(t('pleaseFillRequiredFields'));
      return;
    }

    // Combine date and time into a single datetime
    const datetime = new Date(`${date}T${time}`);

    createEvent.mutate({
      title,
      description: description || undefined,
      date: datetime,
      location: location || undefined,
      eventType,
      caseId: selectedCaseId || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleCreateEvent}>
          <DialogHeader>
            <DialogTitle>{t('createNewEvent')}</DialogTitle>
            <DialogDescription>
              {t('scheduleNewEvent')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t('eventTitle')} *</Label>
              <Input
                id="title"
                name="title"
                placeholder={t('enterEventTitle')}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="eventType">{t('eventType')} *</Label>
              <Select name="eventType" defaultValue="hearing" required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hearing">{t('hearing')}</SelectItem>
                  <SelectItem value="meeting">{t('meeting')}</SelectItem>
                  <SelectItem value="deadline">{t('deadline')}</SelectItem>
                  <SelectItem value="consultation">{t('consultation')}</SelectItem>
                  <SelectItem value="other">{t('other')}</SelectItem>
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
              <Label htmlFor="location">{t('location')}</Label>
              <Input
                id="location"
                name="location"
                placeholder={t('enterLocation')}
              />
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
                placeholder={t('enterEventDescription')}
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
            <Button type="submit" disabled={createEvent.isPending}>
              {createEvent.isPending ? t('creating') : t('createEvent')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

