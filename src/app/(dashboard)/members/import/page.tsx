"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  Alert,
  Button,
  Card,
  CardBody,
  Icon,
  PageHeader,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface ParsedRow {
  memberNumber: number;
  fullName: string;
  phone?: string;
  address?: string;
  joinDate: string;
  status?: string;
}

function parseCSV(text: string): ParsedRow[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
  const rows: ParsedRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i]!.split(",").map((v) => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? "";
    });

    const memberNumber = parseInt(
      row["membernumber"] || row["member_number"] || row["#"] || "0",
      10,
    );
    const fullName =
      row["fullname"] || row["full_name"] || row["name"] || "";
    const joinDate =
      row["joindate"] || row["join_date"] || row["date"] || "";

    if (!fullName || !joinDate || isNaN(memberNumber) || memberNumber <= 0)
      continue;

    rows.push({
      memberNumber,
      fullName,
      phone: row["phone"] || undefined,
      address: row["address"] || undefined,
      joinDate,
      status: row["status"] || undefined,
    });
  }

  return rows;
}

export default function ImportMembersPage() {
  const router = useRouter();
  const [parsed, setParsed] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    imported: number;
    skipped: number;
  } | null>(null);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    setError("");
    setResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      const rows = parseCSV(text);
      if (rows.length === 0) {
        setError(
          "No valid rows found. Ensure your CSV has headers: memberNumber, fullName, joinDate",
        );
      }
      setParsed(rows);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    setError("");
    setImporting(true);
    try {
      const data = await api.post<{
        imported: number;
        total: number;
        skipped: number;
      }>("/members/import", { members: parsed });
      setResult({ imported: data.imported, skipped: data.skipped });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Import members"
        description="Bulk-create members from a CSV file."
        back={{ href: "/members", label: "Members" }}
      />

      <Card>
        <CardBody className="space-y-5">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-4 py-3 text-[13px] text-zinc-600">
            <p>
              Expected columns:{" "}
              <code className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-xs text-zinc-800">
                memberNumber, fullName, phone, address, joinDate, status
              </code>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              joinDate uses YYYY-MM-DD. Duplicate member numbers are skipped.
            </p>
          </div>

          <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 px-6 py-10 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/40">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 group-hover:text-brand-600">
              <Icon name="upload" size={18} />
            </span>
            <span className="mt-3 text-sm font-medium text-zinc-900">
              {fileName || "Choose a CSV file"}
            </span>
            <span className="mt-0.5 text-xs text-zinc-500">
              {fileName ? `${parsed.length} valid rows found` : "CSV or TXT, up to 500 rows"}
            </span>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFile}
              className="sr-only"
            />
          </label>

          {error && <Alert>{error}</Alert>}

          {result && (
            <Alert tone="success">
              Imported {result.imported} member{result.imported !== 1 ? "s" : ""}.
              {result.skipped > 0 && ` ${result.skipped} skipped (duplicates).`}
            </Alert>
          )}
        </CardBody>

        {parsed.length > 0 && !result && (
          <div className="max-h-96 overflow-auto border-t border-zinc-200">
            <Table>
              <THead>
                <TH className="w-16">No.</TH>
                <TH>Name</TH>
                <TH>Phone</TH>
                <TH>Join date</TH>
              </THead>
              <TBody>
                {parsed.map((r, i) => (
                  <TR key={i}>
                    <TD numeric className="text-zinc-500">
                      {r.memberNumber}
                    </TD>
                    <TD className="font-medium text-zinc-900">{r.fullName}</TD>
                    <TD numeric className="text-zinc-500">
                      {r.phone ?? "—"}
                    </TD>
                    <TD numeric className="text-zinc-500">
                      {r.joinDate}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        )}

        {(parsed.length > 0 || result) && (
          <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-3">
            {result ? (
              <Button onClick={() => router.push("/members")}>View members</Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setParsed([]);
                    setFileName("");
                  }}
                >
                  Clear
                </Button>
                <Button onClick={handleImport} loading={importing} icon="upload">
                  Import {parsed.length} member{parsed.length !== 1 ? "s" : ""}
                </Button>
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
