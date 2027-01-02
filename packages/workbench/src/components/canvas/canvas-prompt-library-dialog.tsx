import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "radix-ui";
import { BookMarked, Check, ChevronDown, Copy, CornerDownLeft, ImagePlus, Maximize2, Minimize2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@infinite-canvas/plugin-sdk/ui/utils";
import { usePromptLibraryStore, type PromptLibraryDropPosition, type PromptLibraryGroup, type PromptLibraryPrompt } from "@workbench/stores/use-prompt-library-store";
import { useCopyText } from "@workbench/hooks/use-copy-text";

type Editing = { groupId: string; promptId?: string; title: string; content: string; image?: string } | null;
type Rect = { x: number; y: number; width: number; height: number };
type DropHint = { id: string; position: PromptLibraryDropPosition } | null;

const GROUP_MIME = "application/x-prompt-group";
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

function readEffectImage(file: File) {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const image = new Image();
            image.onload = () => {
                const max = 560;
                const scale = Math.min(1, max / Math.max(image.width, image.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(image.width * scale));
                canvas.height = Math.max(1, Math.round(image.height * scale));
                const context = canvas.getContext("2d");
                if (!context) return reject(new Error("无法创建画布"));
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/webp", 0.82));
            };
            image.onerror = () => reject(new Error("无法读取图片"));
            image.src = String(reader.result || "");
        };
        reader.onerror = () => reject(new Error("无法读取图片"));
        reader.readAsDataURL(file);
    });
}

function EffectThumb({ src, size = 56, className, rounded = "rounded-md" }: { src: string; size?: number; className?: string; rounded?: string }) {
    const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
    const timerRef = useRef<number | null>(null);
    const clearTimer = () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = null;
    };
    const show = (event: ReactMouseEvent) => {
        clearTimer();
        setPoint({ x: event.clientX, y: event.clientY });
    };
    const hide = () => {
        clearTimer();
        timerRef.current = window.setTimeout(() => setPoint(null), 650);
    };
    useEffect(() => clearTimer, []);
    const preview = point ? createPortal(
        <div className="pointer-events-none fixed z-[2000]" style={{
            left: clamp(point.x + 18, 8, window.innerWidth - 376),
            top: clamp(point.y - 180, 8, window.innerHeight - 376),
        }}>
            <img src={src} alt="" className="max-h-[360px] max-w-[360px] rounded-xl border border-border bg-popover object-contain shadow-2xl" draggable={false} />
        </div>,
        document.body,
    ) : null;
    return <span className={cn("relative inline-flex shrink-0 overflow-hidden bg-foreground/5", rounded, className)} style={{ width: size, height: size }} onMouseEnter={show} onMouseMove={show} onMouseLeave={hide}>
        <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
        {preview}
    </span>;
}

