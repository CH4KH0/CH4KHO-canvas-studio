import { useMemo, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";

import { CanvasDialog } from "./canvas-dialog";
import { usePromptLibraryStore } from "@workbench/stores/use-prompt-library-store";

type Editing = { groupId: string; promptId?: string; title: string; content: string } | null;

export function CanvasPromptLibraryDialog({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (content: string) => void }) {
    const groups = usePromptLibraryStore((state) => state.groups);
    const addGroup = usePromptLibraryStore((state) => state.addGroup);
    const renameGroup = usePromptLibraryStore((state) => state.renameGroup);
    const removeGroup = usePromptLibraryStore((state) => state.removeGroup);
    const addPrompt = usePromptLibraryStore((state) => state.addPrompt);
    const updatePrompt = usePromptLibraryStore((state) => state.updatePrompt);
    const removePrompt = usePromptLibraryStore((state) => state.removePrompt);
    const [groupId, setGroupId] = useState(groups[0]?.id || "");
    const [query, setQuery] = useState("");
    const [editing, setEditing] = useState<Editing>(null);
    const [newGroup, setNewGroup] = useState("");
    const activeGroup = groups.find((group) => group.id === groupId) || groups[0];
    const prompts = useMemo(() => {
        const q = query.trim().toLowerCase();
        return (activeGroup?.prompts || []).filter((prompt) => !q || `${prompt.title} ${prompt.content}`.toLowerCase().includes(q));
    }, [activeGroup, query]);

    const saveEditing = () => {
        if (!editing || !editing.content.trim()) return;
        if (editing.promptId) updatePrompt(editing.groupId, editing.promptId, editing.title, editing.content.trim());
        else addPrompt(editing.groupId, editing.title, editing.content.trim());
        setEditing(null);
    };

    return <CanvasDialog title="提示词库" open={open} onClose={() => { setEditing(null); onClose(); }} width={860} top>
        <div className="flex h-[min(560px,calc(100dvh_-_180px))] flex-col gap-3 sm:flex-row">
            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-48">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>分组</span>
                </div>
                <div className="thin-scrollbar flex max-h-36 flex-row gap-1 overflow-auto sm:max-h-none sm:flex-1 sm:flex-col">
                    {groups.map((group) => <div key={group.id} className={`group flex min-w-0 shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm ${group.id === activeGroup?.id ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"}`}>
                        <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={() => { setGroupId(group.id); setEditing(null); }}>{group.name}</button>
                        <button type="button" title="重命名分组" aria-label="重命名分组" className="opacity-0 group-hover:opacity-60 hover:!opacity-100" onClick={() => { const name = window.prompt("分组名称", group.name)?.trim(); if (name) renameGroup(group.id, name); }}><Pencil className="size-3.5" /></button>
                        <button type="button" title="删除分组" aria-label="删除分组" className="opacity-0 group-hover:opacity-60 hover:!opacity-100" disabled={groups.length <= 1} onClick={() => { if (window.confirm(`删除分组「${group.name}」及其中的提示词？`)) { removeGroup(group.id); if (group.id === activeGroup?.id) setGroupId(groups.find((item) => item.id !== group.id)?.id || ""); } }}><Trash2 className="size-3.5" /></button>
                    </div>)}
                </div>
                <div className="flex gap-1">
                    <input className="h-8 min-w-0 flex-1 rounded-md border bg-transparent px-2 text-sm outline-none focus:border-foreground/30" placeholder="新分组名称" value={newGroup} onChange={(event) => setNewGroup(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && newGroup.trim()) { const id = addGroup(newGroup); setNewGroup(""); setGroupId(id); setEditing(null); } }} />
                    <button type="button" title="新建分组" aria-label="新建分组" className="grid size-8 shrink-0 place-items-center rounded-md border hover:bg-accent" disabled={!newGroup.trim()} onClick={() => { const id = addGroup(newGroup); setNewGroup(""); setGroupId(id); setEditing(null); }}><Plus className="size-4" /></button>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-center gap-2">
                    <input className="h-9 min-w-0 flex-1 rounded-md border bg-transparent px-3 text-sm outline-none focus:border-foreground/30" placeholder="搜索提示词" value={query} onChange={(event) => setQuery(event.target.value)} />
                    <button type="button" className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border px-3 text-sm hover:bg-accent" onClick={() => activeGroup && setEditing({ groupId: activeGroup.id, title: "", content: "" })}><Plus className="size-4" />新增提示词</button>
                </div>
                {editing ? <div className="space-y-2 rounded-lg border p-3">
                    <input className="h-8 w-full rounded-md border bg-transparent px-2 text-sm outline-none focus:border-foreground/30" placeholder="提示词标题" value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
                    <textarea className="thin-scrollbar min-h-24 w-full resize-y rounded-md border bg-transparent px-2 py-1.5 text-sm leading-6 outline-none focus:border-foreground/30" placeholder="提示词内容" value={editing.content} onChange={(event) => setEditing({ ...editing, content: event.target.value })} />
                    <div className="flex justify-end gap-2">
                        <button type="button" className="inline-flex h-8 items-center gap-1 rounded-md px-3 text-sm hover:bg-accent" onClick={() => setEditing(null)}><X className="size-4" />取消</button>
                        <button type="button" className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-sm text-primary-foreground" disabled={!editing.content.trim()} onClick={saveEditing}><Check className="size-4" />保存</button>
                    </div>
                </div> : null}
                <div className="thin-scrollbar flex-1 space-y-2 overflow-auto">
                    {prompts.length ? prompts.map((prompt) => <div key={prompt.id} className="group rounded-lg border p-3 transition-colors hover:bg-accent/50">
                        <button type="button" className="block w-full text-left" onClick={() => { onSelect(prompt.content); setEditing(null); onClose(); }}>
                            <div className="text-sm font-medium">{prompt.title}</div>
                            <div className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs leading-5 text-muted-foreground">{prompt.content}</div>
                        </button>
                        <div className="mt-2 flex justify-end gap-2 opacity-60 transition-opacity group-hover:opacity-100">
                            <button type="button" title="编辑提示词" aria-label="编辑提示词" onClick={() => setEditing({ groupId: activeGroup.id, promptId: prompt.id, title: prompt.title, content: prompt.content })}><Pencil className="size-3.5" /></button>
                            <button type="button" title="删除提示词" aria-label="删除提示词" onClick={() => { if (window.confirm(`删除提示词「${prompt.title}」？`)) removePrompt(activeGroup.id, prompt.id); }}><Trash2 className="size-3.5" /></button>
                        </div>
                    </div>) : <div className="grid h-40 place-items-center text-sm text-muted-foreground">暂无提示词，点击「新增提示词」添加</div>}
                </div>
            </div>
        </div>
    </CanvasDialog>;
}
