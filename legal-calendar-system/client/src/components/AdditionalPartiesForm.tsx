import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface Party {
  name: string;
  capacity?: string;
  phone?: string;
  email?: string;
  address?: string;
}

interface AdditionalPartiesFormProps {
  parties: Party[];
  onChange: (parties: Party[]) => void;
}

export function AdditionalPartiesForm({ parties, onChange }: AdditionalPartiesFormProps) {
  const { t } = useTranslation();

  const addParty = () => {
    onChange([...parties, { name: "", capacity: "", phone: "", email: "", address: "" }]);
  };

  const removeParty = (index: number) => {
    onChange(parties.filter((_, i) => i !== index));
  };

  const updateParty = (index: number, field: keyof Party, value: string) => {
    const updated = [...parties];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm">{t("additionalOpposingParties")}</h4>
        <Button type="button" variant="outline" size="sm" onClick={addParty}>
          <Plus className="h-4 w-4 mr-2" />
          {t("addParty")}
        </Button>
      </div>

      {parties.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("noAdditionalParties")}</p>
      )}

      {parties.map((party, index) => (
        <div key={index} className="space-y-4 p-4 border rounded-lg relative">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2"
            onClick={() => removeParty(index)}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`party-name-${index}`}>{t("name")} *</Label>
              <Input
                id={`party-name-${index}`}
                value={party.name}
                onChange={(e) => updateParty(index, "name", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`party-capacity-${index}`}>{t("capacity")}</Label>
              <Input
                id={`party-capacity-${index}`}
                value={party.capacity || ""}
                onChange={(e) => updateParty(index, "capacity", e.target.value)}
                placeholder={t("opposingPartyCapacityPlaceholder")}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`party-phone-${index}`}>{t("phone")}</Label>
              <Input
                id={`party-phone-${index}`}
                type="tel"
                value={party.phone || ""}
                onChange={(e) => updateParty(index, "phone", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`party-email-${index}`}>{t("email")}</Label>
              <Input
                id={`party-email-${index}`}
                type="email"
                value={party.email || ""}
                onChange={(e) => updateParty(index, "email", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`party-address-${index}`}>{t("address")}</Label>
            <Textarea
              id={`party-address-${index}`}
              value={party.address || ""}
              onChange={(e) => updateParty(index, "address", e.target.value)}
              rows={2}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