export function CanvasPromptLibraryDialog({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect?: (content: string) => void }) {
    const groups = usePromptLibraryStore((state) => state.groups);
    const addGroup = usePromptLibraryStore((state) => state.addGroup);
    const renameGroup = usePromptLibraryStore((state) => state.renameGroup);
    const removeGroup = usePromptLibraryStore((state) => state.removeGroup);
    const moveGroup = usePromptLibraryStore((state) => state.moveGroup);
    const moveGroupToRoot = usePromptLibraryStore((state) => state.moveGroupToRoot);
    const addPrompt = usePromptLibraryStore((state) => state.addPrompt);
    const updatePrompt = usePromptLibraryStore((state) => state.updatePrompt);
    const removePrompt = usePromptLibraryStore((state) => state.removePrompt);
    const copyText = useCopyText();
    const [groupId, setGroupId] = useState(groups[0]?.id || "");
    const [query, setQuery] = useState("");
    const [editing, setEditing] = useState<Editing>(null);
    const [newGroup, setNewGroup] = useState("");
    const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
    const [dragGroupId, setDragGroupId] = useState<string | null>(null);
    const [dropHint, setDropHint] = useState<DropHint>(null);
    const [rootDrop, setRootDrop] = useState(false);
    const [rect, setRect] = useState<Rect>(() => ({ x: 40, y: 40, width: 1000, height: 640 }));
    const [maximized, setMaximized] = useState(false);
    const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
    const dragRef = useRef<{ offsetX: number; offsetY: number } | null>(null);
    const resizeRef = useRef<{ startX: number; startY: number; width: number; height: number } | null>(null);
    const draggedIdRef = useRef<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);

    useEffect(() => {
        if (!open) return;
        setEditing(null);
        setQuery("");
        setMaximized(false);
        setDropHint(null);
        setDragGroupId(null);
        draggedIdRef.current = null;
        const width = Math.min(1120, Math.max(360, window.innerWidth - 56));
        const height = Math.min(720, Math.max(280, window.innerHeight - 88));
        setRect({ x: Math.max(12, Math.round((window.innerWidth - width) / 2)), y: Math.max(12, Math.round((window.innerHeight - height) / 2)), width, height });
        const current = usePromptLibraryStore.getState().groups;
        setGroupId((id) => current.some((group) => group.id === id) ? id : current[0]?.id || "");
    }, [open]);

    const activeGroup = groups.find((group) => group.id === groupId) || groups[0];
    useEffect(() => {
        if (open && groups.length && !groups.some((group) => group.id === groupId)) setGroupId(groups[0].id);
    }, [open, groups, groupId]);

    const totalPrompts = useMemo(() => groups.reduce((sum, group) => sum + group.prompts.length, 0), [groups]);
    const roots = useMemo(() => groups.filter((group) => !group.parentId || !groups.some((parent) => parent.id === group.parentId)), [groups]);
    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (q) return groups.flatMap((group) => group.prompts.map((prompt) => ({ group, prompt }))).filter(({ prompt }) => `${prompt.title} ${prompt.content}`.toLowerCase().includes(q));
        return activeGroup ? activeGroup.prompts.map((prompt) => ({ group: activeGroup, prompt })) : [];
    }, [activeGroup, groups, query]);

    const closeDialog = () => {
        setEditing(null);
        onClose();
    };
    const selectGroup = (id: string) => {
        setGroupId(id);
        setEditing(null);
    };
    const createRootGroup = () => {
        if (!newGroup.trim()) return;
        const id = addGroup(newGroup);
        setNewGroup("");
        selectGroup(id);
    };
    const openEditor = (group: PromptLibraryGroup, prompt: PromptLibraryPrompt) => {
        setGroupId(group.id);
        setEditing({ groupId: group.id, promptId: prompt.id, title: prompt.title, content: prompt.content, image: prompt.image });
    };
    const insertPrompt = (content: string) => {
        const value = content.trim();
        if (!value) return;
        if (onSelect) {
            onSelect(value);
            closeDialog();
            return;
        }
        void copyText(value, "已复制提示词");
    };
    const saveEditing = () => {
        if (!editing || !editing.content.trim()) return;
        if (editing.promptId) {
            updatePrompt(editing.groupId, editing.promptId, editing.title, editing.content.trim(), editing.image);
            toast.success("提示词已保存");
        } else {
            const id = addPrompt(editing.groupId, editing.title, editing.content.trim(), editing.image);
            setEditing({ ...editing, promptId: id, title: editing.title.trim() || "未命名提示词", content: editing.content.trim() });
            toast.success("提示词已添加");
        }
    };
    const deletePrompt = (group: PromptLibraryGroup, prompt: PromptLibraryPrompt) => {
        if (!window.confirm(`删除提示词「${prompt.title}」？`)) return;
        removePrompt(group.id, prompt.id);
        if (editing?.promptId === prompt.id) setEditing(null);
    };
    const pickImage = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || !editing) return;
        try {
            const image = await readEffectImage(file);
            setEditing((current) => current ? { ...current, image } : current);
        } catch (error) {
            console.error("[prompt-library] read effect image", error);
            toast.error("读取效果图失败");
        }
    };
    const getDropPosition = (event: ReactDragEvent<HTMLDivElement>): PromptLibraryDropPosition => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const relative = (event.clientY - bounds.top) / Math.max(1, bounds.height);
        return relative < 0.28 ? "before" : relative > 0.72 ? "after" : "inside";
    };
    const onHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 || maximized || (event.target as HTMLElement).closest("button")) return;
        dragRef.current = { offsetX: event.clientX - rect.x, offsetY: event.clientY - rect.y };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const onHeaderPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const state = dragRef.current;
        if (!state) return;
        setRect((current) => ({
            ...current,
            x: clamp(event.clientX - state.offsetX, 0, window.innerWidth - 160),
            y: clamp(event.clientY - state.offsetY, 0, window.innerHeight - 48),
        }));
    };
    const endHeaderDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
        dragRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    };
    const onResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        resizeRef.current = { startX: event.clientX, startY: event.clientY, width: rect.width, height: rect.height };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const onResizePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const state = resizeRef.current;
        if (!state) return;
        const width = clamp(state.width + event.clientX - state.startX, 620, window.innerWidth - rect.x - 8);
        const height = clamp(state.height + event.clientY - state.startY, 420, window.innerHeight - rect.y - 8);
        setRect((current) => ({ ...current, width, height }));
    };
    const endResize = (event: ReactPointerEvent<HTMLDivElement>) => {
        resizeRef.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    };

    const renderGroup = (group: PromptLibraryGroup, depth: number): ReactNode => {
        const children = groups.filter((item) => item.parentId === group.id);
        const isCollapsed = collapsed.has(group.id);
        const isActive = group.id === activeGroup?.id;
        const hint = dropHint?.id === group.id ? dropHint.position : null;
        const toggleCollapsed = () => setCollapsed((current) => {
            const next = new Set(current);
            if (next.has(group.id)) next.delete(group.id);
            else next.add(group.id);
            return next;
        });
        return <div key={group.id}>
            <div
                draggable
                onDragStart={(event) => {
                    event.stopPropagation();
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData(GROUP_MIME, group.id);
                    draggedIdRef.current = group.id;
                    setDragGroupId(group.id);
                }}
                onDragEnd={() => {
                    draggedIdRef.current = null;
                    setDragGroupId(null);
                    setDropHint(null);
                    setRootDrop(false);
                }}
                onDragOver={(event) => {
                    const id = draggedIdRef.current;
                    if (!id || id === group.id) return;
                    event.preventDefault();
                    event.stopPropagation();
                    event.dataTransfer.dropEffect = "move";
                    const position = getDropPosition(event);
                    if (dropHint?.id !== group.id || dropHint.position !== position) setDropHint({ id: group.id, position });
                }}
                onDrop={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    const id = draggedIdRef.current || event.dataTransfer.getData(GROUP_MIME);
                    if (id && id !== group.id) moveGroup(id, group.id, getDropPosition(event));
                    draggedIdRef.current = null;
                    setDragGroupId(null);
                    setDropHint(null);
                    setRootDrop(false);
                }}
                onClick={() => selectGroup(group.id)}
                style={{ paddingLeft: 8 + depth * 14 }}
                className={cn(
                    "group relative flex h-8 cursor-pointer select-none items-center gap-1 rounded-md pr-1 text-sm transition-colors",
                    isActive ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    dragGroupId === group.id && "opacity-45",
                    hint === "inside" && "bg-accent ring-1 ring-primary/50",
                )}
            >
                {hint === "before" ? <span className="pointer-events-none absolute inset-x-1 top-0 h-0.5 rounded-full bg-primary" /> : null}
                {hint === "after" ? <span className="pointer-events-none absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-primary" /> : null}
                <button type="button" tabIndex={-1} aria-label={children.length ? (isCollapsed ? "展开子分组" : "折叠子分组") : undefined} disabled={!children.length}
                    className="grid size-5 shrink-0 place-items-center rounded hover:bg-foreground/5 disabled:opacity-0"
                    onClick={(event) => { event.stopPropagation(); toggleCollapsed(); }}>
                    <ChevronDown className={cn("size-3.5 transition-transform", isCollapsed && "-rotate-90")} />
                </button>
                <span className="min-w-0 flex-1 truncate" title={group.name}>{group.name}</span>
                {group.prompts.length ? <span className="shrink-0 text-[10px] tabular-nums opacity-40 group-hover:hidden">{group.prompts.length}</span> : null}
                <span className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                    <button type="button" title="新增子分组" aria-label="新增子分组" className="grid size-5 place-items-center rounded opacity-70 transition hover:bg-foreground/10 hover:opacity-100"
                        onClick={(event) => {
                            event.stopPropagation();
                            const name = window.prompt("子分组名称", "新分组")?.trim();
                            if (!name) return;
                            const id = addGroup(name, group.id);
                            setCollapsed((current) => { const next = new Set(current); next.delete(group.id); return next; });
                            selectGroup(id);
                        }}><Plus className="size-3" /></button>
                    <button type="button" title="重命名分组" aria-label="重命名分组" className="grid size-5 place-items-center rounded opacity-70 transition hover:bg-foreground/10 hover:opacity-100"
                        onClick={(event) => {
                            event.stopPropagation();
                            const name = window.prompt("分组名称", group.name)?.trim();
                            if (name) renameGroup(group.id, name);
                        }}><Pencil className="size-3" /></button>
                    <button type="button" title="删除分组" aria-label="删除分组" className="grid size-5 place-items-center rounded opacity-70 transition hover:bg-foreground/10 hover:opacity-100"
                        onClick={(event) => {
                            event.stopPropagation();
                            if (!window.confirm(`删除分组「${group.name}」及其中所有子分组和提示词？`)) return;
                            removeGroup(group.id);
                            setEditing(null);
                        }}><Trash2 className="size-3" /></button>
                </span>
            </div>
            {isCollapsed ? null : children.map((child) => renderGroup(child, depth + 1))}
        </div>;
    };

    const style = maximized
        ? { left: 12, top: 12, width: Math.max(480, viewport.width - 24), height: Math.max(360, viewport.height - 24) }
        : { left: rect.x, top: rect.y, width: rect.width, height: rect.height };

    return <Dialog.Root open={open} onOpenChange={(next) => { if (!next) closeDialog(); }}>
        <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[999] bg-black/45" />
            <Dialog.Content
                className="workbench-dialog fixed z-[1000] flex flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl outline-none"
                style={style}
                onOpenAutoFocus={(event) => event.preventDefault()}
            >
                <Dialog.Title className="sr-only">提示词库</Dialog.Title>
                <Dialog.Description className="sr-only">管理提示词分组与内容，可拖动标题栏移动窗口，拖动右下角缩放。</Dialog.Description>
                <div
                    className="flex h-12 shrink-0 cursor-move items-center gap-2.5 border-b border-border/70 px-4 select-none"
                    onPointerDown={onHeaderPointerDown}
                    onPointerMove={onHeaderPointerMove}
                    onPointerUp={endHeaderDrag}
                    onPointerCancel={endHeaderDrag}
                    onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest("button")) setMaximized((value) => !value); }}
                >
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-foreground/[0.06]"><BookMarked className="size-4" /></span>
                    <span className="text-sm font-semibold">提示词库</span>
                    <span className="hidden text-xs text-muted-foreground sm:inline">{groups.length} 个分组 · {totalPrompts} 条提示词</span>
                    <div className="ml-auto flex items-center gap-1">
                        <button type="button" title={maximized ? "还原窗口" : "最大化"} aria-label={maximized ? "还原窗口" : "最大化"} className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground"
                            onClick={() => setMaximized((value) => !value)}>{maximized ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</button>
                        <Dialog.Close asChild>
                            <button type="button" title="关闭提示词库" aria-label="关闭提示词库" className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground"><X className="size-4" /></button>
                        </Dialog.Close>
                    </div>
                </div>
                <div className="flex min-h-0 flex-1 overflow-hidden">
                    <aside className="flex w-[212px] shrink-0 flex-col border-r border-border/70 bg-foreground/[0.025]">
                        <div className="flex shrink-0 items-center justify-between px-3 pb-1 pt-3 text-[11px] font-medium tracking-wide text-muted-foreground">
                            <span>分组</span>
                            <span className="font-normal opacity-60">拖动可排序/嵌套</span>
                        </div>
                        <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-2 py-1">
                            {roots.length ? roots.map((group) => renderGroup(group, 0)) : <div className="px-2 py-6 text-center text-xs text-muted-foreground">暂无分组</div>}
                            <div
                                onDragOver={(event) => { if (!draggedIdRef.current) return; event.preventDefault(); setDropHint(null); setRootDrop(true); }}
                                onDragLeave={() => setRootDrop(false)}
                                onDrop={(event) => { event.preventDefault(); const id = draggedIdRef.current; if (id) moveGroupToRoot(id); draggedIdRef.current = null; setDragGroupId(null); setDropHint(null); setRootDrop(false); }}
                                className={cn("mt-2 rounded-md border border-dashed px-2 py-1.5 text-center text-[11px] text-muted-foreground transition-colors", rootDrop ? "border-primary bg-accent text-foreground" : "border-border/70")}
                            >拖动分组到这里移到根级</div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 border-t border-border/70 p-2">
                            <input aria-label="新分组名称" className="h-8 min-w-0 flex-1 rounded-md border border-border/70 bg-transparent px-2 text-sm outline-none focus:border-foreground/30" placeholder="新分组名称" value={newGroup}
                                onChange={(event) => setNewGroup(event.target.value)}
                                onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing && newGroup.trim()) createRootGroup(); }} />
                            <button type="button" title="新建分组" aria-label="新建分组" className="grid size-8 shrink-0 place-items-center rounded-md border border-border/70 transition hover:bg-accent disabled:opacity-40" disabled={!newGroup.trim()} onClick={createRootGroup}><Plus className="size-4" /></button>
                        </div>
                    </aside>
                    <section className="flex min-w-0 flex-1 flex-col">
                        <div className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2.5">
                            <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border/70 bg-foreground/[0.02] px-2.5 focus-within:border-foreground/30">
                                <Search className="size-3.5 shrink-0 text-muted-foreground" />
                                <input aria-label="搜索提示词" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" placeholder="搜索提示词" value={query} onChange={(event) => setQuery(event.target.value)} />
                                {query ? <button type="button" title="清空搜索" aria-label="清空搜索" className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent" onClick={() => setQuery("")}><X className="size-3.5" /></button> : null}
                            </div>
                            <button type="button" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:opacity-90" disabled={!activeGroup}
                                onClick={() => activeGroup && setEditing({ groupId: activeGroup.id, title: "", content: "" })}><Plus className="size-4" />新增提示词</button>
                        </div>
                        <div className="shrink-0 px-3 pt-2 text-xs text-muted-foreground">
                            {query.trim() ? <span>搜索「{query.trim()}」的结果 · {visible.length} 条</span> : <span>{activeGroup ? `分组「${activeGroup.name}」` : "未选择分组"} · {visible.length} 条</span>}
                        </div>
                        <div className="thin-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2.5">
                            {visible.length ? visible.map(({ group, prompt }) => (
                                <div key={prompt.id} className="group flex items-start gap-3 rounded-lg border border-border/70 bg-foreground/[0.015] p-3 transition-colors hover:border-border hover:bg-accent/40">
                                    {prompt.image ? <EffectThumb src={prompt.image} size={60} className="border border-border/60" /> : null}
                                    <button type="button" className="min-w-0 flex-1 text-left"
                                        onClick={() => openEditor(group, prompt)}
                                        onDoubleClick={() => { if (onSelect) insertPrompt(prompt.content); }}>
                                        <div className="flex items-center gap-2">
                                            <span className="truncate text-sm font-medium">{prompt.title}</span>
                                            {query.trim() ? <span className="shrink-0 rounded bg-foreground/[0.06] px-1.5 py-0.5 text-[10px] text-muted-foreground">{group.name}</span> : null}
                                        </div>
                                        <div className="mt-1 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-muted-foreground">{prompt.content}</div>
                                    </button>
                                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                                        <button type="button" title="复制提示词" aria-label="复制提示词" className="grid size-7 place-items-center rounded text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground" onClick={() => void copyText(prompt.content.trim(), "已复制提示词")}><Copy className="size-3.5" /></button>
                                        <button type="button" title="编辑提示词" aria-label="编辑提示词" className="grid size-7 place-items-center rounded text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground" onClick={() => openEditor(group, prompt)}><Pencil className="size-3.5" /></button>
                                        <button type="button" title="删除提示词" aria-label="删除提示词" className="grid size-7 place-items-center rounded text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-destructive" onClick={() => deletePrompt(group, prompt)}><Trash2 className="size-3.5" /></button>
                                    </div>
                                </div>
                            )) : <div className="grid h-40 place-items-center text-center text-sm text-muted-foreground">
                                {query.trim() ? "没有匹配的提示词" : "暂无提示词，点击「新增提示词」添加"}
                            </div>}
                        </div>
                    </section>
                    <aside className="flex w-[268px] shrink-0 flex-col border-l border-border/70 bg-foreground/[0.025]">
                        {editing ? <>
                            <div className="flex h-11 shrink-0 items-center justify-between border-b border-border/70 px-3">
                                <span className="text-xs font-medium">{editing.promptId ? "编辑提示词" : "新增提示词"}</span>
                                <button type="button" title="关闭编辑" aria-label="关闭编辑" className="grid size-7 place-items-center rounded text-muted-foreground transition hover:bg-accent hover:text-foreground" onClick={() => setEditing(null)}><X className="size-3.5" /></button>
                            </div>
                            <div className="thin-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
                                <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                                    <span>标题</span>
                                    <input aria-label="提示词标题" className="h-8 rounded-md border border-border/70 bg-transparent px-2 text-sm text-foreground outline-none focus:border-foreground/30" placeholder="提示词标题" value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
                                </label>
                                <label className="flex min-h-0 flex-col gap-1.5 text-xs text-muted-foreground">
                                    <span>内容</span>
                                    <textarea aria-label="提示词内容" className="thin-scrollbar min-h-40 w-full resize-y rounded-md border border-border/70 bg-transparent px-2 py-1.5 text-sm leading-6 text-foreground outline-none focus:border-foreground/30" placeholder="提示词内容" value={editing.content} onChange={(event) => setEditing({ ...editing, content: event.target.value })} />
                                </label>
                                <div>
                                    <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                                        <span>效果图</span>
                                        {editing.image ? <button type="button" className="rounded px-1.5 py-0.5 text-[11px] transition hover:bg-accent hover:text-foreground" onClick={() => setEditing({ ...editing, image: undefined })}>移除</button> : null}
                                    </div>
                                    {editing.image ? <EffectThumb src={editing.image} size={128} rounded="rounded-lg" className="border border-border/70" /> : null}
                                    <button type="button" className="mt-2 flex h-8 items-center gap-1.5 rounded-md border border-dashed border-border/80 px-2.5 text-xs text-muted-foreground transition hover:bg-accent hover:text-foreground" onClick={() => fileRef.current?.click()}><ImagePlus className="size-3.5" />{editing.image ? "更换效果图" : "上传效果图"}</button>
                                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => void pickImage(event)} />
                                    <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground/70">图片仅保存在本地；鼠标悬停在缩略图上可放大预览。</p>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-border/70 p-2.5">
                                <button type="button" className="inline-flex h-8 items-center gap-1 rounded-md border border-border/70 px-2.5 text-xs transition hover:bg-accent disabled:opacity-40" disabled={!editing.content.trim()}
                                    onClick={() => insertPrompt(editing.content)}>{onSelect ? <CornerDownLeft className="size-3.5" /> : <Copy className="size-3.5" />}{onSelect ? "插入提示词" : "复制提示词"}</button>
                                <button type="button" className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-40" disabled={!editing.content.trim()} onClick={saveEditing}><Check className="size-3.5" />保存</button>
                            </div>
                        </> : <div className="grid flex-1 place-items-center p-6 text-center text-xs leading-5 text-muted-foreground">
                            <div><BookMarked className="mx-auto mb-2 size-6 opacity-40" />选择一条提示词查看并编辑，<br />或点击「新增提示词」。</div>
                        </div>}
                    </aside>
                </div>
                <div className="absolute bottom-0 right-0 z-10 grid size-4 cursor-nwse-resize place-items-center text-muted-foreground/50" title="拖动缩放窗口"
                    onPointerDown={onResizePointerDown} onPointerMove={onResizePointerMove} onPointerUp={endResize} onPointerCancel={endResize}>
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true"><path d="M9 1L1 9M9 5L5 9" stroke="currentColor" strokeWidth="1" /></svg>
                </div>
            </Dialog.Content>
        </Dialog.Portal>
    </Dialog.Root>;
}
