import { useMemo, useState, useSyncExternalStore } from "react";
import { CheckCircle2, ChevronDown, CircleX, ListTodo, LoaderCircle } from "lucide-react";
import { cn } from "@infinite-canvas/plugin-sdk/ui/utils";
import type { CanvasNodeStatus } from "@infinite-canvas/shared/canvas/schema/canvas";
import { canvasThemes } from "@workbench/lib/canvas-theme";
import { getNodeDefinition, useNodeRegistryVersion } from "@workbench/lib/canvas/node-registry";
import type { CanvasSession } from "@workbench/lib/canvas/canvas-session";
import { useThemeStore } from "@workbench/stores/use-theme-store";

type GenerationTask = { id: string; title: string; kind: string; status: CanvasNodeStatus; error?: string };

export function CanvasGenerationQueue({ session, onFocus }: { session: CanvasSession; onFocus: (nodeId: string) => void }) {
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const registryVersion = useNodeRegistryVersion((state) => state.version);
    const theme = canvasThemes[useThemeStore((state) => state.theme)];
    const [collapsed, setCollapsed] = useState(false);
    const tasks = useMemo<GenerationTask[]>(() => snapshot.nodes.flatMap((node) => {
        const status = node.metadata?.status;
        if (status !== "loading" && status !== "error" && status !== "success") return [];
        const prompt = node.metadata?.prompt || node.metadata?.composerContent || "";
        if (status === "success" && !prompt) return [];
        if (node.metadata?.titleWindow) return [];
        const title = node.title || prompt.trim().slice(0, 24) || "未命名任务";
        return [{ id: node.id, title, kind: getNodeDefinition(node.type)?.title || node.type, status, error: node.metadata?.errorDetails }];
    }), [snapshot.nodes, registryVersion]);
    if (!tasks.length) return null;
    const loading = tasks.filter((task) => task.status === "loading").length;
    const success = tasks.filter((task) => task.status === "success").length;
    const failed = tasks.filter((task) => task.status === "error").length;
    const weight: Record<string, number> = { loading: 0, error: 1, success: 2 };
    const ordered = [...tasks].sort((a, b) => (weight[a.status] ?? 3) - (weight[b.status] ?? 3));
    const statusText: Record<string, string> = { loading: "生成中", success: "已完成", error: "失败" };

    return (
        <div
            data-canvas-no-zoom
            aria-label="生成任务队列"
            className="absolute right-4 top-[68px] z-40 w-72 max-w-[calc(100%-2rem)] overflow-hidden rounded-xl border text-xs shadow-lg backdrop-blur"
            style={{ background: theme.toolbar.panel, borderColor: theme.toolbar.border, color: theme.toolbar.item }}
            onMouseDown={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            onWheel={(event) => event.stopPropagation()}
        >
            <div className="flex items-center gap-2 px-3 py-2">
                <ListTodo className="size-3.5 shrink-0 opacity-70" />
                <span className="font-medium" style={{ color: theme.node.text }}>生成任务</span>
                <span className="truncate text-[11px] opacity-55">进行中 {loading} · 完成 {success} · 失败 {failed}</span>
                <button type="button" className="ml-auto grid size-5 shrink-0 place-items-center rounded opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10" aria-label={collapsed ? "展开任务队列" : "收起任务队列"} onClick={() => setCollapsed((value) => !value)}>
                    <ChevronDown className={cn("size-3.5 transition-transform", collapsed && "-rotate-90")} />
                </button>
            </div>
            {collapsed ? null : (
                <div className="thin-scrollbar max-h-64 overflow-y-auto border-t px-1.5 py-1.5" style={{ borderColor: theme.toolbar.border }}>
                    {ordered.map((task) => (
                        <button key={task.id} type="button" onClick={() => onFocus(task.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-black/5 dark:hover:bg-white/10" title={task.error || task.title}>
                            {task.status === "loading" ? <LoaderCircle className="size-3.5 shrink-0 animate-spin text-amber-500" />
                                : task.status === "success" ? <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                                : <CircleX className="size-3.5 shrink-0 text-red-500" />}
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium" style={{ color: task.status === "error" ? "var(--destructive)" : theme.node.text }}>{task.title}</span>
                                <span className="block truncate text-[11px] opacity-55">{task.status === "error" && task.error ? task.error : `${task.kind} · ${statusText[task.status]}`}</span>
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
