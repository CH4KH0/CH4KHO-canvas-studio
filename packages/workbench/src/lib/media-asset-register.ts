import { readMediaBlob, mediaBlobMetadata } from "@workbench/services/file-storage";
import { registerMediaAsset, useAssetStore } from "@workbench/stores/use-asset-store";

type StoredMediaInput = {
    kind: "image" | "video" | "audio";
    storageKey?: string;
    url?: string;
    mimeType?: string;
    title?: string;
    source?: string;
    width?: number;
    height?: number;
    bytes?: number;
    durationMs?: number;
    metadata?: Record<string, unknown>;
};

/** 把已经落盘的生成媒体补登记到资产库；读取元数据失败不影响生成结果。 */
export async function registerStoredMediaAsset(input: StoredMediaInput, signal?: AbortSignal) {
    if (!input.storageKey && !input.url) return null;
    const state = useAssetStore.getState();
    if (state.hydrated) {
        const existing = state.assets.find((asset) => asset.kind === input.kind && (input.storageKey
            ? asset.data.storageKey === input.storageKey
            : asset.kind === "image" ? asset.data.dataUrl === input.url : asset.data.url === input.url));
        if (existing) return existing.id;
    }
    try {
        const blob = await readMediaBlob(input.storageKey, input.url, { signal });
        signal?.throwIfAborted();
        const meta = input.kind === "image" ? {} : await mediaBlobMetadata(blob, signal);
        signal?.throwIfAborted();
        const durationMs = input.durationMs ?? meta.durationMs;
        return await registerMediaAsset({
            kind: input.kind,
            storageKey: input.storageKey,
            url: input.url,
            width: input.width ?? meta.width ?? 0,
            height: input.height ?? meta.height ?? 0,
            bytes: input.bytes ?? blob.size,
            mimeType: input.mimeType || blob.type || "application/octet-stream",
            title: input.title,
            source: input.source ?? "生成",
            metadata: { ...(durationMs === undefined ? {} : { durationMs }), ...input.metadata },
        });
    } catch (error) {
        if (!signal?.aborted) console.error("[assets] 登记生成媒体失败", error);
        return null;
    }
}
