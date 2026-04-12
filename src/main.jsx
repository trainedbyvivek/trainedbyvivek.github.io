import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

const App = lazy(() => import("./App.jsx"));
const AdminPage = lazy(() => import("./AdminPage.jsx"));
const TransformationsPage = lazy(() => import("./TransformationsPage.jsx"));
const BlogsPage = lazy(() => import("./BlogsPage.jsx"));

const routes = {
  "/vivek": AdminPage,
  "/transformations": TransformationsPage,
  "/blogs": BlogsPage,
};

const path = window.location.pathname.replace(/\/+$/, "") || "/";
const Page = routes[path] ?? App;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </React.StrictMode>
);
