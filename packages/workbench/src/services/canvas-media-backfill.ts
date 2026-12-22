import { registerStoredMediaAsset } from "@workbench/lib/media-asset-register";
import { useAssetStore } from "@workbench/stores/use-asset-store";

type CanvasMedia = { kind: "video" | "audio"; storageKey: string; title: string; width: number; height: number; bytes: number; mimeType: string; durationMs?: number; projectId: string; nodeId: string; prompt?: string };

/** 把画布项目里已经生成成功、但历史版本未登记的媒体补进资产库。 */
export async function backfillCanvasMediaAssets(signal?: AbortSignal) {
    try {
        const response = await fetch("/api/storage-inspection/canvas-media", { signal });
        if (!response.ok) return;
        const items = await response.json() as CanvasMedia[];
        for (const item of items) {
            signal?.throwIfAborted();
            const stored = useAssetStore.getState().assets.some((asset) => asset.kind === item.kind && asset.kind !== "text" && asset.data.storageKey === item.storageKey);
            if (stored) continue;
            await registerStoredMediaAsset({ ...item, source: "画布", metadata: { origin: "canvas", projectId: item.projectId, nodeId: item.nodeId, ...(item.prompt ? { prompt: item.prompt } : {}) } }, signal);
        }
    } catch (error) {
        if (!signal?.aborted) console.error("[assets] 补登记画布媒体失败", error);
    }
}
