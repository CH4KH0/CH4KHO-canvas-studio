import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const writeQueues = new Map<string, Promise<void>>();
const RETRYABLE_RENAME_CODES = new Set(["EPERM", "EACCES", "EBUSY"]);

/** Windows 上杀毒/索引程序可能短暂占用目标文件，rename 会偶发 EPERM；用退避重试消化这类瞬时锁。 */
async function renameWithRetry(from: string, to: string) {
    for (let attempt = 0; ; attempt += 1) {
        try {
            await rename(from, to);
            return;
        } catch (error) {
            const code = (error as NodeJS.ErrnoException).code;
            if (!code || !RETRYABLE_RENAME_CODES.has(code) || attempt >= 9) throw error;
            await delay(Math.min(300, 25 * 2 ** attempt) + Math.floor(Math.random() * 20));
        }
    }
}

export async function readDiskJson<T>(file: string): Promise<T | null> {
    try { return JSON.parse(await readFile(file, "utf8")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
}

async function writeAtomicJson(file: string, value: unknown) {
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporary, JSON.stringify(value, null, 2), { mode: 0o600 });
        await renameWithRetry(temporary, file);
    } finally { await rm(temporary, { force: true }); }
}

export function writeDiskJson(file: string, value: unknown) {
    const key = path.resolve(file);
    const previous = writeQueues.get(key) ?? Promise.resolve();
    const task = previous.catch(() => undefined).then(() => writeAtomicJson(file, value));
    writeQueues.set(key, task);
    return task.finally(() => {
        if (writeQueues.get(key) === task) writeQueues.delete(key);
    });
}
