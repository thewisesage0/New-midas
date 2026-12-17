import { createRootRoute, createRoute } from "@tanstack/react-router";
import { RootLayout } from "@/routes/__root";
import { HomePage } from "@/routes/index";
import { BooksPage } from "@/routes/books";
import { ReviewsPage } from "@/routes/reviews";
import { AboutPage } from "@/routes/about";
import { NotFoundPage } from "@/routes/not-found";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFoundPage });

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });
const booksRoute = createRoute({ getParentRoute: () => rootRoute, path: "/books", component: BooksPage });
const reviewsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reviews", component: ReviewsPage });
const aboutRoute = createRoute({ getParentRoute: () => rootRoute, path: "/about", component: AboutPage });

export const routeTree = rootRoute.addChildren([
  indexRoute,
  booksRoute,
  reviewsRoute,
  aboutRoute,
]);
