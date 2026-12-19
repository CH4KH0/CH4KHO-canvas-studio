import { Plus, X } from "lucide-react";
import { useCanvasStore, type CanvasProject } from "@workbench/stores/canvas/use-canvas-store";
import { useTabStore, type AppTab } from "@workbench/stores/use-tab-store";

const PAGE_TITLES: Record<string, string> = { "/": "首页", "/create": "创作", "/create/history": "创作历史", "/assets": "资产", "/prompts": "提示词", "/canvas": "画布" };

function titleFor(tab: AppTab, projects: CanvasProject[]) {
    const path = tab.path.split(/[?#]/)[0] || "/";
    if (path.startsWith("/canvas/")) {
        const id = decodeURIComponent(path.slice("/canvas/".length));
        return projects.find((project) => project.id === id)?.title || "画布";
    }
    return PAGE_TITLES[path] ?? "页面";
}

export function AppTabBar() {
    const tabs = useTabStore((state) => state.tabs);
    const activeId = useTabStore((state) => state.activeId);
    const projects = useCanvasStore((state) => state.projects);
    return <div className="thin-scrollbar flex h-full min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
            const active = tab.id === activeId;
            return <div key={tab.id} className={`group flex h-7 min-w-0 max-w-44 shrink-0 items-center rounded-md pl-2 ${active ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:bg-foreground/[0.045] hover:text-foreground"}`}>
                <button type="button" onClick={() => useTabStore.getState().setActive(tab.id)} className="min-w-0 flex-1 truncate text-left text-xs" title={tab.path}>{titleFor(tab, projects)}</button>
                {tabs.length > 1 ? <button type="button" aria-label="关闭标签" onClick={() => useTabStore.getState().closeTab(tab.id)} className="ml-0.5 grid size-6 shrink-0 place-items-center rounded hover:bg-foreground/10"><X className="size-3" /></button> : null}
            </div>;
        })}
        <button type="button" aria-label="新建标签" title="新建标签" onClick={() => useTabStore.getState().openTab("/")} className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"><Plus className="size-3.5" /></button>
    </div>;
}
