import { createRootRoute, createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { RootLayout } from "@/routes/__root";
import { HomePage } from "@/routes/index";
import { NotFoundPage } from "@/routes/not-found";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFoundPage });

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });
const booksRoute = createRoute({ getParentRoute: () => rootRoute, path: "/books", component: lazyRouteComponent(() => import("@/routes/books"), "BooksPage") });
const bookRoute = createRoute({ getParentRoute: () => rootRoute, path: "/books/$slug", component: lazyRouteComponent(() => import("@/routes/book"), "BookPage") });
const reviewsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reviews", component: lazyRouteComponent(() => import("@/routes/reviews"), "ReviewsPage") });
const aboutRoute = createRoute({ getParentRoute: () => rootRoute, path: "/about", component: lazyRouteComponent(() => import("@/routes/about"), "AboutPage") });
const charactersRoute = createRoute({ getParentRoute: () => rootRoute, path: "/characters", component: lazyRouteComponent(() => import("@/routes/characters"), "CharactersPage") });
const groupChatRoute = createRoute({ getParentRoute: () => rootRoute, path: "/group-chat", component: lazyRouteComponent(() => import("@/routes/group-chat"), "GroupChatPage") });
const authRoute = createRoute({ getParentRoute: () => rootRoute, path: "/auth", component: lazyRouteComponent(() => import("@/routes/auth"), "AuthPage") });
const resetPasswordRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reset-password", component: lazyRouteComponent(() => import("@/routes/reset-password"), "ResetPasswordPage") });
const purchasesRoute = createRoute({ getParentRoute: () => rootRoute, path: "/purchases", component: lazyRouteComponent(() => import("@/routes/purchases"), "PurchasesPage") });
const profileRoute = createRoute({ getParentRoute: () => rootRoute, path: "/profile", component: lazyRouteComponent(() => import("@/routes/profile"), "ProfilePage") });
const questionsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/questions", component: lazyRouteComponent(() => import("@/routes/questions"), "QuestionsPage") });
const consoleRoute = createRoute({ getParentRoute: () => rootRoute, path: "/console", component: lazyRouteComponent(() => import("@/routes/console"), "ConsolePage") });
const characterChatRoute = createRoute({ getParentRoute: () => rootRoute, path: "/character-chat", component: lazyRouteComponent(() => import("@/routes/character-chat"), "CharacterChatPage") });

export const routeTree = rootRoute.addChildren([
  indexRoute,
  booksRoute,
  bookRoute,
  reviewsRoute,
  aboutRoute,
  charactersRoute,
  groupChatRoute,
  authRoute,
  profileRoute,
  purchasesRoute,
  resetPasswordRoute,
  questionsRoute,
  consoleRoute,
  characterChatRoute,
]);
