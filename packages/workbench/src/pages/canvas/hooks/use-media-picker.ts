import { useLayoutEffect } from "react";
import { toast } from "sonner";
import { workbenchMessageOptions } from "@workbench/components/ui/sonner";
import { canvasApply, canvasImportMedia } from "@infinite-canvas/plugin-sdk/builtin";
import { CanvasNodeType, type Position } from "@infinite-canvas/shared/canvas/schema/canvas";
import { getPluginErrorMessage, PluginError } from "@infinite-canvas/shared/plugins";
import type { CommandContext } from "@infinite-canvas/plugin-sdk";
import type { ScopeBinding } from "@infinite-canvas/plugin-sdk/runtime";
import { nanoid } from "nanoid";
import type { CanvasSession } from "@workbench/lib/canvas/canvas-session";
import { executeCommand } from "@workbench/lib/plugins/commands";
import { bindHostActions } from "@workbench/lib/canvas/host-actions";
import { registerChangedCanvasAssets } from "@workbench/lib/canvas/register-canvas-asset";

type PickState = { active: Set<() => void>; pending?: () => void };

function pickFiles(session: CanvasSession, context: CommandContext, state: PickState, options: { nodeId?: string; multiple: boolean; accept: string }, onFiles: (files: File[], scope: ScopeBinding, signal: AbortSignal) => void) {
    state.pending?.();
    const controller = new AbortController();
    const signal = AbortSignal.any([context.signal, session.signal, controller.signal]);
    const scope = Object.freeze({ ...context.scope, signal });
    signal.throwIfAborted();
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = options.multiple;
    input.accept = options.accept;
    input.hidden = true;
    const removeInput = () => {
        input.removeEventListener("change", select);
        input.removeEventListener("cancel", cancel);
        input.remove();
    };
    const release = () => {
        removeInput();
        unsubscribe();
        signal.removeEventListener("abort", release);
        state.active.delete(cancel);
        if (state.pending === cancel) state.pending = undefined;
    };
    const cancel = () => { controller.abort(new PluginError("PLUGIN_SCOPE_CLOSED")); };
    const select = () => {
        if (state.pending !== cancel || signal.aborted) return;
        const files = Array.from(input.files ?? []);
        if (!files.length) { cancel(); return; }
        state.pending = undefined;
        removeInput();
        onFiles(files, scope, signal);
    };
    const unsubscribe = session.subscribe(() => {
        if (options.nodeId !== undefined && !session.getSnapshot().nodes.some((node) => node.id === options.nodeId)) controller.abort(new PluginError("PLUGIN_NOT_FOUND"));
    });
    signal.addEventListener("abort", release, { once: true });
    input.addEventListener("change", select);
    input.addEventListener("cancel", cancel);
    state.active.add(cancel);
    state.pending = cancel;
    try {
        document.body.append(input);
        input.click();
    } catch (error) {
        cancel();
        throw error;
    }
    return release;
}

export function registerMediaPicker(session: CanvasSession, reportError: (message: string) => void, getPosition: () => Position) {
    const state: PickState = { active: new Set() };
    const dispose = bindHostActions(session, {
        canvasOpenMediaPicker: ({ nodeId, position = getPosition() }, context) => {
            const release = pickFiles(session, context, state, { nodeId, multiple: true, accept: "image/*,video/*,audio/mpeg,audio/wav,audio/x-wav,.mp3,.wav" }, (files, scope, signal) => {
                const before = session.getSnapshot().nodes;
                void executeCommand(canvasImportMedia, { nodeId, position, files }, { scope, session }).then((snapshot) => {
                    if (!signal.aborted) registerChangedCanvasAssets(before, snapshot.nodes);
                }).catch((error) => {
                    if (!signal.aborted) {
                        console.error("[canvas] media picker import", nodeId, error);
                        reportError(getPluginErrorMessage(error));
                    }
                }).finally(release);
            });
        },
        nodeSelectLocalReference: ({ nodeId }, context) => {
            const release = pickFiles(session, context, state, { nodeId, multiple: false, accept: "image/*" }, (files, scope, signal) => {
                const before = session.getSnapshot().nodes;
                const anchor = before.find((node) => node.id === nodeId);
                const position = anchor ? { x: anchor.position.x + anchor.width + 32, y: anchor.position.y } : getPosition();
                void executeCommand(canvasImportMedia, { position, files: [files[0]] }, { scope, session }).then(async (snapshot) => {
                    if (signal.aborted) return;
                    registerChangedCanvasAssets(before, snapshot.nodes);
                    const added = snapshot.nodes.find((node) => !before.some((item) => item.id === node.id) && node.type === CanvasNodeType.Image);
                    if (added) {
                        await executeCommand(canvasApply, { ops: [{ type: "connect_nodes", connection: { id: nanoid(), fromNodeId: added.id, toNodeId: nodeId } }] }, { scope, session });
                    }
                }).catch((error) => {
                    if (!signal.aborted) {
                        console.error("[canvas] local reference import", nodeId, error);
                        reportError(getPluginErrorMessage(error));
                    }
                }).finally(release);
            });
        },
    });
    return () => { dispose(); for (const cancel of state.active) cancel(); };
}

export function useMediaPicker(session: CanvasSession, getPosition: (() => Position) | undefined) {
    useLayoutEffect(() => {
        if (!getPosition) return;
        return registerMediaPicker(session, (text) => { toast.error(text, workbenchMessageOptions.error); }, getPosition);
    }, [session, getPosition]);
}
