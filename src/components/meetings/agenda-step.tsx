"use client";

import { useState } from "react";
import { api, ApiRequestError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import type { Meeting, AgendaItem } from "@/lib/meetings";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  CardBody,
  Field,
  Input,
  MarkdownEditor,
  MarkdownView,
  useToast,
} from "@/components/ui";
import { AgendaAssignment } from "./agenda-assignment";

function errorCode(err: unknown, fallback: string): string {
  return err instanceof ApiRequestError ? err.code : fallback;
}

export function AgendaStep({
  meeting,
  onUpdated,
}: {
  meeting: Meeting;
  onUpdated: () => void;
}) {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission(PERMISSIONS.MEETINGS_CREATE);
  const canManage = hasPermission(PERMISSIONS.MEETINGS_MANAGE);
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [adding, setAdding] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const handleAdd = async () => {
    if (!title.trim()) return;
    setAdding(true);
    try {
      await api.post(`/meetings/${meeting.id}/agenda`, {
        title: title.trim(),
        description: description.trim() || null,
      });
      setTitle("");
      setDescription("");
      onUpdated();
    } catch (err) {
      toast(errorCode(err, "Failed to add item"));
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (itemId: string) => {
    try {
      await api.delete(`/meetings/${meeting.id}/agenda/${itemId}`);
      onUpdated();
    } catch (err) {
      toast(errorCode(err, "Failed to delete item"));
    }
  };

  const startEdit = (item: AgendaItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDesc(item.description ?? "");
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editTitle.trim()) return;
    try {
      await api.patch(`/meetings/${meeting.id}/agenda/${editingId}`, {
        title: editTitle.trim(),
        description: editDesc.trim() || null,
      });
      setEditingId(null);
      onUpdated();
    } catch (err) {
      toast(errorCode(err, "Failed to update item"));
    }
  };

  const handleFinalize = async () => {
    setFinalizing(true);
    try {
      await api.post(`/meetings/${meeting.id}/finalize-agenda`);
      toast("Agenda finalized");
      onUpdated();
    } catch (err) {
      toast(errorCode(err, "Failed to finalize agenda"));
    } finally {
      setFinalizing(false);
    }
  };

  const canEdit = canCreate || canManage;

  return (
    <div className="space-y-4">
      <AgendaAssignment
        meeting={meeting}
        canManage={canManage}
        onUpdated={onUpdated}
      />

      <Card>
        <CardHeader
          title="Agenda Items"
          description={`${meeting.agendaItems.length} item${meeting.agendaItems.length === 1 ? "" : "s"}`}
        />
        <CardBody>
          {meeting.agendaItems.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No agenda items yet. Add at least one to proceed.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {meeting.agendaItems.map((item, i) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  {editingId === item.id ? (
                    <div className="space-y-2">
                      <Input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Title"
                      />
                      <MarkdownEditor
                        id={`agenda-edit-desc-${item.id}`}
                        label="Description"
                        value={editDesc}
                        onChange={setEditDesc}
                        placeholder="Details, notes or sub-points (Markdown supported)"
                        rows={4}
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={handleSaveEdit}>
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-navy-900">
                          {i + 1}. {item.title}
                        </p>
                        {item.description && (
                          <MarkdownView
                            source={item.description}
                            className="mt-1 text-[13px] text-zinc-600"
                          />
                        )}
                      </div>
                      {canEdit && (
                        <div className="flex shrink-0 gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            icon="pencil"
                            onClick={() => startEdit(item)}
                          />
                          <Button
                            size="sm"
                            variant="danger-ghost"
                            icon="trash"
                            onClick={() => handleDelete(item.id)}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {canEdit && (
        <Card>
          <CardHeader title="Add Agenda Item" />
          <CardBody className="space-y-3">
            <Field label="Title">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Review last month's report"
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              />
            </Field>
            <Field label="Description" htmlFor="agenda-new-desc" optional>
              <MarkdownEditor
                id="agenda-new-desc"
                label="Description"
                value={description}
                onChange={setDescription}
                placeholder="Details, notes or sub-points (Markdown supported)"
                rows={4}
              />
            </Field>
            <Button onClick={handleAdd} loading={adding} icon="plus">
              Add Item
            </Button>
          </CardBody>
        </Card>
      )}

      {canCreate && (
        <div className="flex justify-end">
          <Button
            onClick={handleFinalize}
            loading={finalizing}
            disabled={meeting.agendaItems.length === 0}
          >
            Finalize Agenda & Continue
          </Button>
        </div>
      )}
    </div>
  );
}
