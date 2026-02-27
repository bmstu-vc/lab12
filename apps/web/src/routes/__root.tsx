import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { AppShell } from '../components/app-shell'

export const Route = createRootRoute({
    component: Root,
})

function Root() {
    return (
        <>
            <AppShell>
                <Outlet />
            </AppShell>
            {import.meta.env.DEV && <TanStackRouterDevtools />}
        </>
    )
}
