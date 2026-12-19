import React from "react";
import { createRoot } from "react-dom/client";
import "@infinite-canvas/workbench/styles/app.css";
import { AppProviders } from "@infinite-canvas/workbench/components/layout/app-providers";
import { TabbedApp } from "@infinite-canvas/workbench/components/layout/tabbed-app";

import { initAnalytics } from "@/lib/analytics";
import { extra, routes } from "./router";

import { NavigationContext } from "@infinite-canvas/workbench/constant/navigation-tools";
import { navigationTools } from "./navigation";

initAnalytics();
document.body.style.fontFamily = '"SF Pro Display","SF Pro Text","PingFang SC","Microsoft YaHei","Helvetica Neue",sans-serif';

createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <NavigationContext.Provider value={navigationTools}>
            <AppProviders>
                <TabbedApp routes={routes} extra={extra} />
            </AppProviders>
        </NavigationContext.Provider>
    </React.StrictMode>,
);
