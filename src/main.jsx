import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

const App = lazy(() => import("./App.jsx"));
const AdminPage = lazy(() => import("./AdminPage.jsx"));
const TransformationsPage = lazy(() => import("./TransformationsPage.jsx"));
const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
const isAdminRoute = normalizedPath === "/vivek";
const isTransformationsRoute = normalizedPath === "/transformations";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      {isAdminRoute ? (
        <AdminPage />
      ) : isTransformationsRoute ? (
        <TransformationsPage />
      ) : (
        <App />
      )}
    </Suspense>
  </React.StrictMode>
);
