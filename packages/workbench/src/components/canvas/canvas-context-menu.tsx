import { useEffect } from "react";
import { Heading1 } from "lucide-react";

import { CanvasMenuContent } from "./canvas-menu-content";
import { canvasThemes } from "@workbench/lib/canvas-theme";
import { useThemeStore } from "@workbench/stores/use-theme-store";
import type { ContextMenuState } from "@workbench/types/canvas";

export function CanvasNodeContextMenu({ menu, onClose, onAddTitleWindow }: { menu: ContextMenuState; onClose: () => void; onAddTitleWindow?: (x: number, y: number) => void }) {
    const theme = canvasThemes[useThemeStore((state) => state.theme)];

    useEffect(() => {
        // 菜单及其 React Portal 的 pointerdown 在下方容器停止传播，其余点击关闭菜单。
        window.addEventListener("pointerdown", onClose);
        return () => window.removeEventListener("pointerdown", onClose);
    }, [onClose]);

    return (
        <div
            className="fixed z-[80] min-w-44 overflow-hidden rounded-xl border p-1 shadow-2xl"
            data-canvas-no-zoom
            style={{ left: menu.x, top: menu.y, background: theme.toolbar.panel, borderColor: theme.toolbar.border, color: theme.node.text }}
            onPointerDown={(event) => event.stopPropagation()}
        >
            {menu.type === "canvas" ? (
                <div className="grid min-w-0 grid-cols-1 gap-0.5">
                    <button
                        type="button"
                        className="flex w-full min-w-0 min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors hover:bg-black/5 focus-visible:bg-black/5 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                        style={{ color: theme.node.text }}
                        onClick={() => { onAddTitleWindow?.(menu.x, menu.y); onClose(); }}
                    >
                        <span className="grid size-5 shrink-0 place-items-center" style={{ color: theme.node.muted }}><Heading1 className="size-4" /></span>
                        <span className="min-w-0 flex-1 break-words leading-5">新增标题窗口</span>
                    </button>
                </div>
            ) : (
                <CanvasMenuContent
                    target={menu.type === "node" ? { location: "canvas.nodeContext", position: { x: menu.x, y: menu.y }, nodeId: menu.nodeId } : { location: "canvas.connectionContext", position: { x: menu.x, y: menu.y }, connectionId: menu.connectionId }}
                    items={[]}
                    onClose={onClose}
                />
            )}
        </div>
    );
}
