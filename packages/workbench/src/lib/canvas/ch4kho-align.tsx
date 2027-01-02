// [CH4KHO] 右键对齐 / 分布 / 统一尺寸：独立补丁文件，官方源码只需在 project.tsx 注册一次。
import { AlignEndHorizontal, AlignEndVertical, AlignHorizontalDistributeCenter, AlignStartHorizontal, AlignStartVertical, AlignVerticalDistributeCenter, Maximize2, type LucideIcon } from "lucide-react";
import type { PluginCanvas, PluginMenuItem } from "@infinite-canvas/plugin-sdk";
import { canvasApply, menus } from "@infinite-canvas/plugin-sdk/builtin";
import type { CanvasDocumentOp } from "@infinite-canvas/shared/canvas/ops/apply";
import { PluginError } from "@infinite-canvas/shared/plugins";
import { builtinPlugin } from "@workbench/lib/plugins/registry";
import type { CanvasSession } from "./canvas-session";

type UpdateOp = Extract<CanvasDocumentOp, { type: "update_node" }>;
type Node = { id: string; position: { x: number; y: number }; width: number; height: number };
type BuildOps = (selected: Node[], base: Node) => UpdateOp[];

function captureOps(nodes: readonly Node[], nodeIds: readonly string[], build: BuildOps): UpdateOp[] {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const selected = nodeIds.map((id) => byId.get(id)).filter((node): node is Node => Boolean(node));
    const base = nodeIds.length ? byId.get(nodeIds[nodeIds.length - 1]) : undefined;
    if (selected.length < 2 || !base) throw new PluginError("PLUGIN_INACTIVE");
    return build(selected, base);
}

function positionOps(selected: Node[], base: Node, axis: "x" | "y", value: (node: Node) => number): UpdateOp[] {
    return selected.filter((node) => node.id !== base.id).map((node) => ({
        type: "update_node",
        id: node.id,
        patch: { position: { ...node.position, [axis]: value(node) } },
    }));
}

function distributeOps(selected: Node[], base: Node, axis: "x" | "y", size: "width" | "height"): UpdateOp[] {
    const sorted = [...selected].sort((a, b) => a.position[axis] - b.position[axis]);
    const baseIndex = sorted.findIndex((node) => node.id === base.id);
    if (baseIndex < 0 || sorted.length < 3) return [];
    const gaps = sorted.slice(0, -1).map((node, index) => sorted[index + 1].position[axis] - (node.position[axis] + node[size]));
    const gap = gaps.reduce((sum, value) => sum + value, 0) / gaps.length;
    const positions = new Map<string, number>([[base.id, base.position[axis]]]);
    for (let index = baseIndex + 1; index < sorted.length; index += 1) {
        positions.set(sorted[index].id, positions.get(sorted[index - 1].id)! + sorted[index - 1][size] + gap);
    }
    for (let index = baseIndex - 1; index >= 0; index -= 1) {
        positions.set(sorted[index].id, positions.get(sorted[index + 1].id)! - gap - sorted[index][size]);
    }
    return sorted.filter((node) => node.id !== base.id).map((node) => ({
        type: "update_node",
        id: node.id,
        patch: { position: { ...node.position, [axis]: positions.get(node.id)! } },
    }));
}

type AlignAction = {
    id: string;
    title: string;
    shortcut: string;
    Icon: LucideIcon;
    build: BuildOps;
};

const alignActions: AlignAction[] = [
    { id: "align-left", title: "左对齐", shortcut: "A", Icon: AlignStartHorizontal, build: (selected, base) => positionOps(selected, base, "x", () => base.position.x) },
    { id: "align-right", title: "右对齐", shortcut: "D", Icon: AlignEndHorizontal, build: (selected, base) => positionOps(selected, base, "x", (node) => base.position.x + base.width - node.width) },
    { id: "align-top", title: "顶对齐", shortcut: "W", Icon: AlignStartVertical, build: (selected, base) => positionOps(selected, base, "y", () => base.position.y) },
    { id: "align-bottom", title: "底对齐", shortcut: "S", Icon: AlignEndVertical, build: (selected, base) => positionOps(selected, base, "y", (node) => base.position.y + base.height - node.height) },
    { id: "distribute-x", title: "横向分布", shortcut: "Q", Icon: AlignHorizontalDistributeCenter, build: (selected, base) => distributeOps(selected, base, "x", "width") },
    { id: "distribute-y", title: "纵向分布", shortcut: "E", Icon: AlignVerticalDistributeCenter, build: (selected, base) => distributeOps(selected, base, "y", "height") },
    { id: "size", title: "统一尺寸", shortcut: "X", Icon: Maximize2, build: (selected, base) => selected.filter((node) => node.id !== base.id).map((node) => ({ type: "update_node", id: node.id, patch: { width: base.width, height: base.height } })) },
];
const alignActionsByShortcut = new Map(alignActions.map((action) => [action.shortcut.toLowerCase(), action]));

/** [CH4KHO] 把右键菜单字母键映射为同一套对齐操作；不匹配时返回 null。 */
export function ch4khoAlignShortcutOps(nodes: readonly Node[], nodeIds: readonly string[], key: string): UpdateOp[] | null {
    const action = alignActionsByShortcut.get(key.toLowerCase());
    if (!action) return null;
    return captureOps(nodes, nodeIds, action.build);
}

export function registerCh4khoAlignMenus(session: CanvasSession) {
    return builtinPlugin.extensions.contribute(menus, {
        id: "builtin:ch4kho-canvas-align-menus",
        value: {
            id: "builtin:ch4kho-canvas-align-menus",
            locations: ["canvas.nodeContext"],
            transform: ({ ctx, canvas, target, items }) => {
                if (session.signal.aborted || canvas.projectId !== session.projectId || target.location !== "canvas.nodeContext") return items;
                const nodeIds = [...canvas.getSelectedIds()];
                if (nodeIds.length < 2) return items;
                const options = { scope: canvas.scope };
                const action = ({ id, title, shortcut, Icon, build }: AlignAction): PluginMenuItem => ({
                    id: `ch4kho:${id}`,
                    type: "action",
                    title,
                    icon: <Icon className="size-4" />,
                    shortcut,
                    tooltip: "以最后选中的对象为基准",
                    run: () => ctx.commands.execute(canvasApply, { ops: captureOps(canvas.getSnapshot().nodes, nodeIds, build) }, options),
                });
                const alignItems: PluginMenuItem[] = [
                    { id: "ch4kho:align-separator", type: "separator" },
                    ...alignActions.map(action),
                ];
                return [...items, ...alignItems];
            },
        },
    });
}
