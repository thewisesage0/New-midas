import { createRootRoute, createRoute } from "@tanstack/react-router";
import { RootLayout } from "@/routes/__root";
import { HomePage } from "@/routes/index";
import { BooksPage } from "@/routes/books";
import { ReviewsPage } from "@/routes/reviews";
import { AboutPage } from "@/routes/about";
import { CharactersPage } from "@/routes/characters";
import { GroupChatPage } from "@/routes/group-chat";
import { NotFoundPage } from "@/routes/not-found";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFoundPage });

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });
const booksRoute = createRoute({ getParentRoute: () => rootRoute, path: "/books", component: BooksPage });
const reviewsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reviews", component: ReviewsPage });
const aboutRoute = createRoute({ getParentRoute: () => rootRoute, path: "/about", component: AboutPage });
const charactersRoute = createRoute({ getParentRoute: () => rootRoute, path: "/characters", component: CharactersPage });
const groupChatRoute = createRoute({ getParentRoute: () => rootRoute, path: "/group-chat", component: GroupChatPage });

export const routeTree = rootRoute.addChildren([
  indexRoute,
  booksRoute,
  reviewsRoute,
  aboutRoute,
  charactersRoute,
  groupChatRoute,
]);
