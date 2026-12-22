import { CanvasNodeType, type CanvasNodeData } from "@infinite-canvas/shared/canvas/schema/canvas";

export type ScaleRect = { x: number; y: number; width: number; height: number };

export function collectScaleNodeIds(selectedIds: ReadonlySet<string>, nodes: readonly CanvasNodeData[]) {
    const ids = new Set(selectedIds);
    for (const node of nodes) {
        if (node.type !== CanvasNodeType.Group || !ids.has(node.id)) continue;
        for (const child of nodes) if (child.metadata?.groupId === node.id) ids.add(child.id);
    }
    return ids;
}

export function scaleNodesInRect(nodes: readonly CanvasNodeData[], ids: ReadonlySet<string>, from: ScaleRect, to: ScaleRect): CanvasNodeData[] {
    const sx = from.width > 0 ? to.width / from.width : 1;
    const sy = from.height > 0 ? to.height / from.height : 1;
    const fontScale = Math.sqrt(Math.max(0.01, sx * sy));
    return nodes.map((node) => {
        if (!ids.has(node.id)) return node;
        const metadata = node.type === CanvasNodeType.Text
            ? { ...node.metadata, fontSize: Math.max(6, Math.round((node.metadata?.fontSize ?? 14) * fontScale * 10) / 10) }
            : node.metadata;
        return {
            ...node,
            position: { x: to.x + (node.position.x - from.x) * sx, y: to.y + (node.position.y - from.y) * sy },
            width: Math.max(1, node.width * sx),
            height: Math.max(1, node.height * sy),
            metadata,
        };
    });
}
