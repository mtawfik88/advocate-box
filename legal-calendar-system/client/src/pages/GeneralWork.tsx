import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTranslation } from "react-i18next";
import { ClipboardList, Search, Eye, DollarSign, Calendar as CalendarIcon } from "lucide-react";
import { format } from "date-fns";

export default function GeneralWork() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  
  const { data: workItems, isLoading } = trpc.generalWork.list.useQuery({
    search: search || undefined,
    limit: 100,
  });

  const filteredWork = workItems || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default";
      case "in_progress":
        return "secondary";
      case "pending":
        return "outline";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getStatusClassName = (status: string) => {
    if (status === "completed") {
      return "bg-green-100 text-green-800 hover:bg-green-100";
    }
    return "";
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "default";
      case "partial":
        return "secondary";
      case "unpaid":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getPaymentStatusClassName = (status: string) => {
    if (status === "paid") {
      return "bg-green-100 text-green-800 hover:bg-green-100";
    }
    return "";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("generalWork")}</h1>
          <p className="text-muted-foreground">{t("generalWorkManagement")}</p>
        </div>
        <Link href="/general-work/add">
          <Button>
            <ClipboardList className="mr-2 h-4 w-4" />
            {t("addWork")}
          </Button>
        </Link>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("searchWork")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md"
            />
          </div>
        </CardContent>
      </Card>

      {/* Work Table */}
      <Card>
        <CardHeader>
          <CardTitle>{t("allWork")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              {t("loading")}
            </div>
          ) : filteredWork.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-lg mb-4">
                {t("noWork")}
              </p>
              <p className="text-sm text-muted-foreground">
                {t("noWorkMessage")}
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("workNumber")}</TableHead>
                    <TableHead>{t("clientName")}</TableHead>
                    <TableHead>{t("workTitle")}</TableHead>
                    <TableHead>{t("workType")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead>{t("fee")}</TableHead>
                    <TableHead>{t("paymentStatus")}</TableHead>
                    <TableHead>{t("dueDate")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWork.map((work) => (
                    <TableRow key={work.id}>
                      <TableCell className="font-medium">
                        {work.workNumber}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{work.clientName}</div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs truncate">{work.title}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {t(work.workType)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={getStatusColor(work.status)}
                          className={getStatusClassName(work.status)}
                        >
                          {t(work.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {work.fee ? (
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {work.fee.toLocaleString()}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {work.paymentStatus ? (
                          <Badge 
                            variant={getPaymentStatusColor(work.paymentStatus)}
                            className={getPaymentStatusClassName(work.paymentStatus)}
                          >
                            {t(work.paymentStatus)}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {work.dueDate ? (
                          <div className="flex items-center gap-1 text-sm">
                            <CalendarIcon className="h-3 w-3" />
                            {format(new Date(work.dueDate), "MMM dd, yyyy")}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/general-work/${work.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4 mr-1" />
                            {t("view")}
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

