import { createRootRoute, createRoute } from "@tanstack/react-router";
import { RootLayout } from "@/routes/__root";
import { HomePage } from "@/routes/index";
import { BooksPage } from "@/routes/books";
import { ReviewsPage } from "@/routes/reviews";
import { AboutPage } from "@/routes/about";
import { CharactersPage } from "@/routes/characters";
import { GroupChatPage } from "@/routes/group-chat";
import { AuthPage } from "@/routes/auth";
import { ProfilePage } from "@/routes/profile";
import { QuestionsPage } from "@/routes/questions";
import { ConsolePage } from "@/routes/console";
import { CharacterChatPage } from "@/routes/character-chat";
import { NotFoundPage } from "@/routes/not-found";

const rootRoute = createRootRoute({ component: RootLayout, notFoundComponent: NotFoundPage });

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });
const booksRoute = createRoute({ getParentRoute: () => rootRoute, path: "/books", component: BooksPage });
const reviewsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/reviews", component: ReviewsPage });
const aboutRoute = createRoute({ getParentRoute: () => rootRoute, path: "/about", component: AboutPage });
const charactersRoute = createRoute({ getParentRoute: () => rootRoute, path: "/characters", component: CharactersPage });
const groupChatRoute = createRoute({ getParentRoute: () => rootRoute, path: "/group-chat", component: GroupChatPage });
const authRoute = createRoute({ getParentRoute: () => rootRoute, path: "/auth", component: AuthPage });
const profileRoute = createRoute({ getParentRoute: () => rootRoute, path: "/profile", component: ProfilePage });
const questionsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/questions", component: QuestionsPage });
const consoleRoute = createRoute({ getParentRoute: () => rootRoute, path: "/console", component: ConsolePage });
const characterChatRoute = createRoute({ getParentRoute: () => rootRoute, path: "/character-chat", component: CharacterChatPage });

export const routeTree = rootRoute.addChildren([
  indexRoute,
  booksRoute,
  reviewsRoute,
  aboutRoute,
  charactersRoute,
  groupChatRoute,
  authRoute,
  profileRoute,
  questionsRoute,
  consoleRoute,
  characterChatRoute,
]);
