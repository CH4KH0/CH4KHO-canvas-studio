import { Button } from "@infinite-canvas/plugin-sdk/ui/button";
import { Input } from "@infinite-canvas/plugin-sdk/ui/input";
import type { AssetDirectories } from "@infinite-canvas/shared/workspace-config";
import { LoaderCircle, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { workbenchMessageOptions } from "@workbench/components/ui/sonner";
import { useWorkspaceConfigStore, workspaceConfigWrites } from "@workbench/stores/use-workspace-config-store";

const fields: { key: keyof AssetDirectories; label: string; placeholder: string }[] = [
    { key: "image", label: "图片目录", placeholder: "留空使用默认目录：工作区/exports/图片" },
    { key: "video", label: "视频目录", placeholder: "留空使用默认目录：工作区/exports/视频" },
    { key: "audio", label: "音乐目录", placeholder: "留空使用默认目录：工作区/exports/音频" },
];

export function ConfigAssetDirectories() {
    const directories = useWorkspaceConfigStore((state) => state.assetDirectories);
    const update = useWorkspaceConfigStore((state) => state.updateAssetDirectories);
    const [draft, setDraft] = useState<AssetDirectories>(directories);
    const [saving, setSaving] = useState(false);

    async function save() {
        setSaving(true);
        try {
            for (const { key } of fields) await update(key, draft[key].trim());
            await workspaceConfigWrites.flush();
            const response = await fetch("/api/storage-inspection/export-assets", { method: "POST" });
            if (!response.ok) throw new Error("EXPORT_FAILED");
            toast.success("素材目录已保存，现有素材已复制到对应文件夹", workbenchMessageOptions.success);
        } catch {
            toast.error("保存素材目录失败，请检查目录是否有写入权限", workbenchMessageOptions.error);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="settings-network generation-workspace-controls">
            <p className="mb-5 text-sm opacity-65">新生成或导入的图片、视频、音乐会自动复制一份到对应文件夹，方便在资源管理器中直接查看和使用。支持绝对路径（如 D:\素材\图片），相对路径从工作区目录开始。留空使用默认目录。只复制，不移动或删除原始文件。</p>
            <div className="grid gap-x-4 md:grid-cols-2">
                {fields.map(({ key, label, placeholder }) => {
                    const id = `asset-directory-${key}`;
                    return <div key={key} className="mb-6 min-w-0">
                        <label htmlFor={id} className="mb-2 block w-fit">{label}</label>
                        <Input id={id} className="settings-network-field" value={draft[key]} placeholder={placeholder} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} />
                    </div>;
                })}
            </div>
            <Button type="button" variant="default" disabled={saving} onClick={() => void save()}>
                {saving ? <LoaderCircle className="animate-spin" aria-hidden /> : <Save aria-hidden />}
                保存并复制现有素材
            </Button>
            <p className="mt-4 text-sm opacity-65">修改目录不会删除之前已复制的文件。在「我的资产」右键点击图片或视频，可以选择「打开所在文件夹」。</p>
        </div>
    );
}
