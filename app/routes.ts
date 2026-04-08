import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  index("routes/index.tsx"),
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),

  layout("components/layout/AppLayout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("wallets", "routes/wallets.tsx"),
    route("transactions", "routes/transactions.tsx"),
    route("loans", "routes/loans.tsx"),
    route("settings", "routes/settings.tsx"),
  ])
] satisfies RouteConfig;
