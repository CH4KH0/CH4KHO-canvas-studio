import { nanoid } from "nanoid";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { appStateStorage } from "@workbench/services/storage/persist";

export type PromptLibraryPrompt = { id: string; title: string; content: string };
export type PromptLibraryGroup = { id: string; name: string; prompts: PromptLibraryPrompt[] };

const defaultGroups = (): PromptLibraryGroup[] => [
    { id: "style-photo", name: "摄影写实", prompts: [
        { id: "photo-film", title: "胶片人像", content: "胶片质感人像摄影，柔和的自然光，细腻的皮肤纹理，浅景深，复古色调，35mm 胶片颗粒感，真实自然的表情。" },
        { id: "photo-street", title: "街头抓拍", content: "城市街头纪实抓拍，侧逆光，动态构图，轻微运动模糊，高对比度，电影感调色，真实生活气息。" },
    ] },
    { id: "style-illustration", name: "插画动漫", prompts: [
        { id: "illu-anime", title: "日系动画", content: "日系动画风格插画，干净的线条，清透的上色，柔和的光影渐变，明亮通透的画面，细腻的背景细节，高完成度。" },
        { id: "illu-watercolor", title: "水彩插画", content: "水彩手绘插画，湿画法晕染，自然的色彩渗化，纸张纹理，留白构图，清新柔和的色调，笔触松弛灵动。" },
    ] },
    { id: "style-3d", name: "3D 渲染", prompts: [
        { id: "3d-blender", title: "C4D 盲盒", content: "C4D 风格 3D 渲染，圆润可爱的盲盒造型，柔和棚拍光，细腻的塑料与磨砂材质，浅景深，干净的纯色背景，octane 渲染。" },
        { id: "3d-scene", title: "微缩场景", content: "等距视角微缩场景，黏土与木材质感，柔和的环境光遮蔽，温暖治愈的配色，精细的模型细节，移轴摄影效果。" },
    ] },
    { id: "style-guofeng", name: "国风水墨", prompts: [
        { id: "gf-shuimo", title: "水墨山水", content: "中国传统水墨山水画，浓淡干湿的墨色层次，云雾缭绕的远山，留白意境，宣纸纹理，题款印章，东方美学构图。" },
        { id: "gf-gongbi", title: "工笔花鸟", content: "中国传统工笔花鸟画，细劲的线条勾勒，层层渲染的矿物颜料，典雅的设色，工整细腻的构图，绢本质感。" },
    ] },
    { id: "style-cinema", name: "电影质感", prompts: [
        { id: "cin-still", title: "电影剧照", content: "电影剧照质感，宽银幕构图，戏剧性的侧光，浓郁但克制的色彩，浅景深，细腻的胶片颗粒，故事感十足。" },
        { id: "cin-dark", title: "暗调悬疑", content: "暗调悬疑氛围，低照度布光，冷色调环境，局部暖光点缀，强烈的明暗对比，潮湿的街道反光，紧张压抑的情绪。" },
    ] },
    { id: "style-retro", name: "复古潮流", prompts: [
        { id: "retro-y2k", title: "千禧复古", content: "2000 年代复古潮流风格，Y2K 视觉元素，铬合金质感，鲜艳的霓虹配色，低像素数码相机质感，闪亮高光。" },
        { id: "retro-poster", title: "复古海报", content: "复古印刷海报设计，粗网点印刷质感，复古配色，做旧纸张纹理，粗犷的字体排版，对称构图。" },
    ] },
    { id: "style-minimal", name: "极简设计", prompts: [
        { id: "min-product", title: "产品摄影", content: "极简产品摄影，干净的纯色背景，柔和的棚拍布光，细腻的材质质感，精美的倒影与投影，高端商业广告质感。" },
        { id: "min-arch", title: "极简建筑", content: "极简主义建筑摄影，几何线条，大面积留白，清晨柔光，干净的冷暖对比，强烈的透视秩序感。" },
    ] },
    { id: "style-scifi", name: "赛博科幻", prompts: [
        { id: "scifi-cyber", title: "赛博朋克", content: "赛博朋克未来都市，霓虹灯牌与雨水反光，高密度建筑，蓝紫与品红撞色，强烈的赛博氛围，电影级画面。" },
        { id: "scifi-mecha", title: "未来机甲", content: "硬核科幻机甲设计，复杂的机械结构，金属磨损质感，冷峻的工业灯光，全身像，精细的细节刻画。" },
    ] },
];

type PromptLibraryStore = {
    groups: PromptLibraryGroup[];
    addGroup: (name: string) => string;
    renameGroup: (groupId: string, name: string) => void;
    removeGroup: (groupId: string) => void;
    addPrompt: (groupId: string, title: string, content: string) => void;
    updatePrompt: (groupId: string, promptId: string, title: string, content: string) => void;
    removePrompt: (groupId: string, promptId: string) => void;
};

export const usePromptLibraryStore = create<PromptLibraryStore>()(
    persist(
        (set) => ({
            groups: defaultGroups(),
            addGroup: (name) => {
                const id = nanoid();
                set((state) => ({ groups: [...state.groups, { id, name: name.trim() || "新分组", prompts: [] }] }));
                return id;
            },
            renameGroup: (groupId, name) => set((state) => ({ groups: state.groups.map((group) => (group.id === groupId ? { ...group, name: name.trim() || group.name } : group)) })),
            removeGroup: (groupId) => set((state) => ({ groups: state.groups.length > 1 ? state.groups.filter((group) => group.id !== groupId) : state.groups })),
            addPrompt: (groupId, title, content) => set((state) => ({ groups: state.groups.map((group) => (group.id === groupId ? { ...group, prompts: [...group.prompts, { id: nanoid(), title: title.trim() || "未命名提示词", content }] } : group)) })),
            updatePrompt: (groupId, promptId, title, content) => set((state) => ({ groups: state.groups.map((group) => (group.id === groupId ? { ...group, prompts: group.prompts.map((prompt) => (prompt.id === promptId ? { ...prompt, title: title.trim() || prompt.title, content } : prompt)) } : group)) })),
            removePrompt: (groupId, promptId) => set((state) => ({ groups: state.groups.map((group) => (group.id === groupId ? { ...group, prompts: group.prompts.filter((prompt) => prompt.id !== promptId) } : group)) })),
        }),
        { name: "infinite-canvas-v1:prompt_library_store", version: 1, storage: createJSONStorage(() => appStateStorage), partialize: (state) => ({ groups: state.groups }) },
    ),
);
