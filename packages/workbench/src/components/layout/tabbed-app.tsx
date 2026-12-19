import { useEffect, type ReactNode } from "react";
import { MemoryRouter, useLocation, useRoutes } from "react-router-dom";
import { TabActiveContext } from "@workbench/constant/tab-context";
import UserLayout from "@workbench/layouts/user-layout";
import { useCanvasStore } from "@workbench/stores/canvas/use-canvas-store";
import { channelWrites } from "@workbench/stores/use-config-store";
import { useTabStore, type AppTab } from "@workbench/stores/use-tab-store";
import { workspaceConfigWrites } from "@workbench/stores/use-workspace-config-store";

export type AppRoute = { path: string; element: ReactNode };

function flushAll() {
    void Promise.all([channelWrites.flush(), workspaceConfigWrites.flush()]).catch(() => undefined);
    void useCanvasStore.getState().flush().catch(() => undefined);
}

export function TabbedApp({ routes, extra }: { routes: AppRoute[]; extra?: ReactNode }) {
    const tabs = useTabStore((state) => state.tabs);
    const activeId = useTabStore((state) => state.activeId);
    useEffect(() => {
        const onMessage = (event: MessageEvent) => {
            const type = (event.data as { type?: string } | null)?.type;
            if (type === "ch4kho-refresh-tab") useTabStore.getState().refreshTab();
            else if (type === "ch4kho-flush") flushAll();
        };
        const onBeforeUnload = () => flushAll();
        const onVisibility = () => { if (document.visibilityState === "hidden") flushAll(); };
        window.addEventListener("message", onMessage);
        window.addEventListener("beforeunload", onBeforeUnload);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            window.removeEventListener("message", onMessage);
            window.removeEventListener("beforeunload", onBeforeUnload);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);
    return <>{tabs.map((tab) => <TabInstance key={`${tab.id}:${tab.revision}`} tab={tab} active={tab.id === activeId} routes={routes} extra={extra} />)}</>;
}

function TabInstance({ tab, active, routes, extra }: { tab: AppTab; active: boolean; routes: AppRoute[]; extra?: ReactNode }) {
    return <MemoryRouter initialEntries={[tab.path]}>
        <TabView tab={tab} active={active} routes={routes} extra={extra} />
    </MemoryRouter>;
}

function TabView({ tab, active, routes, extra }: { tab: AppTab; active: boolean; routes: AppRoute[]; extra?: ReactNode }) {
    const element = useRoutes(routes);
    const location = useLocation();
    const href = `${location.pathname}${location.search}${location.hash}`;
    useEffect(() => { useTabStore.getState().updatePath(tab.id, href); }, [tab.id, href]);
    useEffect(() => { if (active) window.history.replaceState(window.history.state, "", href); }, [active, href]);
    return <div className={active ? "h-full" : "hidden"} aria-hidden={!active}>
        <TabActiveContext.Provider value={active}>
            <UserLayout>{active ? extra : null}{element}</UserLayout>
        </TabActiveContext.Provider>
    </div>;
}
