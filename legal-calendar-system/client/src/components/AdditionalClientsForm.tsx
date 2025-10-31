import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface Client {
  name: string;
  capacity?: string;
  phone?: string;
  email?: string;
  address?: string;
}

interface AdditionalClientsFormProps {
  clients: Client[];
  onChange: (clients: Client[]) => void;
}

export function AdditionalClientsForm({ clients, onChange }: AdditionalClientsFormProps) {
  const { t } = useTranslation();

  const addClient = () => {
    onChange([...clients, { name: "", capacity: "", phone: "", email: "", address: "" }]);
  };

  const removeClient = (index: number) => {
    onChange(clients.filter((_, i) => i !== index));
  };

  const updateClient = (index: number, field: keyof Client, value: string) => {
    const updated = [...clients];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm">{t("additionalClients")}</h4>
        <Button type="button" variant="outline" size="sm" onClick={addClient}>
          <Plus className="h-4 w-4 mr-2" />
          {t("addClient")}
        </Button>
      </div>

      {clients.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("noAdditionalClients")}</p>
      )}

      {clients.map((client, index) => (
        <div key={index} className="space-y-4 p-4 border rounded-lg relative">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2"
            onClick={() => removeClient(index)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`client-name-${index}`}>{t("name")} *</Label>
              <Input
                id={`client-name-${index}`}
                value={client.name}
                onChange={(e) => updateClient(index, "name", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`client-capacity-${index}`}>{t("capacity")}</Label>
              <Input
                id={`client-capacity-${index}`}
                value={client.capacity || ""}
                onChange={(e) => updateClient(index, "capacity", e.target.value)}
                placeholder={t("clientCapacityPlaceholder")}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`client-phone-${index}`}>{t("phone")}</Label>
              <Input
                id={`client-phone-${index}`}
                type="tel"
                value={client.phone || ""}
                onChange={(e) => updateClient(index, "phone", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`client-email-${index}`}>{t("email")}</Label>
              <Input
                id={`client-email-${index}`}
                type="email"
                value={client.email || ""}
                onChange={(e) => updateClient(index, "email", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`client-address-${index}`}>{t("address")}</Label>
            <Textarea
              id={`client-address-${index}`}
              value={client.address || ""}
              onChange={(e) => updateClient(index, "address", e.target.value)}
              rows={2}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

