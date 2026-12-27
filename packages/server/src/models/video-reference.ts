import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";

const execFileAsync = promisify(execFile);

/** 分片 MP4（如浏览器录屏产物）含顶层 moof 原子，部分视频服务无法直接读取。 */
export function isFragmentedMp4(bytes: Uint8Array) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 0;
    while (offset + 8 <= bytes.byteLength) {
        let size = view.getUint32(offset);
        const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
        if (size === 1) {
            if (offset + 16 > bytes.byteLength) return false;
            size = Number(view.getBigUint64(offset + 8));
        } else if (size === 0) {
            size = bytes.byteLength - offset;
        }
        if (type === "moof") return true;
        if (size < 8 || offset + size > bytes.byteLength) return false;
        offset += size;
    }
    return false;
}

/** 不重编码，只把分片 MP4 重组为标准 MP4，供上游读取参考视频。 */
export async function normalizeReferenceVideo(blob: Blob): Promise<Blob> {
    if (!["video/mp4", "video/quicktime"].includes(blob.type.split(";")[0].trim().toLowerCase())) return blob;
    const bytes = Buffer.from(await blob.arrayBuffer());
    if (!isFragmentedMp4(bytes)) return blob;
    const dir = await mkdtemp(join(tmpdir(), "infinite-canvas-ref-"));
    try {
        const input = join(dir, "input.mp4");
        const output = join(dir, "output.mp4");
        await writeFile(input, bytes);
        try {
            await execFileAsync(process.env.FFMPEG_PATH || "ffmpeg", [
                "-y", "-v", "error", "-i", input, "-map", "0", "-c", "copy", "-movflags", "+faststart", output,
            ], { windowsHide: true });
        } catch {
            throw new ModelExecutionError("MODEL_REFERENCE_VIDEO_INVALID");
        }
        return new Blob([await readFile(output)], { type: "video/mp4" });
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}
